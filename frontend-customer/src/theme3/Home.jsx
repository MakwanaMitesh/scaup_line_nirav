import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import axios from 'axios';
import { useSettings } from '../context/SettingsContext';
import { Eyebrow, Ornament, RichText, SmartLink, coverOf, toRoman } from './ui';
import useHomeContent from '../hooks/useHomeContent';

export default function Home() {
  const { getWhatsAppLink } = useSettings();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const { content, ready } = useHomeContent();
  const { hero, ribbon, collection, philosophy, parent } = content;

  useEffect(() => {
    axios.get('/api/categories')
      .then(res => {
        if (res.data.success) setCategories(res.data.data);
      })
      .catch(err => console.error('Error fetching categories:', err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.tagline && c.tagline.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  }, [categories, query]);

  // Hero photos: the ones uploaded in the admin, else category covers.
  const heroMainCat = categories[1] || categories[0];
  const heroSecondCat = categories[0];
  const heroMain = hero.mainImage
    ? { src: hero.mainImage, link: hero.mainLink, caption: hero.mainCaption, alt: hero.mainCaption || 'SCAUP LINE' }
    : heroMainCat && {
        src: coverOf(heroMainCat),
        link: `/category/${heroMainCat.slug}`,
        caption: `No. ${toRoman(categories.indexOf(heroMainCat) + 1)} — ${heroMainCat.name}`,
        alt: heroMainCat.name
      };
  const heroSecond = hero.secondImage
    ? { src: hero.secondImage, link: hero.secondLink, alt: '' }
    : heroSecondCat && heroSecondCat !== heroMainCat && { src: coverOf(heroSecondCat), link: `/category/${heroSecondCat.slug}`, alt: heroSecondCat.name };

  return (
    <div className="bg-[#F6F2EA] text-[#0F0E0C]">

      {/* HERO */}
      {hero.visible && (
      <section className="bg-[#0F0E0C] text-[#F6F2EA] overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-20 lg:py-0 lg:min-h-[calc(100vh-6rem)] grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          <div className={`lg:col-span-6 xl:col-span-5 transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            {hero.eyebrow && <Eyebrow dark>{hero.eyebrow}</Eyebrow>}
            <h1 className="mt-8 font-serif text-6xl sm:text-7xl xl:text-8xl leading-[0.95] tracking-tight">
              <RichText text={hero.title} highlightClass="text-[#C9A96E]" />
            </h1>
            {hero.subtitle && (
              <p className="mt-8 font-lux font-medium text-lg text-[#F6F2EA]/65 max-w-md leading-relaxed">{hero.subtitle}</p>
            )}
            {(hero.primaryButton || hero.secondaryButton) && (
              <div className="mt-12 flex flex-col sm:flex-row sm:items-center gap-6">
                {hero.primaryButton && (
                  <a
                    href="#collection"
                    className="h-14 px-10 inline-flex items-center justify-center whitespace-nowrap bg-[#C9A96E] text-[#0F0E0C] font-lux text-[12px] uppercase tracking-[0.28em] hover:bg-[#F6F2EA] transition-colors"
                  >
                    {hero.primaryButton}
                  </a>
                )}
                {hero.secondaryButton && (
                  <a
                    href={getWhatsAppLink(hero.whatsappMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start sm:self-auto font-lux text-[12px] uppercase tracking-[0.28em] text-[#F6F2EA]/80 pb-1 border-b border-[#C9A96E]/60 hover:text-[#C9A96E] hover:border-[#C9A96E] transition-colors"
                  >
                    {hero.secondaryButton}
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Framed imagery */}
          <div className="lg:col-span-6 xl:col-span-7 relative h-[460px] sm:h-[560px] lg:h-[640px]">
            {heroMain && ready ? (
              <SmartLink href={heroMain.link} className="group absolute right-0 top-0 w-[78%] h-[86%]">
                <span aria-hidden="true" className="absolute inset-0 translate-x-4 translate-y-4 border border-[#C9A96E]/50" />
                <img src={heroMain.src} alt={heroMain.alt} className="relative w-full h-full object-cover" />
                {heroMain.caption && (
                  <span className="absolute -bottom-10 right-0 font-lux text-[11px] uppercase tracking-[0.28em] text-[#F6F2EA]/50 group-hover:text-[#C9A96E] transition-colors">
                    {heroMain.caption}
                  </span>
                )}
              </SmartLink>
            ) : (
              <div className="absolute right-0 top-0 w-[78%] h-[86%] bg-white/5 animate-pulse" />
            )}
            {heroSecond && ready && (
              <SmartLink href={heroSecond.link} className="absolute left-0 bottom-0 w-[42%] h-[48%] border-[10px] border-[#0F0E0C] shadow-2xl">
                <img src={heroSecond.src} alt={heroSecond.alt} className="w-full h-full object-cover" />
              </SmartLink>
            )}
          </div>
        </div>
      </section>
      )}

      {/* RIBBON */}
      {ribbon.visible && categories.length > 0 && (
        <div className="bg-[#EDE6D8] border-y border-[#DDD5C7] overflow-hidden py-5" aria-hidden="true">
          <div className="flex w-max animate-marquee motion-reduce:animate-none">
            {[0, 1].map(k => (
              <div key={k} className="flex items-center shrink-0">
                {categories.map(c => (
                  <span key={`${k}-${c.id}`} className="flex items-center font-serif italic text-2xl text-[#0F0E0C]/80 whitespace-nowrap">
                    <span className="px-8">{c.name}</span>
                    <span className="w-1.5 h-1.5 rotate-45 border border-[#B8955A]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COLLECTION */}
      <section id="collection" className="scroll-mt-24 max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-24 md:py-32">
        <div className="text-center max-w-2xl mx-auto">
          {collection.eyebrow && <Eyebrow>{collection.eyebrow}</Eyebrow>}
          <h2 className="mt-6 font-serif text-5xl sm:text-6xl leading-tight">
            <RichText text={collection.title} />
          </h2>
          <Ornament className="mt-8" />

          <div className="mt-10 relative max-w-md mx-auto">
            <Search className="w-4 h-4 text-[#6B645A] absolute left-0 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={collection.searchPlaceholder || 'Search'}
              aria-label="Search categories"
              className="w-full bg-transparent border-b border-[#CFC5B3] focus:border-[#0F0E0C] pl-8 pr-8 py-3 font-lux font-medium text-[#0F0E0C] placeholder:text-[#6B645A]/70 outline-none transition-colors text-center"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 -translate-y-1/2 text-[#6B645A] hover:text-[#0F0E0C]"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-16">
            {[...Array(6)].map((_, i) => <div key={i} className="aspect-[4/5] bg-[#EDE6D8] animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-20 text-center">
            <p className="font-serif italic text-2xl text-[#6B645A]">Nothing in the collection matches “{query}”.</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-6 font-lux text-[12px] uppercase tracking-[0.28em] border-b border-[#0F0E0C] pb-1"
            >
              View the full collection
            </button>
          </div>
        ) : (
          <div className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-16 lg:pb-20">
            {filtered.map((cat, i) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`group block ${i % 3 === 1 ? 'lg:translate-y-20' : ''}`}
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[#EDE6D8]">
                  <img
                    src={coverOf(cat)}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                  />
                  <span className="absolute inset-0 bg-[#0F0E0C]/0 group-hover:bg-[#0F0E0C]/15 transition-colors duration-700" />
                  {cat.badge && (
                    <span className="absolute top-5 left-5 bg-[#F6F2EA]/90 backdrop-blur px-3 py-1.5 font-lux text-[10px] uppercase tracking-[0.24em] text-[#0F0E0C]">
                      {cat.badge}
                    </span>
                  )}
                </div>
                <div className="mt-6 flex items-baseline gap-5">
                  <span className="font-serif italic text-lg text-[#7A5C30] w-10 shrink-0">{toRoman(categories.indexOf(cat) + 1)}</span>
                  <div className="flex-1 min-w-0 border-t border-[#DDD5C7] pt-4">
                    <h3 className="font-serif text-3xl leading-tight">{cat.name}</h3>
                    {cat.tagline && <p className="mt-1 font-lux font-medium text-sm text-[#6B645A]">{cat.tagline}</p>}
                    <span className="mt-4 inline-flex items-center gap-2 font-lux font-semibold text-sm text-[#0F0E0C] opacity-70 group-hover:opacity-100 transition-opacity">
                      Discover
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-500 group-hover:translate-x-1" strokeWidth={1.5} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* PHILOSOPHY */}
      {philosophy.visible && (
      <section className="bg-[#EDE6D8] border-t border-[#DDD5C7]">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-24 md:py-32 grid grid-cols-1 lg:grid-cols-12 gap-16">
          <div className="lg:col-span-6">
            {philosophy.eyebrow && <Eyebrow>{philosophy.eyebrow}</Eyebrow>}
            <blockquote className="mt-8 font-serif text-4xl sm:text-5xl leading-[1.15]">
              <RichText text={philosophy.quote} />
            </blockquote>
          </div>
          {philosophy.items.length > 0 && (
            <div className="lg:col-span-5 lg:col-start-8 divide-y divide-[#CFC5B3] border-y border-[#CFC5B3]">
              {philosophy.items.map((p, i) => (
                <div key={i} className="py-8 flex gap-8">
                  <span className="font-serif italic text-2xl text-[#7A5C30] w-8 shrink-0">{toRoman(i + 1)}</span>
                  <div>
                    <h3 className="font-serif text-2xl">{p.title}</h3>
                    {p.text && <p className="mt-2 font-lux font-medium text-[#6B645A] leading-relaxed">{p.text}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* PARENT COMPANY */}
      {parent.visible && (
      <section className="bg-[#F6F2EA] border-t border-[#DDD5C7]">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-20 md:py-24 text-center">
          <h2 className="font-serif text-5xl sm:text-6xl tracking-[0.04em] leading-none">{parent.title}</h2>
          {parent.tagline && (
            <p className="mt-5 font-lux font-semibold text-xs sm:text-sm uppercase tracking-[0.32em] text-[#7A5C30]">
              {parent.tagline}
            </p>
          )}
          <Ornament className="mt-10" />
          {(parent.lead || parent.companyName) && (
            <p className="mt-10 font-lux font-medium text-sm text-[#6B645A]">
              {parent.lead} <span className="font-serif text-lg text-[#0F0E0C]">{parent.companyName}</span>
            </p>
          )}
          {parent.text && <p className="mt-2 font-lux font-medium text-sm text-[#6B645A]">{parent.text}</p>}
          {parent.buttonText && parent.url && (
            <SmartLink
              href={parent.url}
              className="mt-6 inline-flex items-center gap-2 font-lux font-semibold text-sm text-[#0F0E0C] border-b border-[#0F0E0C]/40 pb-1 hover:text-[#7A5C30] hover:border-[#7A5C30] transition-colors"
            >
              {parent.buttonText}
              <ArrowUpRight className="w-4 h-4" />
            </SmartLink>
          )}
        </div>
      </section>
      )}
    </div>
  );
}
