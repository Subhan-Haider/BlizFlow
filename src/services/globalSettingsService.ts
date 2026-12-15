import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface GlobalBranding {
    appName: string;
    logoUrl: string;
    faviconUrl: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
}

export interface GlobalSettings {
    branding: GlobalBranding;
    appearance: any;
    currency: any;
    tax: any;
    paymentGateways: any;
    webhooks: any;
    templates: any;
    localization: any;
    updatedAt?: any;
}

const DEFAULT_BRANDING: GlobalBranding = {
    appName: 'BizFlow',
    logoUrl: '/logo.svg',
    faviconUrl: '/favicon.ico',
    primaryColor: '#3b82f6',
    secondaryColor: '#10b981',
    accentColor: '#28a745',
};

const DEFAULT_SETTINGS: GlobalSettings = {
    branding: DEFAULT_BRANDING,
    appearance: {},
    currency: { defaultCurrency: 'USD', currencySymbol: '$' },
    tax: { enableTax: false, defaultTaxRate: 0 },
    paymentGateways: {},
    webhooks: {},
    templates: {},
    localization: {},
};

class GlobalSettingsService {
    private settings: GlobalSettings = DEFAULT_SETTINGS;
    private listeners: ((settings: GlobalSettings) => void)[] = [];
    private unsubscribe: (() => void) | null = null;
    private initialized = false;

    constructor() {
        this.initListener();
    }

    private initListener() {
        if (typeof window === 'undefined') return;

        const docRef = doc(db, 'systemSettings', 'global');
        this.unsubscribe = onSnapshot(docRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.data();
                this.settings = {
                    ...DEFAULT_SETTINGS,
                    ...data,
                    branding: { ...DEFAULT_BRANDING, ...(data.branding || {}) }
                } as GlobalSettings;
                this.initialized = true;
                this.notifyListeners();
            } else {
                this.settings = DEFAULT_SETTINGS;
                this.initialized = true;
                this.notifyListeners();
            }
        }, (error) => {
            console.error('Error listening to global settings:', error);
        });
    }

    async getSettings(): Promise<GlobalSettings> {
        if (this.initialized) return this.settings;

        const docRef = doc(db, 'systemSettings', 'global');
        try {
            const snapshot = await getDoc(docRef);
            if (snapshot.exists()) {
                const data = snapshot.data();
                this.settings = {
                    ...DEFAULT_SETTINGS,
                    ...data,
                    branding: { ...DEFAULT_BRANDING, ...(data.branding || {}) }
                } as GlobalSettings;
                this.initialized = true;
                return this.settings;
            }
        } catch (error) {
            console.error('Error fetching global settings:', error);
        }
        return DEFAULT_SETTINGS;
    }

    async saveSettings(settings: Partial<GlobalSettings>): Promise<void> {
        const docRef = doc(db, 'systemSettings', 'global');
        await setDoc(docRef, {
            ...settings,
            updatedAt: serverTimestamp(),
        }, { merge: true });
        // Local update happens via onSnapshot
    }

    subscribe(callback: (settings: GlobalSettings) => void) {
        this.listeners.push(callback);
        if (this.initialized) {
            callback(this.settings);
        }
        return () => {
            this.listeners = this.listeners.filter((l) => l !== callback);
        };
    }

    private notifyListeners() {
        this.listeners.forEach((callback) => callback(this.settings));
    }

    getCurrentSettings() {
        return this.settings;
    }
}

const globalSettingsService = new GlobalSettingsService();
export default globalSettingsService;
