'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Search, Menu, X, User, ChevronDown } from 'lucide-react';
import headerFooterBuilderService, { HeaderConfig } from '@/services/headerFooterBuilderService';
import { useUser } from '@/firebase/auth/use-user';
import { NotificationCenter } from './NotificationCenter';
import { BrandLogo } from './BrandLogo';

export function Header() {
  const { user } = useUser();
  const [config, setConfig] = useState<HeaderConfig | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    loadConfig();

    // Handle scroll effect
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const loadConfig = async () => {
    try {
      const headerConfig = await headerFooterBuilderService.getHeaderConfig();
      if (headerConfig) {
        setConfig(headerConfig);
      }
    } catch (error) {
      console.error('Error loading header config:', error);
    }
  };

  // Only use config after mount to avoid hydration mismatch
  const useConfig = mounted && config;

  const defaultNavItems = [
    { id: 'about', label: 'About', href: 'https://about.subhanh.com/' },
  ];

  // Always use default nav items initially to avoid hydration mismatch
  const navItems = ((mounted && config?.navigation?.items) ? config.navigation.items : defaultNavItems)
    .filter(({ href }) => !/^\/(?:api|blog|careers|changelog|community|cookies|docs|download|guides|integrations|pricing|refund|security|tutorials|updates)(?:[/?#]|$)/i.test(href));

  // Determine header classes
  const headerClasses = cn(
    "fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b",
    mounted && config ? (
      config.transparent ? "bg-transparent" : "bg-white border-gray-100 shadow-sm"
    ) : (
      "bg-white border-gray-100 shadow-sm"
    )
  );

  // Determine nav classes
  const getNavClasses = () => {
    return cn(
      "hidden lg:flex items-center gap-6",
      mounted && config?.navigation?.position === 'left' && "justify-start",
      mounted && config?.navigation?.position === 'right' && "justify-end",
      (!mounted || !config?.navigation?.position || config?.navigation?.position === 'center') && "justify-center absolute left-1/2 -translate-x-1/2"
    );
  };

  useEffect(() => {
    if (mounted && config && mobileMenuRef.current) {
      mobileMenuRef.current.style.setProperty('--mobile-menu-bg-color', config.backgroundColor || '#ffffff');
    }
  }, [mounted, config, mobileMenuOpen]);

  return (
    <header
      ref={headerRef}
      className={headerClasses}
      suppressHydrationWarning
    >
      <div className="container mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        <div className="h-14 sm:h-16 md:h-24 flex items-center justify-between">
          {/* Left Side - Logo and Navigation */}
          <div className="flex items-center gap-6 md:gap-8 flex-1">
            {/* Logo */}
            <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2 focus:outline-none" onClick={() => setMobileMenuOpen(false)}>
              <BrandLogo size="lg" />
            </Link>

            {/* Navigation */}
            <nav
              className={`${getNavClasses()} hidden lg:flex`}
              suppressHydrationWarning
            >
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="relative px-4 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors duration-200 group"
                  target={(mounted && config?.navigation?.items?.find(i => i.id === item.id)?.external) ? '_blank' : undefined}
                  rel={(mounted && config?.navigation?.items?.find(i => i.id === item.id)?.external) ? 'noopener noreferrer' : undefined}
                >
                  {item.label}
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-600 to-emerald-600 group-hover:w-full transition-all duration-300"></span>
                  {(mounted && config?.navigation?.items?.find(i => i.id === item.id)?.badge) && (
                    <span className="ml-2 text-xs bg-gradient-to-r from-blue-500 to-emerald-500 text-white px-2 py-0.5 rounded-full font-semibold">
                      {config.navigation.items.find(i => i.id === item.id)?.badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right Side - Buttons */}
          <div className="flex items-center gap-3 md:gap-4 ml-auto">
            {/* Search Bar */}
            {(mounted && config?.searchBar?.enabled) && (
              <div className="hidden md:flex items-center">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  <Input
                    placeholder={config.searchBar.placeholder || 'Search...'}
                    className="w-64 pl-10 bg-gray-50 border-gray-200 focus:bg-white focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Notification Center */}
            {user && (
              <div className="flex items-center">
                <NotificationCenter />
              </div>
            )}

            {/* CTA Buttons */}
            {(mounted && config?.ctaButton?.show) ? (
              <Link href={config.ctaButton.href}>
                <Button
                  variant={config.ctaButton.variant}
                  className="hidden sm:flex"
                >
                  {config.ctaButton.text}
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/sign-in" className="hidden sm:block">
                  <Button
                    variant="ghost"
                    className="text-gray-700 hover:text-blue-600 font-medium"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link href="/sign-up">
                  <Button
                    className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hidden sm:flex"
                  >
                    Get Started
                  </Button>
                  <Button
                    size="icon"
                    className="sm:hidden bg-gradient-to-r from-blue-600 to-emerald-600 text-white"
                  >
                    <User className="h-5 w-5" />
                  </Button>
                </Link>
              </>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6 text-gray-700" />
              ) : (
                <Menu className="h-6 w-6 text-gray-700" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Premium Mobile Menu */}
      {mobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          className={cn(
            "fixed inset-x-0 top-14 sm:top-16 bottom-0 bg-white/95 text-gray-900 backdrop-blur-md border-t border-gray-100 overflow-y-auto lg:hidden z-40 transition-all duration-300 ease-in-out"
          )}
        >
          <nav className="container mx-auto px-4 py-6 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="block px-4 py-3 rounded-lg text-gray-700 hover:bg-blue-50 hover:text-blue-600 font-medium transition-colors duration-200"
                onClick={() => setMobileMenuOpen(false)}
                target={(mounted && config?.navigation?.items?.find(i => i.id === item.id)?.external) ? '_blank' : undefined}
                rel={(mounted && config?.navigation?.items?.find(i => i.id === item.id)?.external) ? 'noopener noreferrer' : undefined}
              >
                {item.label}
                {(mounted && config?.navigation?.items?.find(i => i.id === item.id)?.badge) && (
                  <span className="ml-2 text-xs bg-gradient-to-r from-blue-500 to-emerald-500 text-white px-2 py-0.5 rounded-full font-semibold">
                    {config.navigation.items.find(i => i.id === item.id)?.badge}
                  </span>
                )}
              </Link>
            ))}
            {user && (
              <Link
                href="/settings/notifications"
                className="block px-4 py-3 rounded-lg text-gray-700 hover:bg-blue-50 hover:text-blue-600 font-medium transition-colors duration-200"
                onClick={() => setMobileMenuOpen(false)}
              >
                Notifications
              </Link>
            )}
            <div className="pt-4 border-t border-gray-200 space-y-2">
              <Link href="/sign-in" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start text-gray-700">
                  Sign In
                </Button>
              </Link>
              <Link href="/sign-up" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white font-semibold">
                  Get Started
                </Button>
              </Link>
            </div>
          </nav>
        </div>
      )
      }
    </header >
  );
}

