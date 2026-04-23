export interface ReceiptTheme {
  id: string;
  name: string;
  category: 'professional' | 'modern' | 'minimal' | 'colorful' | 'elegant' | 'bold' | 'creative' | 'classic' | 'vintage' | 'tech';
  description: string;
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
      fontSize: string;
    };
    body: {
      background: string;
      textColor: string;
      borderColor: string;
      fontSize: string;
    };
    footer: {
      background: string;
      textColor: string;
      borderColor: string;
      fontSize: string;
    };
    table: {
      headerBackground: string;
      headerTextColor: string;
      rowBackground: string;
      rowTextColor: string;
      borderColor: string;
    };
  };
  fonts: {
    heading: string;
    body: string;
  };
  layout: 'standard' | 'compact' | 'spacious' | 'minimal';
}

// Generate 50+ receipt themes
const generateReceiptThemes = (): ReceiptTheme[] => {
  const themes: ReceiptTheme[] = [];

  // Professional Themes (10)
  const professionalThemes = [
    { name: 'Classic Professional', primary: '#1f2937', secondary: '#374151', accent: '#3b82f6' },
    { name: 'Corporate Blue', primary: '#1e40af', secondary: '#3b82f6', accent: '#60a5fa' },
    { name: 'Business Gray', primary: '#4b5563', secondary: '#6b7280', accent: '#9ca3af' },
    { name: 'Executive Black', primary: '#000000', secondary: '#1f2937', accent: '#3b82f6' },
    { name: 'Formal Navy', primary: '#1e3a8a', secondary: '#3b82f6', accent: '#60a5fa' },
    { name: 'Corporate Green', primary: '#065f46', secondary: '#059669', accent: '#10b981' },
    { name: 'Business Brown', primary: '#78350f', secondary: '#92400e', accent: '#d97706' },
    { name: 'Professional Purple', primary: '#581c87', secondary: '#7c3aed', accent: '#a78bfa' },
    { name: 'Corporate Teal', primary: '#134e4a', secondary: '#0d9488', accent: '#14b8a6' },
    { name: 'Executive Indigo', primary: '#312e81', secondary: '#4f46e5', accent: '#818cf8' },
  ];

  professionalThemes.forEach((theme, index) => {
    themes.push({
      id: `professional-${index + 1}`,
      name: theme.name,
      category: 'professional',
      description: `Professional ${theme.name.toLowerCase()} theme for business receipts`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: theme.primary,
          textColor: '#ffffff',
          borderColor: theme.secondary,
          fontSize: '16px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: '#e5e7eb',
          fontSize: '14px',
        },
        footer: {
          background: '#f9fafb',
          textColor: '#6b7280',
          borderColor: '#e5e7eb',
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.secondary,
          headerTextColor: '#ffffff',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: '#e5e7eb',
        },
      },
      fonts: {
        heading: 'Arial, sans-serif',
        body: 'Arial, sans-serif',
      },
      layout: 'standard',
    });
  });

  // Modern Themes (10)
  const modernThemes = [
    { name: 'Modern Blue', primary: '#3b82f6', secondary: '#60a5fa', accent: '#93c5fd' },
    { name: 'Modern Purple', primary: '#8b5cf6', secondary: '#a78bfa', accent: '#c4b5fd' },
    { name: 'Modern Green', primary: '#10b981', secondary: '#34d399', accent: '#6ee7b7' },
    { name: 'Modern Pink', primary: '#ec4899', secondary: '#f472b6', accent: '#f9a8d4' },
    { name: 'Modern Orange', primary: '#f97316', secondary: '#fb923c', accent: '#fdba74' },
    { name: 'Modern Cyan', primary: '#06b6d4', secondary: '#22d3ee', accent: '#67e8f9' },
    { name: 'Modern Red', primary: '#ef4444', secondary: '#f87171', accent: '#fca5a5' },
    { name: 'Modern Yellow', primary: '#eab308', secondary: '#facc15', accent: '#fde047' },
    { name: 'Modern Teal', primary: '#14b8a6', secondary: '#2dd4bf', accent: '#5eead4' },
    { name: 'Modern Indigo', primary: '#6366f1', secondary: '#818cf8', accent: '#a5b4fc' },
  ];

  modernThemes.forEach((theme, index) => {
    themes.push({
      id: `modern-${index + 1}`,
      name: theme.name,
      category: 'modern',
      description: `Modern ${theme.name.toLowerCase()} theme with vibrant colors`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
          textColor: '#ffffff',
          borderColor: theme.primary,
          fontSize: '18px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: '#e5e7eb',
          fontSize: '14px',
        },
        footer: {
          background: '#f9fafb',
          textColor: '#6b7280',
          borderColor: theme.accent,
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.primary,
          headerTextColor: '#ffffff',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: theme.accent,
        },
      },
      fonts: {
        heading: 'Inter, sans-serif',
        body: 'Inter, sans-serif',
      },
      layout: 'standard',
    });
  });

  // Minimal Themes (8)
  const minimalThemes = [
    { name: 'Pure White', primary: '#ffffff', secondary: '#f9fafb', accent: '#e5e7eb' },
    { name: 'Light Gray', primary: '#f3f4f6', secondary: '#e5e7eb', accent: '#d1d5db' },
    { name: 'Soft Beige', primary: '#fef3c7', secondary: '#fde68a', accent: '#fcd34d' },
    { name: 'Pale Blue', primary: '#eff6ff', secondary: '#dbeafe', accent: '#bfdbfe' },
    { name: 'Mint Green', primary: '#f0fdf4', secondary: '#dcfce7', accent: '#bbf7d0' },
    { name: 'Lavender', primary: '#faf5ff', secondary: '#f3e8ff', accent: '#e9d5ff' },
    { name: 'Peach', primary: '#fff7ed', secondary: '#ffedd5', accent: '#fed7aa' },
    { name: 'Sky Blue', primary: '#f0f9ff', secondary: '#e0f2fe', accent: '#bae6fd' },
  ];

  minimalThemes.forEach((theme, index) => {
    themes.push({
      id: `minimal-${index + 1}`,
      name: theme.name,
      category: 'minimal',
      description: `Minimal ${theme.name.toLowerCase()} theme with clean design`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: theme.primary,
          textColor: '#1f2937',
          borderColor: theme.accent,
          fontSize: '16px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: theme.accent,
          fontSize: '14px',
        },
        footer: {
          background: theme.secondary,
          textColor: '#6b7280',
          borderColor: theme.accent,
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.secondary,
          headerTextColor: '#1f2937',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: theme.accent,
        },
      },
      fonts: {
        heading: 'Helvetica, sans-serif',
        body: 'Helvetica, sans-serif',
      },
      layout: 'minimal',
    });
  });

  // Colorful Themes (8)
  const colorfulThemes = [
    { name: 'Rainbow', primary: '#ec4899', secondary: '#8b5cf6', accent: '#3b82f6' },
    { name: 'Sunset', primary: '#f97316', secondary: '#ec4899', accent: '#8b5cf6' },
    { name: 'Ocean', primary: '#06b6d4', secondary: '#3b82f6', accent: '#6366f1' },
    { name: 'Forest', primary: '#10b981', secondary: '#059669', accent: '#047857' },
    { name: 'Fire', primary: '#ef4444', secondary: '#f97316', accent: '#f59e0b' },
    { name: 'Lavender Dream', primary: '#a78bfa', secondary: '#c084fc', accent: '#d8b4fe' },
    { name: 'Tropical', primary: '#10b981', secondary: '#06b6d4', accent: '#3b82f6' },
    { name: 'Vibrant', primary: '#f59e0b', secondary: '#ec4899', accent: '#8b5cf6' },
  ];

  colorfulThemes.forEach((theme, index) => {
    themes.push({
      id: `colorful-${index + 1}`,
      name: theme.name,
      category: 'colorful',
      description: `Colorful ${theme.name.toLowerCase()} theme with vibrant gradients`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 50%, ${theme.accent} 100%)`,
          textColor: '#ffffff',
          borderColor: theme.primary,
          fontSize: '18px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: theme.accent,
          fontSize: '14px',
        },
        footer: {
          background: `linear-gradient(135deg, ${theme.secondary} 0%, ${theme.accent} 100%)`,
          textColor: '#ffffff',
          borderColor: theme.primary,
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.primary,
          headerTextColor: '#ffffff',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: theme.accent,
        },
      },
      fonts: {
        heading: 'Poppins, sans-serif',
        body: 'Poppins, sans-serif',
      },
      layout: 'spacious',
    });
  });

  // Elegant Themes (6)
  const elegantThemes = [
    { name: 'Royal Gold', primary: '#d97706', secondary: '#f59e0b', accent: '#fbbf24' },
    { name: 'Platinum', primary: '#6b7280', secondary: '#9ca3af', accent: '#d1d5db' },
    { name: 'Burgundy', primary: '#991b1b', secondary: '#dc2626', accent: '#ef4444' },
    { name: 'Emerald', primary: '#047857', secondary: '#059669', accent: '#10b981' },
    { name: 'Sapphire', primary: '#1e40af', secondary: '#2563eb', accent: '#3b82f6' },
    { name: 'Amethyst', primary: '#6b21a8', secondary: '#7c3aed', accent: '#8b5cf6' },
  ];

  elegantThemes.forEach((theme, index) => {
    themes.push({
      id: `elegant-${index + 1}`,
      name: theme.name,
      category: 'elegant',
      description: `Elegant ${theme.name.toLowerCase()} theme for premium receipts`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: theme.primary,
          textColor: '#ffffff',
          borderColor: theme.secondary,
          fontSize: '20px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: '#e5e7eb',
          fontSize: '14px',
        },
        footer: {
          background: theme.secondary,
          textColor: '#ffffff',
          borderColor: theme.primary,
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.primary,
          headerTextColor: '#ffffff',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: theme.accent,
        },
      },
      fonts: {
        heading: 'Georgia, serif',
        body: 'Georgia, serif',
      },
      layout: 'spacious',
    });
  });

  // Bold Themes (5)
  const boldThemes = [
    { name: 'Bold Red', primary: '#dc2626', secondary: '#ef4444', accent: '#f87171' },
    { name: 'Bold Blue', primary: '#1e40af', secondary: '#2563eb', accent: '#3b82f6' },
    { name: 'Bold Green', primary: '#059669', secondary: '#10b981', accent: '#34d399' },
    { name: 'Bold Purple', primary: '#7c3aed', secondary: '#8b5cf6', accent: '#a78bfa' },
    { name: 'Bold Orange', primary: '#ea580c', secondary: '#f97316', accent: '#fb923c' },
  ];

  boldThemes.forEach((theme, index) => {
    themes.push({
      id: `bold-${index + 1}`,
      name: theme.name,
      category: 'bold',
      description: `Bold ${theme.name.toLowerCase()} theme with strong colors`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: theme.primary,
          textColor: '#ffffff',
          borderColor: theme.secondary,
          fontSize: '22px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: theme.accent,
          fontSize: '14px',
        },
        footer: {
          background: theme.secondary,
          textColor: '#ffffff',
          borderColor: theme.primary,
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.primary,
          headerTextColor: '#ffffff',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: theme.accent,
        },
      },
      fonts: {
        heading: 'Arial Black, sans-serif',
        body: 'Arial, sans-serif',
      },
      layout: 'standard',
    });
  });

  // Creative Themes (5)
  const creativeThemes = [
    { name: 'Artistic', primary: '#8b5cf6', secondary: '#ec4899', accent: '#f59e0b' },
    { name: 'Playful', primary: '#f59e0b', secondary: '#ec4899', accent: '#8b5cf6' },
    { name: 'Dynamic', primary: '#3b82f6', secondary: '#10b981', accent: '#f59e0b' },
    { name: 'Energetic', primary: '#ef4444', secondary: '#f97316', accent: '#eab308' },
    { name: 'Fresh', primary: '#10b981', secondary: '#06b6d4', accent: '#3b82f6' },
  ];

  creativeThemes.forEach((theme, index) => {
    themes.push({
      id: `creative-${index + 1}`,
      name: theme.name,
      category: 'creative',
      description: `Creative ${theme.name.toLowerCase()} theme for unique receipts`,
      preview: {
        primaryColor: theme.primary,
        secondaryColor: theme.secondary,
        backgroundColor: '#ffffff',
        textColor: '#1f2937',
        accentColor: theme.accent,
      },
      styles: {
        header: {
          background: `linear-gradient(45deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
          textColor: '#ffffff',
          borderColor: theme.accent,
          fontSize: '18px',
        },
        body: {
          background: '#ffffff',
          textColor: '#1f2937',
          borderColor: theme.accent,
          fontSize: '14px',
        },
        footer: {
          background: `linear-gradient(45deg, ${theme.secondary} 0%, ${theme.accent} 100%)`,
          textColor: '#ffffff',
          borderColor: theme.primary,
          fontSize: '12px',
        },
        table: {
          headerBackground: theme.primary,
          headerTextColor: '#ffffff',
          rowBackground: '#ffffff',
          rowTextColor: '#1f2937',
          borderColor: theme.accent,
        },
      },
      fonts: {
        heading: 'Comic Sans MS, cursive',
        body: 'Arial, sans-serif',
      },
      layout: 'spacious',
    });
  });

  return themes;
};

const RECEIPT_THEMES = generateReceiptThemes();

class ReceiptThemeService {
  /**
   * Get all available themes
   */
  getAllThemes(): ReceiptTheme[] {
    return RECEIPT_THEMES;
  }

  /**
   * Get theme by ID
   */
  getThemeById(id: string): ReceiptTheme | null {
    return RECEIPT_THEMES.find(theme => theme.id === id) || null;
  }

  /**
   * Get themes by category
   */
  getThemesByCategory(category: ReceiptTheme['category']): ReceiptTheme[] {
    return RECEIPT_THEMES.filter(theme => theme.category === category);
  }

  /**
   * Get categories
   */
  getCategories(): string[] {
    return Array.from(new Set(RECEIPT_THEMES.map(theme => theme.category)));
  }
}

export default new ReceiptThemeService();

