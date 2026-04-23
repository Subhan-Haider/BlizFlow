import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface InvoiceTheme {
  id: string;
  name: string;
  category: 'professional' | 'modern' | 'minimal' | 'colorful' | 'elegant' | 'bold' | 'creative' | 'classic';
  preview: {
    primaryColor: string;
    secondaryColor: string;
    backgroundColor: string;
    textColor: string;
    accentColor: string;
  };
  styles: {
    header: {
      background: string;
      textColor: string;
      borderColor: string;
    };
    body: {
      background: string;
      textColor: string;
      borderColor: string;
    };
    footer: {
      background: string;
      textColor: string;
      borderColor: string;
    };
    table: {
      headerBackground: string;
      headerTextColor: string;
      rowBackground: string;
      rowTextColor: string;
      borderColor: string;
    };
    button: {
      background: string;
      textColor: string;
      hoverBackground: string;
    };
  };
  fonts: {
    heading: string;
    body: string;
  };
  layout: 'standard' | 'compact' | 'spacious' | 'minimal';
  addonId?: string; // If theme comes from an addon
}

// Generate 100+ invoice themes
const generateThemes = (): InvoiceTheme[] => {
  const themes: InvoiceTheme[] = [];
  const categories: InvoiceTheme['category'][] = ['professional', 'modern', 'minimal', 'colorful', 'elegant', 'bold', 'creative', 'classic'];
  const layouts: InvoiceTheme['layout'][] = ['standard', 'compact', 'spacious', 'minimal'];
  
  const colorSchemes = [
    // Professional themes
    { primary: '#2563eb', secondary: '#1e40af', bg: '#ffffff', text: '#1f2937', accent: '#3b82f6' },
    { primary: '#059669', secondary: '#047857', bg: '#ffffff', text: '#1f2937', accent: '#10b981' },
    { primary: '#7c3aed', secondary: '#6d28d9', bg: '#ffffff', text: '#1f2937', accent: '#8b5cf6' },
    { primary: '#dc2626', secondary: '#b91c1c', bg: '#ffffff', text: '#1f2937', accent: '#ef4444' },
    { primary: '#ea580c', secondary: '#c2410c', bg: '#ffffff', text: '#1f2937', accent: '#f97316' },
    
    // Modern themes
    { primary: '#0ea5e9', secondary: '#0284c7', bg: '#f8fafc', text: '#0f172a', accent: '#38bdf8' },
    { primary: '#8b5cf6', secondary: '#7c3aed', bg: '#faf5ff', text: '#1e1b4b', accent: '#a78bfa' },
    { primary: '#ec4899', secondary: '#db2777', bg: '#fdf2f8', text: '#831843', accent: '#f472b6' },
    { primary: '#14b8a6', secondary: '#0d9488', bg: '#f0fdfa', text: '#134e4a', accent: '#5eead4' },
    { primary: '#f59e0b', secondary: '#d97706', bg: '#fffbeb', text: '#78350f', accent: '#fbbf24' },
    
    // Minimal themes
    { primary: '#374151', secondary: '#1f2937', bg: '#ffffff', text: '#111827', accent: '#4b5563' },
    { primary: '#6b7280', secondary: '#4b5563', bg: '#f9fafb', text: '#111827', accent: '#9ca3af' },
    { primary: '#9ca3af', secondary: '#6b7280', bg: '#ffffff', text: '#1f2937', accent: '#d1d5db' },
    
    // Colorful themes
    { primary: '#ef4444', secondary: '#dc2626', bg: '#fef2f2', text: '#991b1b', accent: '#f87171' },
    { primary: '#10b981', secondary: '#059669', bg: '#ecfdf5', text: '#065f46', accent: '#34d399' },
    { primary: '#3b82f6', secondary: '#2563eb', bg: '#eff6ff', text: '#1e40af', accent: '#60a5fa' },
    { primary: '#f59e0b', secondary: '#d97706', bg: '#fffbeb', text: '#92400e', accent: '#fbbf24' },
    { primary: '#8b5cf6', secondary: '#7c3aed', bg: '#f5f3ff', text: '#5b21b6', accent: '#a78bfa' },
    { primary: '#ec4899', secondary: '#db2777', bg: '#fdf2f8', text: '#9f1239', accent: '#f472b6' },
    
    // Elegant themes
    { primary: '#1e293b', secondary: '#0f172a', bg: '#ffffff', text: '#1e293b', accent: '#334155' },
    { primary: '#4338ca', secondary: '#3730a3', bg: '#eef2ff', text: '#312e81', accent: '#6366f1' },
    { primary: '#7c2d12', secondary: '#6b1d0f', bg: '#fff7ed', text: '#7c2d12', accent: '#c2410c' },
    { primary: '#065f46', secondary: '#064e3b', bg: '#ecfdf5', text: '#065f46', accent: '#059669' },
    
    // Bold themes
    { primary: '#000000', secondary: '#1f2937', bg: '#ffffff', text: '#000000', accent: '#374151' },
    { primary: '#dc2626', secondary: '#991b1b', bg: '#ffffff', text: '#1f2937', accent: '#ef4444' },
    { primary: '#2563eb', secondary: '#1e40af', bg: '#ffffff', text: '#1f2937', accent: '#3b82f6' },
    { primary: '#059669', secondary: '#047857', bg: '#ffffff', text: '#1f2937', accent: '#10b981' },
  ];
  
  const fontCombinations = [
    { heading: 'Inter', body: 'Inter' },
    { heading: 'Roboto', body: 'Roboto' },
    { heading: 'Poppins', body: 'Open Sans' },
    { heading: 'Montserrat', body: 'Lato' },
    { heading: 'Playfair Display', body: 'Source Sans Pro' },
    { heading: 'Merriweather', body: 'Merriweather Sans' },
    { heading: 'Oswald', body: 'Lato' },
    { heading: 'Raleway', body: 'Raleway' },
  ];
  
  let themeId = 1;
  
  categories.forEach((category, catIndex) => {
    layouts.forEach((layout, layoutIndex) => {
      colorSchemes.forEach((colors, colorIndex) => {
        const fontIndex = (catIndex + layoutIndex + colorIndex) % fontCombinations.length;
        const fonts = fontCombinations[fontIndex];
        
        const theme: InvoiceTheme = {
          id: `theme-${themeId}`,
          name: `${category.charAt(0).toUpperCase() + category.slice(1)} ${layout.charAt(0).toUpperCase() + layout.slice(1)} ${colorIndex + 1}`,
          category,
          preview: {
            primaryColor: colors.primary,
            secondaryColor: colors.secondary,
            backgroundColor: colors.bg,
            textColor: colors.text,
            accentColor: colors.accent,
          },
          styles: {
            header: {
              background: colors.primary,
              textColor: '#ffffff',
              borderColor: colors.secondary,
            },
            body: {
              background: colors.bg,
              textColor: colors.text,
              borderColor: colors.accent,
            },
            footer: {
              background: category === 'minimal' ? colors.bg : colors.secondary,
              textColor: category === 'minimal' ? colors.text : '#ffffff',
              borderColor: colors.accent,
            },
            table: {
              headerBackground: colors.primary,
              headerTextColor: '#ffffff',
              rowBackground: colors.bg,
              rowTextColor: colors.text,
              borderColor: colors.accent,
            },
            button: {
              background: colors.primary,
              textColor: '#ffffff',
              hoverBackground: colors.secondary,
            },
          },
          fonts,
          layout,
        };
        
        themes.push(theme);
        themeId++;
        
        if (themeId > 100) return; // Stop at 100 themes
      });
      if (themeId > 100) return;
    });
    if (themeId > 100) return;
  });
  
  return themes.slice(0, 100); // Ensure exactly 100 themes
};

export const INVOICE_THEMES = generateThemes();

export interface InvoiceThemeSettings {
  selectedThemeId: string;
  enabledThemeIds: string[]; // Themes that are enabled for use
  customThemes?: InvoiceTheme[];
  updatedAt?: string;
}

const DEFAULT_SETTINGS: InvoiceThemeSettings = {
  selectedThemeId: 'theme-1',
  enabledThemeIds: [], // Empty array means all themes are enabled by default
};

class InvoiceThemeService {
  /**
   * Get all available themes (filtered by enabled themes)
   */
  async getAllThemes(): Promise<InvoiceTheme[]> {
    const settings = await this.getSettings();
    const allThemes = INVOICE_THEMES;
    
    // If no enabled themes specified, return all themes
    if (!settings.enabledThemeIds || settings.enabledThemeIds.length === 0) {
      return allThemes;
    }
    
    // Return only enabled themes
    return allThemes.filter(theme => settings.enabledThemeIds.includes(theme.id));
  }

  /**
   * Get all themes synchronously (for admin - no filtering)
   */
  getAllThemesSync(): InvoiceTheme[] {
    return INVOICE_THEMES;
  }

  /**
   * Get theme by ID
   */
  getThemeById(themeId: string): InvoiceTheme | undefined {
    return INVOICE_THEMES.find(theme => theme.id === themeId);
  }

  /**
   * Get themes by category
   */
  getThemesByCategory(category: InvoiceTheme['category']): InvoiceTheme[] {
    return INVOICE_THEMES.filter(theme => theme.category === category);
  }

  /**
   * Get current theme settings
   */
  async getSettings(): Promise<InvoiceThemeSettings> {
    try {
      const settingsRef = doc(db, 'systemSettings', 'invoiceTheme');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        return { ...DEFAULT_SETTINGS, ...settingsDoc.data() } as InvoiceThemeSettings;
      }
      
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Error getting invoice theme settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Update theme settings
   */
  async updateSettings(settings: Partial<InvoiceThemeSettings>): Promise<boolean> {
    try {
      const settingsRef = doc(db, 'systemSettings', 'invoiceTheme');
      const currentSettings = await this.getSettings();
      
      await setDoc(settingsRef, {
        ...currentSettings,
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      
      return true;
    } catch (error) {
      console.error('Error updating invoice theme settings:', error);
      return false;
    }
  }

  /**
   * Get selected theme
   */
  async getSelectedTheme(): Promise<InvoiceTheme> {
    const settings = await this.getSettings();
    const theme = this.getThemeById(settings.selectedThemeId);
    return theme || INVOICE_THEMES[0];
  }

  /**
   * Set selected theme
   */
  async setSelectedTheme(themeId: string): Promise<boolean> {
    return await this.updateSettings({ selectedThemeId: themeId });
  }

  /**
   * Get themes from addons
   */
  async getAddonThemes(): Promise<InvoiceTheme[]> {
    try {
      // Check for themes in addons collection
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const addonsRef = collection(db, 'addons');
      const themesQuery = query(addonsRef, where('type', '==', 'invoice-theme'));
      const snapshot = await getDocs(themesQuery);
      
      const addonThemes: InvoiceTheme[] = [];
      snapshot.forEach(doc => {
        const addonData = doc.data();
        if (addonData.themes && Array.isArray(addonData.themes)) {
          addonThemes.push(...addonData.themes);
        }
      });
      
      return addonThemes;
    } catch (error) {
      console.error('Error getting addon themes:', error);
      return [];
    }
  }

  /**
   * Get all themes (built-in + addon, filtered by enabled)
   */
  async getAllAvailableThemes(): Promise<InvoiceTheme[]> {
    const builtInThemes = await this.getAllThemes();
    const addonThemes = await this.getAddonThemes();
    const settings = await this.getSettings();
    
    // Filter addon themes if enabledThemeIds is set
    let filteredAddonThemes = addonThemes;
    if (settings.enabledThemeIds && settings.enabledThemeIds.length > 0) {
      filteredAddonThemes = addonThemes.filter(theme => 
        settings.enabledThemeIds.includes(theme.id)
      );
    }
    
    return [...builtInThemes, ...filteredAddonThemes];
  }

  /**
   * Get all themes without filtering (for admin)
   */
  getAllThemesUnfiltered(): InvoiceTheme[] {
    return INVOICE_THEMES;
  }

  /**
   * Enable/disable themes
   */
  async setEnabledThemes(themeIds: string[]): Promise<boolean> {
    return await this.updateSettings({ enabledThemeIds: themeIds });
  }

  /**
   * Check if theme is enabled
   */
  async isThemeEnabled(themeId: string): Promise<boolean> {
    const settings = await this.getSettings();
    // If no enabled themes specified, all themes are enabled
    if (!settings.enabledThemeIds || settings.enabledThemeIds.length === 0) {
      return true;
    }
    return settings.enabledThemeIds.includes(themeId);
  }
}

const invoiceThemeService = new InvoiceThemeService();
export default invoiceThemeService;

