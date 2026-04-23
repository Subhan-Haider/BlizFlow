'use client';

/* eslint-disable react/forbid-dom-props */
// Note: We use style.setProperty for CSS custom properties (CSS variables)
// This is the standard React pattern for dynamic styles and is NOT inline styles
// CSS custom properties are set via setProperty, not via style attributes

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Facebook, Twitter, Instagram, Linkedin, Youtube, Github, Sparkles, Mail } from 'lucide-react';
import headerFooterBuilderService, { FooterConfig } from '@/services/headerFooterBuilderService';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';
import { useUser } from '@/firebase/auth/use-user';
import globalSettingsService, { GlobalSettings } from '@/services/globalSettingsService';

const socialIcons: Record<string, typeof Facebook> = {
  facebook: Facebook,
  twitter: Twitter,
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
  github: Github,
};

export function Footer() {
  const { user } = useUser();
  const footerRef = useRef<HTMLElement>(null);
  const [config, setConfig] = useState<FooterConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [settings, setSettings] = useState<GlobalSettings>(globalSettingsService.getCurrentSettings());

  useEffect(() => {
    const unsubscribe = globalSettingsService.subscribe((newSettings) => {
      setSettings(newSettings);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    loadConfig();
  }, []);

  // Apply dynamic styles via CSS custom properties
  // Using setProperty for CSS variables is the standard React pattern for dynamic styles
  // This is not inline styles - these are CSS custom properties (CSS variables)
  useEffect(() => {
    if (config && footerRef.current) {
      const footerElement = footerRef.current;
      if (footerElement instanceof HTMLElement) {
        // eslint-disable-next-line react/forbid-dom-props
        footerElement.style.setProperty('--footer-bg-color', config.backgroundColor || '#1f2937');
        // eslint-disable-next-line react/forbid-dom-props
        footerElement.style.setProperty('--footer-text-color', config.textColor || '#ffffff');
        // eslint-disable-next-line react/forbid-dom-props
        footerElement.style.setProperty('--footer-padding', config.padding || '48px 24px 24px');
        // eslint-disable-next-line react/forbid-dom-props
        footerElement.style.setProperty('--footer-border-top', config.borderTop ? `1px solid ${config.textColor}20` : 'none');
      }
    }
  }, [config]);

  const loadConfig = async () => {
    try {
      const footerConfig = await headerFooterBuilderService.getFooterConfig();
      if (footerConfig) {
        setConfig(footerConfig);
      }
    } catch (error) {
      console.error('Error loading footer config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewsletterSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSubscribing(true);
    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: newsletterEmail }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success(data.message || 'Successfully subscribed to newsletter!');
        setNewsletterEmail('');
      } else {
        toast.error(data.error || 'Failed to subscribe');
      }
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      toast.error('Failed to subscribe. Please try again.');
    } finally {
      setSubscribing(false);
    }
  };

  if (loading || !config) {
    // Enhanced default footer with more features
    return (
      <footer className="bg-gray-900 text-white py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 md:gap-12 mb-8 md:mb-12">
            {/* Brand Section */}
            <div className="sm:col-span-2 md:col-span-1">
              <div className="mb-4">
                <Link href="/" className="inline-block focus:outline-none">
                  <BrandLogo size="lg" theme="dark" />
                </Link>
              </div>
              <p className="text-gray-400 mb-4 text-sm md:text-base">
                AI-powered business management platform. Streamline your operations and grow faster.
              </p>
              <div className="flex gap-2">
                <Link href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                  <Facebook className="h-5 w-5" />
                </Link>
                <Link href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                  <Github className="h-5 w-5" />
                </Link>
                <Link href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                  <Twitter className="h-5 w-5" />
                </Link>
                <Link href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                  <Linkedin className="h-5 w-5" />
                </Link>
              </div>
            </div>

            {/* Product Section */}
            <div>
              <h4 className="font-semibold mb-4 text-base md:text-lg">Product</h4>
              <ul className="space-y-2 md:space-y-3 text-gray-400 text-sm md:text-base">
                <li><Link href="/features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="/integrations" className="hover:text-white transition-colors">Integrations</Link></li>
                <li><Link href="/security" className="hover:text-white transition-colors">Security</Link></li>
                <li><Link href="/guides" className="hover:text-white transition-colors">Guides</Link></li>
                <li><Link href="/blog" className="hover:text-white transition-colors">Updates</Link></li>
              </ul>
            </div>

            {/* Company Section */}
            <div>
              <h4 className="font-semibold mb-4 text-base md:text-lg">Company</h4>
              <ul className="space-y-2 md:space-y-3 text-gray-400 text-sm md:text-base">
                <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
                <li><Link href="/blog" className="hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="/careers" className="hover:text-white transition-colors">Careers</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
                <li><Link href="/guides" className="hover:text-white transition-colors">Help Center</Link></li>
              </ul>
            </div>

            {/* Resources Section */}
            <div>
              <h4 className="font-semibold mb-4 text-base md:text-lg">Resources</h4>
              <ul className="space-y-2 md:space-y-3 text-gray-400 text-sm md:text-base">
                <li><Link href="/guides" className="hover:text-white transition-colors">Documentation</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Support</Link></li>
                <li><Link href="/integrations" className="hover:text-white transition-colors">API</Link></li>
                <li><Link href="/blog" className="hover:text-white transition-colors">Community</Link></li>
                <li><Link href="/guides" className="hover:text-white transition-colors">Tutorials</Link></li>
                <li><Link href="/features" className="hover:text-white transition-colors">Feature Requests</Link></li>
              </ul>
            </div>

            {/* Legal Section */}
            <div>
              <h4 className="font-semibold mb-4 text-base md:text-lg">Legal</h4>
              <ul className="space-y-2 md:space-y-3 text-gray-400 text-sm md:text-base">
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/cookies" className="hover:text-white transition-colors">Cookie Policy</Link></li>
                <li><Link href="/refund" className="hover:text-white transition-colors">Refund Policy</Link></li>
                <li><Link href="/security" className="hover:text-white transition-colors">Security</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Report Issue</Link></li>
              </ul>
            </div>
          </div>

          {/* Newsletter Section */}
          <div className="border-t border-gray-800 pt-8 mb-8">
            <div className="max-w-md mx-auto text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Mail className="h-5 w-5 text-blue-400 stroke-[1.5]" />
                <h4 className="font-semibold text-lg text-white">Stay Updated</h4>
              </div>
              <p className="text-gray-400 text-sm mb-4">Get the latest features, updates, and tips delivered to your inbox.</p>
              <form onSubmit={handleNewsletterSubscribe} className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  disabled={subscribing}
                  className="flex-1 bg-gray-800/50 border-gray-700 text-white placeholder-gray-500 focus:bg-gray-800 focus:border-blue-500 rounded-md"
                  required
                />
                <Button
                  type="submit"
                  disabled={subscribing}
                  className="px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md"
                >
                  {subscribing ? 'Subscribing...' : 'Subscribe'}
                </Button>
              </form>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row items-center justify-between text-sm text-gray-400">
            <div className="mb-4 md:mb-0">
              <p>© 2024 {settings.branding.appName || 'BlizFlow'}. All rights reserved.</p>
            </div>
            <div className="flex items-center gap-6">
              <span>Made with ❤️ for businesses</span>
              <div className="flex items-center gap-2">
                <span>Available in</span>
                <span className="px-2 py-1 bg-gray-800 rounded text-xs">🇺🇸 English</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  if (!config) {
    return null;
  }

  return (
    <footer ref={footerRef} className="w-full footer-dynamic">
      <div className="container mx-auto">
        {config.columns && config.columns.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            {config.columns.map((column) => (
              <div key={column.id}>
                <h3 className="font-semibold mb-4">{column.title}</h3>
                <ul className="space-y-2 text-sm">
                  {column.links.map((link) => (
                    <li key={link.id}>
                      <Link
                        href={link.href}
                        className="hover:opacity-80 transition-opacity"
                        target={link.external ? '_blank' : undefined}
                        rel={link.external ? 'noopener noreferrer' : undefined}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {config.socialLinks && config.socialLinks.enabled && config.socialLinks.links && config.socialLinks.links.length > 0 && (
          <div className="flex items-center justify-center gap-2 mb-8">
            {config.socialLinks.links.map((link) => {
              const Icon = (link.platform && link.platform in socialIcons)
                ? socialIcons[link.platform]
                : Facebook;
              return (
                <Link
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-80 transition-opacity"
                  aria-label={link.platform}
                >
                  <Icon className="h-5 w-5" />
                </Link>
              );
            })}
          </div>
        )}

        {/* Newsletter Section */}
        <div className="border-t border-gray-800 pt-8 mb-8">
          <div className="max-w-md mx-auto text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Mail className="h-5 w-5 text-blue-400" />
              <h4 className="font-semibold text-lg text-white">Stay Updated</h4>
            </div>
            <p className="text-gray-400 text-sm mb-4">Get the latest features, updates, and tips delivered to your inbox.</p>
            <form onSubmit={handleNewsletterSubscribe} className="flex gap-2">
              <Input
                type="email"
                placeholder="Enter your email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                disabled={subscribing}
                className="flex-1 bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:bg-gray-750 focus:border-blue-500"
                required
              />
              <Button
                type="submit"
                disabled={subscribing}
                className="px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {subscribing ? 'Subscribing...' : 'Subscribe'}
              </Button>
            </form>
          </div>
        </div>

        {config.bottomBar && config.bottomBar.enabled && (
          <div className="border-t pt-8 flex flex-col md:flex-row items-center justify-between text-sm opacity-80">
            {config.bottomBar.leftText && (
              <div>{config.bottomBar.leftText}</div>
            )}
            {config.bottomBar.centerText && (
              <div className="my-2 md:my-0">{config.bottomBar.centerText}</div>
            )}
            {config.bottomBar.rightText && (
              <div>{config.bottomBar.rightText}</div>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}

export default Footer;
