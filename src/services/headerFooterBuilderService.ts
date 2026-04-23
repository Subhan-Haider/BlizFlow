import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
  children?: NavigationItem[];
  external?: boolean;
  badge?: string;
  badgeColor?: string;
}

export interface HeaderConfig {
  id?: string;
  logo?: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    link?: string;
  };
  logoPosition: 'left' | 'center' | 'right';
  navigation: {
    items: NavigationItem[];
    position: 'left' | 'center' | 'right';
    style: 'default' | 'minimal' | 'bold';
  };
  ctaButton?: {
    text: string;
    href: string;
    variant: 'default' | 'outline' | 'ghost';
    show: boolean;
  };
  searchBar?: {
    enabled: boolean;
    placeholder?: string;
  };
  userMenu?: {
    enabled: boolean;
    showAvatar: boolean;
  };
  sticky: boolean;
  transparent: boolean;
  backgroundColor?: string;
  textColor?: string;
  borderBottom?: boolean;
  height?: string;
  padding?: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface FooterConfig {
  id?: string;
  columns: FooterColumn[];
  bottomBar: {
    enabled: boolean;
    leftText?: string;
    rightText?: string;
    centerText?: string;
  };
  socialLinks?: {
    enabled: boolean;
    links: SocialLink[];
  };
  backgroundColor?: string;
  textColor?: string;
  borderTop?: boolean;
  padding?: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface FooterColumn {
  id: string;
  title: string;
  links: FooterLink[];
  width?: string;
}

export interface FooterLink {
  id: string;
  label: string;
  href: string;
  external?: boolean;
}

export interface SocialLink {
  id: string;
  platform: 'facebook' | 'twitter' | 'instagram' | 'linkedin' | 'youtube' | 'github' | 'custom';
  url: string;
  icon?: string;
  label?: string;
}

class HeaderFooterBuilderService {
  /**
   * Get header configuration
   */
  async getHeaderConfig(): Promise<HeaderConfig | null> {
    try {
      const docRef = doc(db, 'siteConfig', 'header');
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt || new Date()),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : (data.updatedAt || new Date()),
        } as HeaderConfig;
      }
      return null;
    } catch (error: any) {
      // Silently fail if permission denied (unauthenticated users can't read)
      if (error.code === 'permission-denied') {
        return null;
      }
      console.error('Error getting header config:', error);
      return null;
    }
  }

  /**
   * Get footer configuration
   */
  async getFooterConfig(): Promise<FooterConfig | null> {
    try {
      const docRef = doc(db, 'siteConfig', 'footer');
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate() || new Date(),
          updatedAt: docSnap.data().updatedAt?.toDate() || new Date(),
        } as FooterConfig;
      }
      return null;
    } catch (error) {
      console.error('Error getting footer config:', error);
      return null;
    }
  }

  /**
   * Save header configuration
   */
  async saveHeaderConfig(config: Omit<HeaderConfig, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const configData = {
        ...config,
        updatedAt: Timestamp.now(),
        createdAt: config.id ? undefined : Timestamp.now(),
      };

      await setDoc(doc(db, 'siteConfig', 'header'), configData, { merge: true });
      return { success: true };
    } catch (error: any) {
      console.error('Error saving header config:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Save footer configuration
   */
  async saveFooterConfig(config: Omit<FooterConfig, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const configData = {
        ...config,
        updatedAt: Timestamp.now(),
        createdAt: config.id ? undefined : Timestamp.now(),
      };

      await setDoc(doc(db, 'siteConfig', 'footer'), configData, { merge: true });
      return { success: true };
    } catch (error: any) {
      console.error('Error saving footer config:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get default header configuration
   */
  getDefaultHeaderConfig(createdBy: string): Omit<HeaderConfig, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      logo: {
        src: '/logo.svg',
        alt: 'BlizFlow',
        width: 120,
        height: 40,
        link: '/',
      },
      logoPosition: 'left',
      navigation: {
        items: [
          { id: '1', label: 'Home', href: '/' },
          { id: '2', label: 'Features', href: '/features' },
          { id: '3', label: 'Pricing', href: '/pricing' },
          { id: '4', label: 'About', href: '/about' },
          { id: '5', label: 'Contact', href: '/contact' },
        ],
        position: 'center',
        style: 'default',
      },
      ctaButton: {
        text: 'Get Started',
        href: '/sign-up',
        variant: 'default',
        show: true,
      },
      searchBar: {
        enabled: false,
        placeholder: 'Search...',
      },
      userMenu: {
        enabled: true,
        showAvatar: true,
      },
      sticky: true,
      transparent: false,
      backgroundColor: '#ffffff',
      textColor: '#000000',
      borderBottom: true,
      height: '64px',
      padding: '0 24px',
      createdBy,
    };
  }

  /**
   * Get default footer configuration
   */
  getDefaultFooterConfig(createdBy: string): Omit<FooterConfig, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      columns: [
        {
          id: '1',
          title: 'Product',
          links: [
            { id: '1', label: 'Features', href: '/features' },
            { id: '2', label: 'Pricing', href: '/pricing' },
            { id: '3', label: 'Integrations', href: '/integrations' },
            { id: '4', label: 'Updates', href: '/updates' },
          ],
        },
        {
          id: '2',
          title: 'Company',
          links: [
            { id: '1', label: 'About Us', href: '/about' },
            { id: '2', label: 'Blog', href: '/blog' },
            { id: '3', label: 'Careers', href: '/careers' },
            { id: '4', label: 'Contact', href: '/contact' },
          ],
        },
        {
          id: '3',
          title: 'Resources',
          links: [
            { id: '1', label: 'Documentation', href: '/docs' },
            { id: '2', label: 'Support', href: '/support' },
            { id: '3', label: 'API', href: '/api' },
            { id: '4', label: 'Community', href: '/community' },
          ],
        },
        {
          id: '4',
          title: 'Legal',
          links: [
            { id: '1', label: 'Privacy Policy', href: '/privacy' },
            { id: '2', label: 'Terms of Service', href: '/terms' },
            { id: '3', label: 'Cookie Policy', href: '/cookies' },
            { id: '4', label: 'Security', href: '/security' },
          ],
        },
      ],
      bottomBar: {
        enabled: true,
        leftText: '© 2024 BlizFlow. All rights reserved.',
        rightText: '',
        centerText: '',
      },
      socialLinks: {
        enabled: true,
        links: [
          { id: '1', platform: 'facebook', url: 'https://facebook.com' },
          { id: '2', platform: 'twitter', url: 'https://twitter.com' },
          { id: '3', platform: 'linkedin', url: 'https://linkedin.com' },
        ],
      },
      backgroundColor: '#1f2937',
      textColor: '#ffffff',
      borderTop: true,
      padding: '48px 24px 24px',
      createdBy,
    };
  }
}

export default new HeaderFooterBuilderService();

