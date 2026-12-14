import React from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { Eyebrow, Ornament, RichText, SmartLink } from './ui';
import useHomeContent from '../hooks/useHomeContent';
import useSiteContent from '../hooks/useSiteContent';
import OUR_WORK_DEFAULTS from '../content/ourWorkDefaults';

// Theme 3 footer: centred invitation, then a quiet four-column directory.
export default function Footer() {
  const { settings, getWhatsAppLink } = useSettings();
  const { content } = useHomeContent();
  const { cta, footer } = content;
  const showOurWork = useSiteContent('ourWork', OUR_WORK_DEFAULTS).content.page.visible !== false;

  const collection = [
    { label: 'Visiting Cards', to: '/category/visiting-card' },
    { label: 'Box Packaging', to: '/category/box-packaging' },
    { label: 'Wedding Cards', to: '/category/wedding-card' },
    { label: 'Stickers', to: '/category/sticker' },
    { label: 'Standees', to: '/category/standee' },
    { label: 'The full collection', to: '/services' }
  ];
  const house = [
    { label: 'Our Work', to: '/our-work' },
    { label: 'Process', to: '/process' },
    { label: 'About', to: '/about-us' },
    { label: 'Contact', to: '/contact' },
    { label: 'Project Brief', to: '/project-brief' }
  ].filter((l) => showOurWork || l.to !== '/our-work');
  const brandName = settings.businessName?.replace(/\s+(Printing|Creative|Atelier|Design).*$/i, '') || 'SCAUP LINE';

  return (
    <footer className="bg-[#0F0E0C] text-[#F6F2EA]">
      {/* Invitation */}
      {cta.visible && (
      <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-24 pb-20 text-center border-b border-white/10">
        {cta.eyebrow && <Eyebrow dark>{cta.eyebrow}</Eyebrow>}
        <h2 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.05]">
          <RichText text={cta.title} highlightClass="text-[#C9A96E]" />
        </h2>
        {cta.text && (
          <p className="mt-6 font-lux font-medium text-[#F6F2EA]/60 max-w-md mx-auto">{cta.text}</p>
        )}
        {(cta.primaryButton || cta.secondaryButton) && (
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {cta.primaryButton && (
              <SmartLink
                href={cta.primaryLink || '/project-brief'}
                className="h-14 px-10 inline-flex items-center bg-[#C9A96E] text-[#0F0E0C] font-lux text-[12px] uppercase tracking-[0.28em] hover:bg-[#F6F2EA] transition-colors"
              >
                {cta.primaryButton}
              </SmartLink>
            )}
            {cta.secondaryButton && (
              <a
                href={getWhatsAppLink(cta.whatsappMessage)}
                target="_blank"
                rel="noreferrer"
                className="h-14 px-10 inline-flex items-center border border-[#C9A96E]/60 text-[#F6F2EA] font-lux text-[12px] uppercase tracking-[0.28em] hover:border-[#C9A96E] hover:text-[#C9A96E] transition-colors"
              >
                {cta.secondaryButton}
              </a>
            )}
          </div>
        )}
      </section>
      )}

      {/* Directory */}
      <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16 grid grid-cols-2 md:grid-cols-12 gap-10">
        <div className="col-span-2 md:col-span-5">
          <span className="inline-block bg-[#F6F2EA] px-3 py-2">
            <img
              src={settings.businessLogo || '/scaup-logo.png'}
              alt={settings.businessName || 'SCAUP LINE'}
              className="h-9 w-auto object-contain mix-blend-multiply"
            />
          </span>
          <p className="mt-6 font-serif text-2xl italic text-[#F6F2EA]/80 max-w-xs leading-snug">
            {footer.tagline}
          </p>
        </div>

        <div className="md:col-span-2">
          <Eyebrow dark>Collection</Eyebrow>
          <ul className="mt-5 space-y-3 font-lux font-medium text-sm text-[#F6F2EA]/60">
            {collection.map((l) => (
              <li key={l.to}><Link to={l.to} className="hover:text-[#C9A96E] transition-colors">{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2">
          <Eyebrow dark>The House</Eyebrow>
          <ul className="mt-5 space-y-3 font-lux font-medium text-sm text-[#F6F2EA]/60">
            {house.map((l) => (
              <li key={l.to}><Link to={l.to} className="hover:text-[#C9A96E] transition-colors">{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="col-span-2 md:col-span-3">
          <Eyebrow dark>Visit & Contact</Eyebrow>
          <address className="mt-5 not-italic space-y-3 font-lux font-medium text-sm text-[#F6F2EA]/60 leading-relaxed">
            <p>{settings.businessAddress || 'Pan-India Delivery & Nationwide Tracked Shipping'}</p>
            <p>{settings.contactNumber || `+${settings.whatsappNumber}`}</p>
            <p>{settings.businessEmail || 'contact@scaupline.in'}</p>
          </address>
        </div>
      </section>

      {/* Base */}
      <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pb-10">
        <Ornament dark className="mb-8" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 font-lux text-[11px] uppercase tracking-[0.24em] text-[#F6F2EA]/40">
          <p>© {new Date().getFullYear()} {brandName}</p>
          <div className="flex items-center gap-8">
            <Link to="/terms-and-conditions" className="hover:text-[#F6F2EA]">Terms</Link>
            <Link to="/privacy-policy" className="hover:text-[#F6F2EA]">Privacy &amp; Policies</Link>
          </div>
        </div>
      </section>
    </footer>
  );
}
