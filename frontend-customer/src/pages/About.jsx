import React from 'react';
import { Eyebrow, Ornament, Paragraphs, RichText } from '../theme3/ui';
import useSiteContent from '../hooks/useSiteContent';
import ABOUT_DEFAULTS from '../content/aboutDefaults';

// About page, in the theme 3 (luxury) design: Arno Pro headings with one word
// in Baby Girly Script, Lato text. The text is edited in the admin
// (Content Management → About Page); "*word*" marks the script word.

const pad = (n) => String(n).padStart(2, '0');

export default function About() {
  const { content, ready } = useSiteContent('about', ABOUT_DEFAULTS);
  const { intro, services, onePlace, process, commitment, promise } = content;

  return (
    <div className={`bg-[#F6F2EA] text-[#0F0E0C] transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      {/* Intro */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-24 pb-20 text-center">
        {intro.eyebrow && <Eyebrow>{intro.eyebrow}</Eyebrow>}
        <h1 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.05]">
          <RichText text={intro.title} />
        </h1>
        <Ornament className="mt-10" />
        <div className="mt-10 max-w-2xl mx-auto space-y-5 font-lux font-medium text-lg text-[#6B645A] leading-relaxed">
          <Paragraphs text={intro.text} />
          {intro.statement && <p className="font-serif text-2xl text-[#0F0E0C]">{intro.statement}</p>}
          <Paragraphs text={intro.textAfter} />
        </div>
        {(intro.goalLead || intro.goal) && (
          <p className="mt-12 font-serif text-3xl sm:text-4xl leading-snug">
            {intro.goalLead} {intro.goal && <span className="italic text-[#7A5C30]">{intro.goal}</span>}
          </p>
        )}
      </section>

      {/* What we do */}
      {services.visible && (
        <section className="bg-[#EDE6D8] border-y border-[#DDD5C7]">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-24">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="font-serif text-4xl sm:text-5xl leading-tight">
                <RichText text={services.title} />
              </h2>
              {services.text && <p className="mt-6 font-lux font-medium text-[#6B645A]">{services.text}</p>}
            </div>
            {services.items.length > 0 && (
              <div className={`mt-16 grid grid-cols-1 ${services.items.length >= 3 ? 'md:grid-cols-3' : services.items.length === 2 ? 'md:grid-cols-2' : ''} border-t border-[#CFC5B3] md:divide-x divide-[#CFC5B3]`}>
                {services.items.map((s, i) => (
                  <div key={i} className="pt-10 pb-6 md:px-10 first:md:pl-0 last:md:pr-0 border-b md:border-b-0 border-[#CFC5B3]">
                    <span className="font-serif italic text-2xl text-[#7A5C30]">{pad(i + 1)}.</span>
                    <h3 className="mt-4 font-serif text-3xl">{s.title}</h3>
                    {s.text && <p className="mt-4 font-lux font-medium text-[#6B645A] leading-relaxed">{s.text}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* One place, complete solution */}
      {onePlace.visible && (
        <section className="bg-[#0F0E0C] text-[#F6F2EA]">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 py-24 text-center">
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-tight">
              <RichText text={onePlace.title} highlightClass="text-[#C9A96E]" />
            </h2>
            <Ornament dark className="mt-10" />
            <div className="mt-10 space-y-5 font-lux font-medium text-lg text-[#F6F2EA]/70 leading-relaxed">
              <Paragraphs text={onePlace.text} />
            </div>
          </div>
        </section>
      )}

      {/* How we work */}
      {process.visible && (
        <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-24 grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-4">
            <h2 className="font-serif text-4xl sm:text-5xl leading-tight">
              <RichText text={process.title} />
            </h2>
          </div>
          <ol className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-12 border-t border-[#CFC5B3]">
            {process.items.map((step, i) => (
              <li key={i} className="flex gap-6 py-8 border-b border-[#CFC5B3]">
                <span className="font-serif italic text-2xl text-[#7A5C30] w-10 shrink-0">{pad(i + 1)}</span>
                <div>
                  <h3 className="font-serif text-2xl">{step.title}</h3>
                  {step.text && <p className="mt-2 font-lux font-medium text-[#6B645A] leading-relaxed">{step.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Commitment */}
      {commitment.visible && (
        <section className="bg-[#EDE6D8] border-t border-[#DDD5C7]">
          <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center">
            <h2 className="font-serif text-4xl sm:text-5xl leading-tight">
              <RichText text={commitment.title} />
            </h2>
            <div className="mt-8 space-y-5 font-lux font-medium text-lg text-[#6B645A] leading-relaxed">
              <Paragraphs text={commitment.text} />
            </div>
          </div>
        </section>
      )}

      {/* Promise */}
      {promise.visible && (
        <section className="max-w-4xl mx-auto px-5 sm:px-8 py-24 text-center">
          {promise.eyebrow && <Eyebrow>{promise.eyebrow}</Eyebrow>}
          <blockquote className="mt-8 font-serif text-4xl sm:text-5xl leading-[1.15]">
            <RichText text={promise.quote} />
          </blockquote>
          <Ornament className="mt-12" />
          {promise.signature && (
            <p className="mt-8 font-lux font-semibold text-sm uppercase tracking-[0.32em] text-[#7A5C30]">
              {promise.signature}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
