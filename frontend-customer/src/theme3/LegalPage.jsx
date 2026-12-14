import React from 'react';
import { Eyebrow, Ornament, Paragraphs, RichText, toRoman } from './ui';
import useSiteContent from '../hooks/useSiteContent';

// Shared layout for the legal pages (Privacy & Policies, Terms & Conditions),
// in the theme 3 design: a contents list with roman numerals and the sections.
// The text is edited in the admin (Content Management). In a section's text
// each line is one point, and a line starting with "- " is a sub-point of the
// line above it.

function Bullet() {
  return <span aria-hidden="true" className="mt-[0.6em] w-1.5 h-1.5 rotate-45 border border-[#B8955A] shrink-0" />;
}

const slug = (s, i) =>
  `${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section'}-${i + 1}`;

// "line\n- sub\n- sub\nline" → [{text, sub:[…]}, …]
function toPoints(text) {
  const points = [];
  String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const sub = line.match(/^[-–•]\s*(.*)$/);
      if (sub && points.length) points[points.length - 1].sub.push(sub[1]);
      else points.push({ text: sub ? sub[1] : line, sub: [] });
    });
  return points;
}

export default function LegalPage({ contentKey, defaults, navLabel }) {
  const { content, ready } = useSiteContent(contentKey, defaults);
  const { page, policies } = content;
  const sections = (policies.items || []).filter((p) => p.title || p.text);

  return (
    <div className={`bg-[#F6F2EA] text-[#0F0E0C] transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      {/* Header */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-24 pb-16 text-center">
        {page.eyebrow && <Eyebrow>{page.eyebrow}</Eyebrow>}
        <h1 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.05]">
          <RichText text={page.title} />
        </h1>
        <Ornament className="mt-10" />
        {page.intro && (
          <div className="mt-8 max-w-2xl mx-auto space-y-4 font-lux font-medium text-lg text-[#6B645A] leading-relaxed">
            <Paragraphs text={page.intro} />
          </div>
        )}
        {page.lastUpdated && (
          <p className="mt-8 font-lux font-medium text-sm text-[#6B645A]">Last updated: {page.lastUpdated}</p>
        )}
      </section>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 pb-28 grid grid-cols-1 lg:grid-cols-12 gap-14">
        {/* Contents */}
        <nav aria-label={navLabel} className="lg:col-span-4">
          <div className="lg:sticky lg:top-32 border-t border-[#CFC5B3]">
            {sections.map((p, i) => (
              <a
                key={slug(p.title, i)}
                href={`#${slug(p.title, i)}`}
                className="flex items-baseline gap-4 py-3.5 border-b border-[#CFC5B3] font-lux font-medium text-[#6B645A] hover:text-[#0F0E0C] transition-colors"
              >
                <span className="font-serif italic text-lg text-[#7A5C30] w-8 shrink-0">{toRoman(i + 1)}</span>
                {p.title}
              </a>
            ))}
          </div>
        </nav>

        {/* Sections */}
        <div className="lg:col-span-8 space-y-16">
          {sections.map((p, i) => {
            const points = toPoints(p.text);
            return (
              <section key={slug(p.title, i)} id={slug(p.title, i)} className="scroll-mt-32">
                <div className="flex items-baseline gap-5 border-b border-[#DDD5C7] pb-5">
                  <span className="font-serif italic text-2xl text-[#7A5C30] w-10 shrink-0">{toRoman(i + 1)}</span>
                  <h2 className="font-serif text-3xl sm:text-4xl leading-tight">{p.title}</h2>
                </div>
                {points.length === 1 && points[0].sub.length === 0 ? (
                  <p className="mt-6 font-lux font-medium text-[#3F3A33] leading-relaxed">{points[0].text}</p>
                ) : (
                  <ul className="mt-6 space-y-4 font-lux font-medium text-[#3F3A33] leading-relaxed">
                    {points.map((item, j) => (
                      <li key={j}>
                        <div className="flex gap-4">
                          <Bullet />
                          <span>{item.text}</span>
                        </div>
                        {item.sub.length > 0 && (
                          <ul className="mt-3 ml-10 space-y-2 text-[#6B645A]">
                            {item.sub.map((s, k) => (
                              <li key={k} className="flex gap-3">
                                <span aria-hidden="true" className="text-[#B8955A]">–</span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
