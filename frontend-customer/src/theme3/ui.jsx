import React from 'react';
import { Link } from 'react-router-dom';

// Theme 3 (luxury) palette, for reference:
//   onyx #0F0E0C · ivory #F6F2EA · paper #FBF9F4 · sand #EDE6D8
//   champagne gold #C9A96E (on dark) · deep gold #7A5C30 (text on light)
//   taupe #6B645A (body text) · hairline #DDD5C7

export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1200&q=80';

export const coverOf = (cat) =>
  cat.coverImage || (cat.images && cat.images[0]?.imageUrl) || FALLBACK_IMAGE;

export function toRoman(n) {
  const table = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

// Thin gold rule with a small diamond at its centre.
export function Ornament({ className = '', dark = false }) {
  const line = dark ? 'bg-[#C9A96E]/50' : 'bg-[#B8955A]/60';
  const gem = dark ? 'border-[#C9A96E]' : 'border-[#B8955A]';
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-3 ${className}`}>
      <span className={`h-px w-12 ${line}`} />
      <span className={`w-1.5 h-1.5 rotate-45 border ${gem}`} />
      <span className={`h-px w-12 ${line}`} />
    </div>
  );
}

// Small spaced capitals used for section labels.
export function Eyebrow({ children, dark = false, className = '' }) {
  return (
    <span className={`font-lux text-[11px] uppercase tracking-[0.32em] ${dark ? 'text-[#C9A96E]' : 'text-[#7A5C30]'} ${className}`}>
      {children}
    </span>
  );
}

// Text edited in the admin: "*word*" shows in the script font, a new line
// becomes a line break. Everything else is plain text (never HTML).
export function RichText({ text = '', highlightClass = 'text-[#7A5C30]' }) {
  const lines = String(text).split('\n');
  return lines.map((line, li) => (
    <React.Fragment key={li}>
      {li > 0 && <br />}
      {line.split(/(\*[^*\n]+\*)/g).map((part, pi) =>
        /^\*[^*\n]+\*$/.test(part) ? (
          <em key={pi} className={`font-script not-italic font-normal text-[1.2em] leading-none ${highlightClass}`}>
            {part.slice(1, -1)}
          </em>
        ) : (
          <React.Fragment key={pi}>{part}</React.Fragment>
        )
      )}
    </React.Fragment>
  ));
}

// Link that works for both site paths ("/services") and full URLs.
export function SmartLink({ href = '', className, children, ...rest }) {
  const external = /^(https?:)?\/\//i.test(href) || /^(mailto|tel):/i.test(href);
  if (!href || external || href.startsWith('#')) {
    return (
      <a href={href || '#'} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return <Link to={href} className={className} {...rest}>{children}</Link>;
}

// Longer admin-edited text: an empty line starts a new paragraph.
export function Paragraphs({ text = '', className = '' }) {
  return String(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, i) => <p key={i} className={className}>{p}</p>);
}
