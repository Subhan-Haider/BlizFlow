import { Bell, Building2, Palette, Plug, Shield, User } from 'lucide-react';

export const settingsLinks = [
  { href: '/settings/profile', label: 'Profile', icon: User, keywords: ['account', 'avatar', 'name', 'bio', 'phone', 'settings'] },
  { href: '/settings/security', label: 'Security', icon: Shield, keywords: ['password', 'two-factor', '2fa', 'auth'] },
  { href: '/settings/appearance', label: 'Appearance', icon: Palette, keywords: ['theme', 'dark mode', 'color'] },
  { href: '/settings/notifications', label: 'Notifications', icon: Bell, keywords: ['alert', 'reminder', 'email'] },
  { href: '/settings', label: 'Business', icon: Building2, keywords: ['company', 'invoice preferences', 'config', 'configure'] },
  { href: '/settings/integrations', label: 'Integrations', icon: Plug, keywords: ['api', 'connect', 'third-party'] },
];
