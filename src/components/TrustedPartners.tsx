'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import trustedPartnersService, { TrustedPartner } from '@/services/trustedPartnersService';

export default function TrustedPartners() {
  const [partners, setPartners] = useState<TrustedPartner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPartners = async () => {
      try {
        const partnersList = await trustedPartnersService.getTrustedPartners(true);
        setPartners(partnersList);
      } catch (error: any) {
        // Silently handle permission errors for public access
        if (error?.code !== 'permission-denied') {
          console.error('Error loading trusted partners:', error);
        }
      } finally {
        setLoading(false);
      }
    };
    loadPartners();
  }, []);

  if (loading) {
    return null;
  }

  if (partners.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-white border-t border-b">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p className="text-gray-600 text-lg font-medium mb-8">Trusted by 1,000+ businesses worldwide</p>
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 md:gap-12 opacity-60 px-4">
            {partners.map((partner) => (
              partner.websiteUrl ? (
                <Link
                  key={partner.id}
                  href={partner.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-100 transition-opacity duration-300"
                >
                  <div className="relative h-8 sm:h-10 md:h-12 w-24 sm:w-32 md:w-40">
                    <Image
                      src={partner.logoUrl}
                      alt={partner.name}
                      fill
                      className="object-contain filter grayscale hover:grayscale-0 transition-all duration-300"
                      sizes="(max-width: 640px) 100px, (max-width: 768px) 150px, 200px"
                    />
                  </div>
                </Link>
              ) : (
                <div
                  key={partner.id}
                  className="relative h-8 sm:h-10 md:h-12 w-24 sm:w-32 md:w-40"
                >
                  <Image
                    src={partner.logoUrl}
                    alt={partner.name}
                    fill
                    className="object-contain filter grayscale hover:grayscale-0 transition-all duration-300"
                    sizes="(max-width: 640px) 100px, (max-width: 768px) 150px, 200px"
                  />
                </div>
              )
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

