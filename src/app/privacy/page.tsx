import type { Metadata } from 'next';
import { PolicyLayout } from '@/components/PolicyLayout';

export const metadata: Metadata = { title: 'Privacy Policy | BlizFlow' };

const sections = [
  ["introduction","Introduction"],
  ["collection","Information we collect"],
  ["usage","How we use information"],
  ["sharing","Sharing and disclosure"],
  ["security","Data security"],
  ["rights","Your rights"],
  ["contact","Contact"],
] as const;

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Privacy Policy" sections={sections}>
      {/* Introduction */}
      <section id="introduction">
        <div>
          <div>
            <h2>1. Introduction</h2>
            <p>
              BlizFlow ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our Service. Please read this policy carefully. If you do not agree with these terms, please do not access the Service.
            </p>
          </div>
        </div>
      </section>

      {/* Information Collection */}
      <section id="collection">
        <div>
          <h2>2. Information We Collect</h2>
          <p>Data transparency is at the heart of our operations.</p>
        </div>
        <div>
          {[
            {
              title: 'Personal Information',
              items: ['Account names & emails', 'Billing information', 'Support messages', 'Survey responses']
            },
            {
              title: 'Business Infrastructure',
              items: ['Company details & tax IDs', 'Client rosters', 'Invoice analytics', 'Document metadata']
            }
          ].map((group, i) => (
            <div key={i}>
              <div>
                <h3>{group.title}</h3>
              </div>
              <div>
                <ul>
                  {group.items.map((item, j) => (
                    <li key={j}>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Usage */}
      <section id="usage">
        <h2>3. How We Use Information</h2>
        <div>
          {[
            { title: 'Core Service', text: 'To maintain and improve platform functionality.' },
            { title: 'Communication', text: 'To send security alerts and admin updates.' },
            { title: 'Optimizing', text: 'To personalize your analytics and insights.' }
          ].map((item, i) => (
            <div key={i}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sharing */}
      <section id="sharing">
        <h2>4. Sharing & Disclosure</h2>
        <div>
          <div>
            <p>
              We do not sell your data. Disclosure only occurs with specialized providers for payments (Stripe/PayPal), email delivery, and legal compliance.
            </p>
            <div>
              {['Payment Processors', 'Email Services', 'Cloud Storage', 'Legal Requests'].map((tag) => (
                <span key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security">
        <div>
          <div>
            <h2>5. Data Security</h2>
            <p>
              We implement enterprise-grade security including end-to-end encryption at rest and in transit, regular audits, and zero-trust access controls.
            </p>
            <div>
              <div>
                <span>AES-256 Bit Encryption</span>
              </div>
              <div>
                <span>SSL/TLS Protection</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Your Rights */}
      <section id="rights">
        <div>
          <div>
            <h2>You own your data.</h2>
            <p>Detailed Control of Your Privacy Rights</p>
          </div>
          <div>
            {[
              { l: 'Access' },
              { l: 'Correction' },
              { l: 'Deletion' },
              { l: 'Portability' }
            ].map((btn) => (
              <div key={btn.l}>
                <span>{btn.l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Us */}
      <section id="contact">
        <h2>Questions about privacy?</h2>
        <p>Our Data Protection Officer is ready to help you.</p>
        <div>
          <div>
            <h3>General Privacy</h3>
            <p><a href="mailto:hello@subhanh.com">hello@subhanh.com</a></p>
          </div>
          <div>
            <h3>DPO Officer</h3>
            <p><a href="mailto:hello@subhanh.com">hello@subhanh.com</a></p>
          </div>
        </div>
      </section>
    </PolicyLayout>
  );
}
