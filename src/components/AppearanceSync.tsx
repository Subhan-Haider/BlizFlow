'use client';

import { useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, onSnapshot } from 'firebase/firestore';
import globalSettingsService from '@/services/globalSettingsService';
import { db } from '@/firebase';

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
  const activeScheme = scheme === 'purple' ? 'green' : scheme;
  root.classList.add(`color-scheme-${activeScheme}`);

  // Update CSS variables
  const colorSchemes: Record<string, Record<string, string>> = {
    default: {
      '--primary': '161 94% 24%',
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
  };

  const colors = colorSchemes[activeScheme] || colorSchemes.default;
  Object.entries(colors).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
};

const applyFontSize = (fontSize: 'small' | 'medium' | 'large') => {
  const root = document.documentElement;
  root.classList.remove('font-size-small', 'font-size-medium', 'font-size-large');
  root.classList.add(`font-size-${fontSize}`);
};


type Preferences = {
  theme?: 'light' | 'dark' | 'system';
  colorScheme?: string;
  fontSize?: 'small' | 'medium' | 'large';
};

export default function AppearanceSync() {
  const uid = useUser().user?.uid;

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    let defaults = globalSettingsService.getCurrentSettings().appearance || {};
    let preferences: Preferences = {};

    function apply() {
      const overrides = defaults.allowUserOverride === false ? {} : preferences;
      applyTheme(overrides.theme || defaults.defaultTheme || 'light');
      applyColorScheme(overrides.colorScheme || defaults.defaultColorScheme || 'default');
      applyFontSize(overrides.fontSize || defaults.defaultFontSize || 'medium');
    }

    apply();
    const stopGlobal = globalSettingsService.subscribe(settings => {
      defaults = settings.appearance || {};
      apply();
    });
    const stopUser = uid && onSnapshot(doc(db, 'users', uid, 'settings', 'appearance'), snapshot => {
      preferences = snapshot.data() || {};
      apply();
    }, () => {
      preferences = {};
      apply();
    });
    media.addEventListener('change', apply);
    return () => {
      media.removeEventListener('change', apply);
      stopGlobal();
      if (stopUser) stopUser();
    };
  }, [uid]);

  return null;
}
