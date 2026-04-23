import { collection, getDocs, getDoc, addDoc, doc, setDoc, deleteDoc, query, where, orderBy, Timestamp, limit } from 'firebase/firestore';
import { db } from '@/firebase';

export interface BlogPost {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  authorId?: string;
  authorAvatar?: string;
  publishedAt?: any;
  category: string;
  tags: string[];
  featuredImage?: string;
  images?: string[];
  readTime: number;
  views: number;
  likes: number;
  comments: number;
  published: boolean;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
  };
  createdAt: any;
  updatedAt: any;
}

class BlogService {
  private collectionPath = 'blogPosts';

  /**
   * Get all blog posts
   */
  async getBlogPosts(publishedOnly: boolean = true): Promise<BlogPost[]> {
    try {
      let q;

      if (publishedOnly) {
        // Query with both where and orderBy - requires composite index
        // If index doesn't exist, we'll catch the error and fall back to client-side filtering
        try {
          q = query(
            collection(db, this.collectionPath),
            where('published', '==', true),
            orderBy('publishedAt', 'desc')
          );
        } catch (indexError: any) {
          // If index error, get all published and filter/sort client-side
          console.warn('Composite index not found, using client-side filtering:', indexError);
          const qFallback = query(
            collection(db, this.collectionPath),
            where('published', '==', true)
          );
          const snapshot = await getDocs(qFallback);
          const allPosts = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as BlogPost[];

          // Filter and sort client-side
          return allPosts
            .filter(post => post.published === true)
            .sort((a, b) => {
              const aDate = a.publishedAt?.toDate?.() || a.publishedAt || new Date(0);
              const bDate = b.publishedAt?.toDate?.() || b.publishedAt || new Date(0);
              return bDate.getTime() - aDate.getTime();
            });
        }
      } else {
        // Get all posts without filter
        q = query(collection(db, this.collectionPath), orderBy('publishedAt', 'desc'));
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as BlogPost[];
    } catch (error: any) {
      // If it's an index error, try client-side filtering
      if (error.code === 'failed-precondition' && error.message?.includes('index')) {
        console.warn('Index required, using client-side filtering');
        try {
          let qFallback;
          if (publishedOnly) {
            qFallback = query(
              collection(db, this.collectionPath),
              where('published', '==', true)
            );
          } else {
            qFallback = collection(db, this.collectionPath);
          }

          const snapshot = await getDocs(qFallback);
          const allPosts = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as BlogPost[];

          return allPosts.sort((a, b) => {
            const aDate = a.publishedAt?.toDate?.() || a.publishedAt || new Date(0);
            const bDate = b.publishedAt?.toDate?.() || b.publishedAt || new Date(0);
            return bDate.getTime() - aDate.getTime();
          });
        } catch (fallbackError) {
          console.error('Error in fallback query:', fallbackError);
          return [];
        }
      }

      console.error('Error getting blog posts:', error);
      return [];
    }
  }

  /**
   * Get blog post by slug
   */
  async getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
    try {
      const q = query(
        collection(db, this.collectionPath),
        where('slug', '==', slug),
        where('published', '==', true),
        limit(1)
      );
      const snapshot = await getDocs(q);

      if (snapshot.empty) return null;

      return {
        id: snapshot.docs[0].id,
        ...snapshot.docs[0].data(),
      } as BlogPost;
    } catch (error: any) {
      // If index error, try without published filter first, then filter client-side
      if (error.code === 'failed-precondition' && error.message?.includes('index')) {
        console.warn('Index required for slug query, using fallback');
        try {
          const fallbackQ = query(
            collection(db, this.collectionPath),
            where('slug', '==', slug),
            limit(10) // Get a few to filter client-side
          );
          const fallbackSnapshot = await getDocs(fallbackQ);

          const posts = fallbackSnapshot.docs
            .map(doc => ({
              id: doc.id,
              ...doc.data(),
            })) as BlogPost[];

          // Filter for published posts
          const publishedPost = posts.find(post => post.published === true);
          return publishedPost || null;
        } catch (fallbackError) {
          console.error('Error in fallback slug query:', fallbackError);
          return null;
        }
      }

      console.error('Error getting blog post by slug:', error);
      return null;
    }
  }

  /**
   * Get blog post by ID
   */
  async getBlogPostById(id: string): Promise<BlogPost | null> {
    try {
      const docSnap = await getDoc(doc(db, this.collectionPath, id));
      if (!docSnap.exists()) return null;

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as BlogPost;
    } catch (error) {
      console.error('Error getting blog post:', error);
      return null;
    }
  }

  /**
   * Create or update blog post
   */
  async saveBlogPost(
    post: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt' | 'views' | 'likes' | 'comments'> & { id?: string }
  ): Promise<{ success: boolean; postId?: string; error?: string }> {
    try {
      // Generate slug if not provided
      let slug = post.slug;
      if (!slug) {
        slug = post.title.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      }

      // Calculate read time (average 200 words per minute)
      const wordCount = post.content.split(/\s+/).length;
      const readTime = Math.max(1, Math.ceil(wordCount / 200));

      // For existing posts, preserve views/likes/comments; for new posts, initialize to 0
      let views = 0;
      let likes = 0;
      let comments = 0;

      if (post.id) {
        // Fetch existing post to preserve views/likes/comments
        const existingPost = await getDoc(doc(db, this.collectionPath, post.id));
        if (existingPost.exists()) {
          const data = existingPost.data();
          views = data.views || 0;
          likes = data.likes || 0;
          comments = data.comments || 0;
        }
      }

      // Ensure content is a string and preserve HTML formatting
      const contentString = typeof post.content === 'string' ? post.content : String(post.content || '');

      const postData: Omit<BlogPost, 'id'> = {
        ...post,
        content: contentString, // Explicitly set content as string to preserve HTML
        slug,
        readTime,
        views,
        likes,
        comments,
        updatedAt: Timestamp.now(),
        publishedAt: post.published && !post.id ? Timestamp.now() : post.publishedAt,
        createdAt: post.id ? undefined : Timestamp.now(),
      };

      if (post.id) {
        // Explicitly update content field to ensure HTML is preserved
        await setDoc(doc(db, this.collectionPath, post.id), postData, { merge: true });
        return { success: true, postId: post.id };
      } else {
        const docRef = doc(collection(db, this.collectionPath));
        await setDoc(docRef, { ...postData, id: docRef.id });
        return { success: true, postId: docRef.id };
      }
    } catch (error: any) {
      console.error('Error saving blog post:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete blog post
   */
  async deleteBlogPost(postId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(db, this.collectionPath, postId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting blog post:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Increment views
   */
  async incrementViews(postId: string): Promise<void> {
    try {
      const postRef = doc(db, this.collectionPath, postId);
      const postDoc = await getDoc(postRef);
      if (postDoc.exists()) {
        const currentViews = postDoc.data().views || 0;
        await setDoc(
          postRef,
          {
            views: currentViews + 1,
            updatedAt: Timestamp.now(),
          },
          { merge: true }
        );
      }
    } catch (error) {
      console.error('Error incrementing views:', error);
    }
  }
}

export default new BlogService();

