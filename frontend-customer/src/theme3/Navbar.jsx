import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { Ornament } from './ui';
import useSiteContent from '../hooks/useSiteContent';
import OUR_WORK_DEFAULTS from '../content/ourWorkDefaults';

// Theme 3 header: centred wordmark with navigation split either side.
export default function Navbar() {
  const { itemCount } = useCart();
  const { settings, getWhatsAppLink } = useSettings();
  const location = useLocation();
  const showOurWork = useSiteContent('ourWork', OUR_WORK_DEFAULTS).content.page.visible !== false;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    if (path === '/services' && location.pathname.startsWith('/category/')) return true;
    return location.pathname.startsWith(path);
  };

  const left = [
    { label: 'Collection', path: '/services' },
    { label: 'Our Work', path: '/our-work' },
    { label: 'Process', path: '/process' }
  ].filter((l) => showOurWork || l.path !== '/our-work');
  const right = [
    { label: 'About', path: '/about-us' },
    { label: 'Contact', path: '/contact' }
  ];

  const brandName = settings.businessName?.replace(/\s+(Printing|Creative|Atelier|Design).*$/i, '') || 'SCAUP LINE';

  const linkClass = (path) =>
    `font-lux text-[12px] uppercase tracking-[0.24em] pb-1 border-b transition-colors ${
      isActive(path)
        ? 'text-[#0F0E0C] border-[#B8955A]'
        : 'text-[#6B645A] border-transparent hover:text-[#0F0E0C]'
    }`;

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
          scrolled ? 'bg-[#F6F2EA]/90 backdrop-blur-md border-[#DDD5C7]' : 'bg-[#F6F2EA] border-[#DDD5C7]/60'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 h-20 md:h-24 grid grid-cols-[1fr_auto_1fr] items-center">
          {/* Left */}
          <nav className="hidden lg:flex items-center gap-9">
            {left.map((l) => (
              <Link key={l.path} to={l.path} className={linkClass(l.path)}>{l.label}</Link>
            ))}
          </nav>
          <button
            onClick={() => setOpen(true)}
            className="lg:hidden justify-self-start w-10 h-10 -ml-2 flex items-center justify-center text-[#0F0E0C]"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
          </button>

          {/* Centre wordmark */}
          <Link to="/" className="flex flex-col items-center gap-1">
            <img
              src={settings.businessLogo || '/scaup-logo.png'}
              alt={settings.businessName || 'SCAUP LINE'}
              className="h-7 md:h-8 w-auto object-contain mix-blend-multiply"
            />
            <span className="font-serif text-lg md:text-xl tracking-[0.3em] uppercase text-[#0F0E0C] leading-none">
              {brandName}
            </span>
          </Link>

          {/* Right */}
          <div className="flex items-center justify-end gap-9">
            <nav className="hidden lg:flex items-center gap-9">
              {right.map((l) => (
                <Link key={l.path} to={l.path} className={linkClass(l.path)}>{l.label}</Link>
              ))}
            </nav>
            {itemCount > 0 && (
              <Link
                to="/project-brief"
                className="font-lux text-[12px] uppercase tracking-[0.2em] text-[#7A5C30] hover:text-[#0F0E0C]"
                title="View current project brief"
              >
                Brief ({itemCount})
              </Link>
            )}
            <Link
              to={itemCount > 0 ? '/project-brief' : '/contact'}
              className="hidden sm:inline-flex items-center h-11 px-6 border border-[#0F0E0C] font-lux text-[12px] uppercase tracking-[0.24em] text-[#0F0E0C] hover:bg-[#0F0E0C] hover:text-[#F6F2EA] transition-colors"
            >
              Enquire
            </Link>
          </div>
        </div>
      </header>

      {/* Full-screen menu (mobile & tablet) */}
      {open && (
        <div className="fixed inset-0 z-[60] bg-[#0F0E0C] text-[#F6F2EA] flex flex-col lg:hidden">
          <div className="h-20 px-5 sm:px-8 flex items-center justify-between border-b border-white/10">
            <span className="font-serif text-lg tracking-[0.3em] uppercase">{brandName}</span>
            <button onClick={() => setOpen(false)} className="w-10 h-10 -mr-2 flex items-center justify-center" aria-label="Close menu">
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>
          <nav className="flex-1 flex flex-col items-center justify-center gap-6">
            {[{ label: 'Home', path: '/' }, ...left, ...right].map((l) => (
              <Link
                key={l.path}
                to={l.path}
                className={`font-serif text-4xl ${isActive(l.path) ? 'text-[#C9A96E] italic' : 'text-[#F6F2EA]'}`}
              >
                {l.label}
              </Link>
            ))}
            <Ornament dark className="my-4" />
            <Link
              to={itemCount > 0 ? '/project-brief' : '/contact'}
              className="h-12 px-8 inline-flex items-center bg-[#C9A96E] text-[#0F0E0C] font-lux text-[12px] uppercase tracking-[0.24em]"
            >
              {itemCount > 0 ? `Review Brief (${itemCount})` : 'Enquire'}
            </Link>
            <a
              href={getWhatsAppLink('Hello SCAUP LINE Studio, I would like to discuss a creative printing and branding project.')}
              target="_blank"
              rel="noopener noreferrer"
              className="font-lux text-[12px] uppercase tracking-[0.24em] text-[#F6F2EA]/60 hover:text-[#F6F2EA]"
            >
              Private consultation on WhatsApp
            </a>
          </nav>
        </div>
      )}
    </>
  );
}
