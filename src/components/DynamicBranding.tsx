'use client';

import { useEffect } from 'react';
import globalSettingsService from '@/services/globalSettingsService';

export default function DynamicBranding() {
    useEffect(() => {
        const unsubscribe = globalSettingsService.subscribe((settings) => {
            const { appName, faviconUrl } = settings.branding;

            // Update Tab Title
            if (appName && !document.title.includes(appName)) {
                // If the title is static (e.g. "Pricing"), we might want to append and keep the original
                // But for now, let's at least ensure the app name is reflected if it's the default
                if (document.title === "BlizFlow" || document.title.includes("Professional Business Management")) {
                    document.title = `${appName} - Business Management`;
                }
            }

            // Update Favicon
            if (faviconUrl && faviconUrl !== '/favicon.ico') {
                const links = document.querySelectorAll("link[rel*='icon']");
                links.forEach((link: any) => {
                    link.href = faviconUrl;
                });

                // If no link exists, create one
                if (links.length === 0) {
                    const newLink = document.createElement('link');
                    newLink.rel = 'icon';
                    newLink.href = faviconUrl;
                    document.head.appendChild(newLink);
                }
            }
        });

        return unsubscribe;
    }, []);

    return null;
}
