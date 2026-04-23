/**
 * Appearance Customization Service
 * Manages user customization preferences for UI components
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface ComponentCustomization {
  // Component Sizes
  buttonSize: 'small' | 'medium' | 'large' | 'custom';
  buttonCustomSize?: number; // in pixels
  cardSize: 'small' | 'medium' | 'large' | 'custom';
  cardCustomSize?: number;
  inputSize: 'small' | 'medium' | 'large' | 'custom';
  inputCustomSize?: number;
  iconSize: 'small' | 'medium' | 'large' | 'custom';
  iconCustomSize?: number;
  
  // Component Positions (for moveable elements)
  notesButtonPosition?: { x: number; y: number };
  sidebarPosition?: 'left' | 'right';
  headerPosition?: 'top' | 'bottom';
  
  // Spacing & Layout
  spacing: 'compact' | 'comfortable' | 'spacious' | 'custom';
  spacingCustom?: number; // multiplier (0.5 to 2.0)
  padding: 'small' | 'medium' | 'large' | 'custom';
  paddingCustom?: number;
  borderRadius: 'none' | 'small' | 'medium' | 'large' | 'custom';
  borderRadiusCustom?: number;
  
  // Visual Effects
  shadows: 'none' | 'subtle' | 'medium' | 'strong' | 'custom';
  shadowCustom?: string;
  animations: boolean;
  animationSpeed: 'slow' | 'normal' | 'fast';
  
  // Layout Preferences
  sidebarWidth: 'narrow' | 'medium' | 'wide' | 'custom';
  sidebarWidthCustom?: number;
  contentWidth: 'narrow' | 'medium' | 'wide' | 'full' | 'custom';
  contentWidthCustom?: number;
  
  // Component Visibility
  showAnimations: boolean;
  showTooltips: boolean;
  showBreadcrumbs: boolean;
  
  // Advanced Customization
  customCSS?: string;
  enableDraggable: boolean;
  enableResizable: boolean;
}

const DEFAULT_CUSTOMIZATION: ComponentCustomization = {
  buttonSize: 'medium',
  cardSize: 'medium',
  inputSize: 'medium',
  iconSize: 'medium',
  spacing: 'comfortable',
  padding: 'medium',
  borderRadius: 'medium',
  shadows: 'medium',
  animations: true,
  animationSpeed: 'normal',
  sidebarWidth: 'medium',
  contentWidth: 'medium',
  showAnimations: true,
  showTooltips: true,
  showBreadcrumbs: true,
  enableDraggable: true,
  enableResizable: false,
};

export class AppearanceCustomizationService {
  /**
   * Load customization settings from Firestore
   */
  static async loadCustomization(userId: string): Promise<ComponentCustomization> {
    try {
      const docRef = doc(db, `users/${userId}/settings`, 'customization');
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return { ...DEFAULT_CUSTOMIZATION, ...data };
      }
      
      return DEFAULT_CUSTOMIZATION;
    } catch (error) {
      console.error('Error loading customization:', error);
      return DEFAULT_CUSTOMIZATION;
    }
  }

  /**
   * Save customization settings to Firestore
   */
  static async saveCustomization(
    userId: string,
    customization: Partial<ComponentCustomization>
  ): Promise<void> {
    try {
      const docRef = doc(db, `users/${userId}/settings`, 'customization');
      await setDoc(docRef, {
        ...customization,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    } catch (error) {
      console.error('Error saving customization:', error);
      throw error;
    }
  }

  /**
   * Load global admin UI/UX controls
   */
  static async loadGlobalUIUXControls(): Promise<any> {
    try {
      const docRef = doc(db, 'systemSettings', 'global');
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return data.appearance || {};
      }
      
      return {};
    } catch (error) {
      console.error('Error loading global UI/UX controls:', error);
      return {};
    }
  }

  /**
   * Apply customization to the DOM
   */
  static applyCustomization(customization: ComponentCustomization): void {
    const root = document.documentElement;
    
    // Apply customization immediately (synchronously)
    this.applyCustomizationSync(customization);
    
    // Check for admin overrides asynchronously (non-blocking)
    this.loadGlobalUIUXControls().then((globalAppearance) => {
      if (globalAppearance.disableAnimations) {
        root.classList.add('admin-disable-animations');
      }
      if (globalAppearance.disableEffects) {
        root.classList.add('admin-disable-effects');
      }
      if (globalAppearance.disableTransitions) {
        root.classList.add('admin-disable-transitions');
      }
      if (globalAppearance.disableHoverEffects) {
        root.classList.add('admin-disable-hover');
      }
      if (globalAppearance.disableButtonAnimations) {
        root.classList.add('admin-disable-button-animations');
      }
      if (globalAppearance.disableCardAnimations) {
        root.classList.add('admin-disable-card-animations');
      }
      if (globalAppearance.disableLoadingAnimations) {
        root.classList.add('admin-disable-loading-animations');
      }
      if (globalAppearance.disableScrollAnimations) {
        root.classList.add('admin-disable-scroll-animations');
      }
      if (globalAppearance.forceMinimalUI) {
        root.classList.add('admin-minimal-ui');
      }
    });
  }

  /**
   * Apply customization synchronously (immediate effect)
   */
  private static applyCustomizationSync(customization: ComponentCustomization): void {
    const root = document.documentElement;
    
    // Button sizes
    const buttonSizes = {
      small: '0.75rem',
      medium: '1rem',
      large: '1.25rem',
      custom: `${customization.buttonCustomSize || 1}rem`,
    };
    root.style.setProperty('--button-size', buttonSizes[customization.buttonSize] || buttonSizes.medium);
    
    // Card sizes
    const cardSizes = {
      small: '0.875rem',
      medium: '1rem',
      large: '1.125rem',
      custom: `${customization.cardCustomSize || 1}rem`,
    };
    root.style.setProperty('--card-size', cardSizes[customization.cardSize] || cardSizes.medium);
    
    // Input sizes
    const inputSizes = {
      small: '0.75rem',
      medium: '1rem',
      large: '1.25rem',
      custom: `${customization.inputCustomSize || 1}rem`,
    };
    root.style.setProperty('--input-size', inputSizes[customization.inputSize] || inputSizes.medium);
    
    // Icon sizes
    const iconSizes = {
      small: '0.875rem',
      medium: '1rem',
      large: '1.25rem',
      custom: `${customization.iconCustomSize || 1}rem`,
    };
    root.style.setProperty('--icon-size', iconSizes[customization.iconSize] || iconSizes.medium);
    
    // Spacing
    const spacingMultipliers = {
      compact: '0.75',
      comfortable: '1',
      spacious: '1.5',
      custom: String(customization.spacingCustom || 1),
    };
    root.style.setProperty('--spacing-multiplier', spacingMultipliers[customization.spacing] || spacingMultipliers.comfortable);
    
    // Padding
    const paddings = {
      small: '0.5rem',
      medium: '1rem',
      large: '1.5rem',
      custom: `${customization.paddingCustom || 1}rem`,
    };
    root.style.setProperty('--padding-base', paddings[customization.padding] || paddings.medium);
    
    // Border radius
    const borderRadiuses = {
      none: '0',
      small: '0.25rem',
      medium: '0.5rem',
      large: '1rem',
      custom: `${customization.borderRadiusCustom || 0.5}rem`,
    };
    root.style.setProperty('--border-radius', borderRadiuses[customization.borderRadius] || borderRadiuses.medium);
    
    // Shadows
    const shadows = {
      none: 'none',
      subtle: '0 1px 2px rgba(0,0,0,0.05)',
      medium: '0 4px 6px rgba(0,0,0,0.1)',
      strong: '0 10px 15px rgba(0,0,0,0.2)',
      custom: customization.shadowCustom || '0 4px 6px rgba(0,0,0,0.1)',
    };
    root.style.setProperty('--shadow-base', shadows[customization.shadows] || shadows.medium);
    
    // Sidebar width
    const sidebarWidths = {
      narrow: '200px',
      medium: '250px',
      wide: '300px',
      custom: `${customization.sidebarWidthCustom || 250}px`,
    };
    root.style.setProperty('--sidebar-width', sidebarWidths[customization.sidebarWidth] || sidebarWidths.medium);
    
    // Content width
    const contentWidths = {
      narrow: '1024px',
      medium: '1280px',
      wide: '1536px',
      full: '100%',
      custom: customization.contentWidthCustom ? `${customization.contentWidthCustom}px` : '1280px',
    };
    root.style.setProperty('--content-width', contentWidths[customization.contentWidth] || contentWidths.medium);
    
    // Animation speed
    const animationSpeeds = {
      slow: '0.5s',
      normal: '0.3s',
      fast: '0.15s',
    };
    root.style.setProperty('--animation-speed', animationSpeeds[customization.animationSpeed] || animationSpeeds.normal);
    
    // Apply animations toggle
    if (!customization.showAnimations || !customization.animations) {
      root.classList.add('no-animations');
    } else {
      root.classList.remove('no-animations');
    }
    
    // Apply custom CSS if provided
    if (customization.customCSS) {
      let styleElement = document.getElementById('user-custom-css');
      if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = 'user-custom-css';
        document.head.appendChild(styleElement);
      }
      styleElement.textContent = customization.customCSS;
    }
    
    // Store in localStorage for immediate access
    localStorage.setItem('appearanceCustomization', JSON.stringify(customization));
  }

  /**
   * Load customization from localStorage (for immediate application)
   */
  static loadFromLocalStorage(): ComponentCustomization | null {
    try {
      const stored = localStorage.getItem('appearanceCustomization');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading customization from localStorage:', error);
    }
    return null;
  }

  /**
   * Reset to default customization
   */
  static resetCustomization(): ComponentCustomization {
    return DEFAULT_CUSTOMIZATION;
  }
}

