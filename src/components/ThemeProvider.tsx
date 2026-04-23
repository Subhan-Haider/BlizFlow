'use client';

import { useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();

  const applyTheme = (theme: 'light' | 'dark' | 'system') => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      // System theme
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const applyColorScheme = (scheme: string) => {
    const root = document.documentElement;
    root.classList.remove('color-scheme-default', 'color-scheme-blue', 'color-scheme-green', 'color-scheme-purple');
    root.classList.add(`color-scheme-${scheme}`);

    // Update CSS variables
    const colorSchemes: Record<string, Record<string, string>> = {
      default: {
        '--primary': '221.2 83.2% 53.3%',
        '--primary-foreground': '210 40% 98%',
      },
      blue: {
        '--primary': '217.2 91.2% 59.8%',
        '--primary-foreground': '210 40% 98%',
      },
      green: {
        '--primary': '142.1 76.2% 36.3%',
        '--primary-foreground': '210 40% 98%',
      },
      purple: {
        '--primary': '262.1 83.3% 57.8%',
        '--primary-foreground': '210 40% 98%',
      },
    };

    const colors = colorSchemes[scheme] || colorSchemes.default;
    Object.entries(colors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  };

  const applyFontSize = (fontSize: 'small' | 'medium' | 'large') => {
    const root = document.documentElement;
    root.classList.remove('font-size-small', 'font-size-medium', 'font-size-large');
    root.classList.add(`font-size-${fontSize}`);
  };

  useEffect(() => {
    // Load global settings first
    const loadGlobalSettings = async () => {
      try {
        const globalSettingsDoc = await getDoc(doc(db, 'systemSettings', 'global'));
        
        if (globalSettingsDoc.exists()) {
          const globalData = globalSettingsDoc.data();
          const globalAppearance = globalData.appearance;
          
          if (globalAppearance) {
            // Apply global defaults
            const globalTheme = globalAppearance.defaultTheme || 'light';
            const globalColorScheme = globalAppearance.defaultColorScheme || 'default';
            const globalFontSize = globalAppearance.defaultFontSize || 'medium';
            const allowUserOverride = globalAppearance.allowUserOverride !== false; // Default to true
            
            // If user override is not allowed, use global settings only
            if (!user || !allowUserOverride) {
              applyTheme(globalTheme);
              applyColorScheme(globalColorScheme);
              applyFontSize(globalFontSize);
              
              if (!user) return; // No user, so we're done
            }
            
            // If user override is allowed, check user settings
            if (user && allowUserOverride) {
              const userSettingsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'appearance'));
              
              if (userSettingsDoc.exists()) {
                const userSettings = userSettingsDoc.data();
                // Use user settings if available, otherwise use global
                applyTheme(userSettings.theme || globalTheme);
                applyColorScheme(userSettings.colorScheme || globalColorScheme);
                applyFontSize(userSettings.fontSize || globalFontSize);
              } else {
                // No user settings, use global
                applyTheme(globalTheme);
                applyColorScheme(globalColorScheme);
                applyFontSize(globalFontSize);
              }
            }
          } else {
            // No global appearance settings, use defaults
            if (!user) {
              applyTheme('light');
              applyColorScheme('default');
              applyFontSize('medium');
              return;
            }
          }
        } else {
          // No global settings, use defaults
          if (!user) {
            applyTheme('light');
            applyColorScheme('default');
            applyFontSize('medium');
            return;
          }
        }
      } catch (error) {
        console.error('Error loading global settings:', error);
        // Fallback to defaults
        if (!user) {
          applyTheme('light');
          applyColorScheme('default');
          applyFontSize('medium');
          return;
        }
      }
    };

    loadGlobalSettings();

    if (!user) {
      return;
    }

    // Listen for real-time changes to global settings
    const unsubscribeGlobal = onSnapshot(
      doc(db, 'systemSettings', 'global'),
      (globalDoc) => {
        if (globalDoc.exists()) {
          const globalData = globalDoc.data();
          const globalAppearance = globalData.appearance;
          
          if (globalAppearance) {
            const allowUserOverride = globalAppearance.allowUserOverride !== false;
            
            // If override not allowed, apply global immediately
            if (!allowUserOverride) {
              applyTheme(globalAppearance.defaultTheme || 'light');
              applyColorScheme(globalAppearance.defaultColorScheme || 'default');
              applyFontSize(globalAppearance.defaultFontSize || 'medium');
            }
          }
        }
      },
      (error) => {
        console.error('Error listening to global settings:', error);
      }
    );

    // Listen for real-time changes to user appearance settings
    const unsubscribeUser = onSnapshot(
      doc(db, `users/${user.uid}/settings`, 'appearance'),
      (settingsDoc) => {
        // Check if user override is allowed
        getDoc(doc(db, 'systemSettings', 'global')).then(globalDoc => {
          if (globalDoc.exists()) {
            const globalData = globalDoc.data();
            const globalAppearance = globalData.appearance;
            const allowUserOverride = globalAppearance?.allowUserOverride !== false;
            
            if (allowUserOverride && settingsDoc.exists()) {
              const settings = settingsDoc.data();
              const theme = settings.theme || globalAppearance?.defaultTheme || 'light';
              const colorScheme = settings.colorScheme || globalAppearance?.defaultColorScheme || 'default';
              const fontSize = settings.fontSize || globalAppearance?.defaultFontSize || 'medium';

              applyTheme(theme);
              applyColorScheme(colorScheme);
              applyFontSize(fontSize);
            } else if (!allowUserOverride && globalAppearance) {
              // User override not allowed, use global
              applyTheme(globalAppearance.defaultTheme || 'light');
              applyColorScheme(globalAppearance.defaultColorScheme || 'default');
              applyFontSize(globalAppearance.defaultFontSize || 'medium');
            }
          } else {
            // No global settings, use user settings or defaults
            if (settingsDoc.exists()) {
              const settings = settingsDoc.data();
              applyTheme(settings.theme || 'light');
              applyColorScheme(settings.colorScheme || 'default');
              applyFontSize(settings.fontSize || 'medium');
            } else {
              applyTheme('light');
              applyColorScheme('default');
              applyFontSize('medium');
            }
          }
        });
      },
      (error) => {
        console.error('Error listening to theme changes:', error);
        // Apply default theme on error - set to light
        applyTheme('light');
        applyColorScheme('default');
        applyFontSize('medium');
      }
    );

    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (!user) {
        if (e.matches) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return;
      }

      // Check if user has system theme selected
      const settingsDoc = doc(db, `users/${user.uid}/settings`, 'appearance');
      onSnapshot(settingsDoc, (doc) => {
        if (doc.exists()) {
          const settings = doc.data();
          if (settings.theme === 'system') {
            if (e.matches) {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          }
        }
      }, () => {});
    };

    mediaQuery.addEventListener('change', handleChange);
    
    return () => {
      unsubscribeGlobal();
      unsubscribeUser();
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [user]);

  return <>{children}</>;
}

