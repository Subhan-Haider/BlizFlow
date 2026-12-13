import type { Metadata } from 'next';
import { PolicyLayout } from '@/components/PolicyLayout';

export const metadata: Metadata = { title: 'Terms of Service | BlizFlow' };

const sections = [
  ["acceptance", "Acceptance"],
  ["license", "Use license"],
  ["registration", "Registration"],
  ["billing", "Subscription and billing"],
  ["prohibited", "Prohibited behavior"],
  ["proprietary", "Proprietary rights"],
  ["liability", "Limitation of liability"],
  ["contact", "Contact"],
] as const;

export default function TermsOfServicePage() {
  return (
    <PolicyLayout title="Terms of Service" sections={sections}>
      {/* Acceptance of Terms */}
      <section id="acceptance">
        <h2>
          1. Acceptance
        </h2>
        <p>
          By accessing and using BlizFlow ("the Service"), you accept and agree to be bound by the terms and provisions of this agreement. Our platform is designed to provide high-end business tools, and your usage constitutes a professional agreement with our standards.
        </p>
      </section>

      {/* License & Registration */}
      <div>
        <section id="license">
          <h2>2. Use License</h2>
          <p>
            Permission is granted for personal, non-commercial transitory viewing only. This is a license grant, not a transfer of title.
          </p>
          <ul>
            <li> No reverse engineering</li>
            <li> No commercial copying</li>
            <li> No watermark removal</li>
          </ul>
        </section>
        <section id="registration">
          <h2>3. Registration</h2>
          <p>
            Account security is a mutual responsibility. You agree to provide accurate information and maintain your credentials safely.
          </p>
          <div>
            <span>Security first policy active</span>
          </div>
        </section>
      </div>

      {/* Billing */}
      <section id="billing">
        <div>
          <h2>4. Subscription & Billing</h2>
          <div>
            {[
              { t: 'Auto-Renewal', d: 'Subscriptions renew automatically unless cancelled.' },
              { t: 'Transparent Pricing', d: 'Price changes are notified 30 days in advance.' },
              { t: 'Advance Billing', d: 'Plans are charged monthly or annually in advance.' }
            ].map((item, i) => (
              <div key={i}>
                <h3>{item.t}</h3>
                <p>{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Prohibited */}
      <section id="prohibited">
        <div>
          <h2>6. Prohibited Behavior</h2>
        </div>
        <div>
          {[
            'Illegal data transmission',
            'Impersonating staff or users',
            'Viral or malicious code entry',
            'System restriction interference',
            'Copyright infringement',
            'Automated scraping/extraction'
          ].map((text, i) => (
            <div key={i}>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Intellectual Property & Liability */}
      <div>
        <section id="proprietary">
          <h2>Proprietary Rights</h2>
          <p>
            The Service and its original content, features, and functionality are owned by BlizFlow and are protected by international copyright and intellectual property laws. All trademarks and logos are reserved.
          </p>
        </section>
        <section id="liability">
          <h2>Limitation of Liability</h2>
          <p>
            "We are not liable for indirect, incidental, or consequential losses resulting from your use of the platform."
          </p>
        </section>
      </div>

      {/* Final Contact */}
      <section id="contact">
        <div>
          <h2>Legal Clarity</h2>
          <p>Final Contact Information</p>
          <div>
            <div>
              <p>Legal Enquiries</p>
              <p><a href="mailto:hello@subhanh.com">hello@subhanh.com</a></p>
            </div>
            <div>
              <p>Platform Support</p>
              <p><a href="mailto:hello@subhanh.com">hello@subhanh.com</a></p>
            </div>
          </div>
        </div>
      </section>
    </PolicyLayout>
  );
}
