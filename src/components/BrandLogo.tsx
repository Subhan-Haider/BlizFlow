'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import globalSettingsService, { GlobalSettings } from '@/services/globalSettingsService';

interface BrandLogoProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    /** If true, wraps the entire logo in a single link */
    link?: boolean;
    href?: string;
    /** Not used currently but kept for API compatibility */
    showText?: boolean;
    animate?: boolean;
    clickableLogo?: boolean;
    clickableText?: boolean;
    /** 'dark' = white logo for dark backgrounds, 'light' = dark logo for light backgrounds, 'auto' = system dark mode */
    theme?: 'light' | 'dark' | 'auto';
}

export function BrandLogo({
    size = 'md',
    className = '',
    link = false,
    href = '/dashboard',
    animate = true,
    clickableLogo = false,
    theme = 'auto',
}: BrandLogoProps) {
    const [settings, setSettings] = React.useState<GlobalSettings>(globalSettingsService.getCurrentSettings());

    React.useEffect(() => {
        const unsubscribe = globalSettingsService.subscribe((newSettings) => {
            setSettings(newSettings);
        });
        return unsubscribe;
    }, []);

    const sizes = {
        sm: 40,
        md: 58,
        lg: 74,
        xl: 104,
    };

    const iconSize = sizes[size] ?? sizes.md;

    // CSS filter/blend classes based on theme
    let iconClasses = 'w-full h-full object-contain';
    let wrapperBlend = '';



    const LogoIcon = (
        <motion.div
            className={`relative flex items-center justify-center overflow-hidden select-none shrink-0 ${wrapperBlend}`}
            style={{ height: iconSize, width: iconSize }}
            {...(animate ? { whileHover: { scale: 1.05 }, whileTap: { scale: 0.95 } } : {})}
        >
            <Image
                src={settings.branding.logoUrl || "/logo.png"}
                alt={settings.branding.appName || "BlizFlow"}
                width={iconSize}
                height={iconSize}
                className={iconClasses}
                priority
            />
        </motion.div>
    );

    // Clickable icon (granular or link mode)
    if (clickableLogo || link) {
        return (
            <Link
                href={href}
                className={`inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full ${className}`}
            >
                {LogoIcon}
            </Link>
        );
    }

    // Static (non-clickable)
    return (
        <div className={`inline-flex items-center pointer-events-none select-none ${className}`}>
            {LogoIcon}
        </div>
    );
}
