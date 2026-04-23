import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface VideoDemoConfig {
  youtubeUrl?: string;
  youtubeVideoId?: string;
  title?: string;
  description?: string;
  enabled: boolean;
  updatedAt: any;
  updatedBy?: string;
}

class VideoDemoService {
  private configPath = 'systemSettings/videoDemo';

  /**
   * Get video demo configuration
   */
  async getConfig(): Promise<VideoDemoConfig | null> {
    try {
      const configRef = doc(db, this.configPath);
      const configDoc = await getDoc(configRef);
      
      if (configDoc.exists()) {
        return configDoc.data() as VideoDemoConfig;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting video demo config:', error);
      return null;
    }
  }

  /**
   * Update video demo configuration (admin only)
   */
  async updateConfig(
    config: Partial<VideoDemoConfig>,
    updatedBy?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const configRef = doc(db, this.configPath);
      
      // Extract YouTube video ID from URL if provided
      let youtubeVideoId = config.youtubeVideoId;
      if (config.youtubeUrl && !youtubeVideoId) {
        youtubeVideoId = this.extractYouTubeVideoId(config.youtubeUrl);
      }
      
      const updateData: Partial<VideoDemoConfig> = {
        ...config,
        youtubeVideoId,
        updatedAt: Timestamp.now(),
        updatedBy,
      };

      await setDoc(configRef, updateData, { merge: true });
      return { success: true };
    } catch (error: any) {
      console.error('Error updating video demo config:', error);
      return { success: false, error: error.message || 'Failed to update video demo config' };
    }
  }

  /**
   * Extract YouTube video ID from URL
   */
  private extractYouTubeVideoId(url: string): string {
    if (!url) return '';
    
    // Handle various YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return '';
  }

  /**
   * Get YouTube embed URL
   */
  getEmbedUrl(videoId: string): string {
    return `https://www.youtube.com/embed/${videoId}`;
  }
}

const videoDemoService = new VideoDemoService();
export default videoDemoService;
