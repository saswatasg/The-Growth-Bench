import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle } from 'lucide-react';
import { WHATSAPP_URL } from '@/lib/constants';
import { CONTACT_EMAIL } from '@/lib/training';

const footerLinks = {
  Services: [
    { label: 'AI Implementation', to: '/services#ai-implementation' },
    { label: 'Growth Strategy', to: '/services#growth-strategy' },
    { label: 'Website & Development', to: '/services#website-development' },
    { label: 'Ads', to: '/services#ads' },
    { label: 'CRO', to: '/services#cro' },
    { label: 'Analytics & Reporting', to: '/services#analytics' },
  ],
  Resources: [
    { label: 'Insights', to: '/resources' },
    { label: 'AI Scorecard', to: '/ai-scorecard' },
    { label: 'Growth Scorecard', to: '/growth-scorecard' },
    { label: 'Claude Practitioner Training', to: '/training/claude-practitioner' },
  ],
  Company: [
    { label: 'Case Studies', to: '/proof' },
    { label: 'About', to: '/about' },
    { label: 'Get Started', to: '/get-started' },
  ],
};

const Footer = () => {
  return (
    <footer className="bg-ink text-canvas">
      {/* Link Grid */}
      <div className="container-site py-[60px] md:py-[80px]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-10">
          {/* Brand + Contact */}
          <div className="col-span-2 md:col-span-1">
            <img src="/logo.png" alt="The Growth Bench" className="h-12 w-auto logo-dark mb-4" loading="lazy" />
            <p className="text-body-sm text-stone leading-relaxed max-w-xs mb-6">
              Full-stack growth partner for D2C brands and early-stage startups. Strategy, systems, scale.
            </p>
            <ul className="space-y-3">
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-body-sm text-stone no-underline hover:text-canvas transition-colors flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5" /> {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="text-body-sm text-stone no-underline hover:text-canvas transition-colors flex items-center gap-2">
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </li>
            </ul>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-caption-sm text-canvas font-medium mb-4 uppercase tracking-wider">{title}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-body-sm text-stone no-underline hover:text-canvas transition-colors py-2 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canvas/40">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-stone/10">
        <div className="container-site flex flex-col md:flex-row items-center justify-between py-6 gap-4">
          <p className="text-caption-sm text-stone">
            &copy; {new Date().getFullYear()} The Growth Bench. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="text-caption-sm text-stone no-underline hover:text-canvas transition-colors">Privacy</Link>
            <Link to="/terms" className="text-caption-sm text-stone no-underline hover:text-canvas transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
