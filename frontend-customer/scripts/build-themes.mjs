// Generates src/themes/theme-3.css — colour overrides for the site's theme.
//
// The site uses the theme 3 (luxury) design. Home, Services and the category
// page have their own layouts in src/theme3/; the other pages (About, Contact,
// Cart, the category form fields, …) are written with the original orange
// palette and are recoloured by this stylesheet, which re-maps those colours
// while <html data-theme="3"> (set in index.html).
//
// Re-run after adding new colour classes:   npm run theme:build
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Per-theme palettes. In `map`, 'ACCENT' marks theme 1's orange accent, which
// becomes `accentBg` as a surface and `--tN-accent-ink` as text (`inkLight`
// on light surfaces, `inkDark` on dark ones). Colours not listed are kept
// (neutral greys, WhatsApp green, status blues/greens).
const THEMES = {
  3: {
    name: 'Luxury — onyx, ivory, champagne gold',
    accentBg: '#C9A96E', onAccent: '#0F0E0C',
    inkLight: '#7A5C30', inkDark: '#C9A96E',
    pageBg: '#F6F2EA', pageText: '#0F0E0C',
    scrollThumb: '#CFC5B3',
    labelHighlight: false,
    // Typography for the pages theme 3 shares with theme 1. :where() keeps
    // specificity low so theme 3's own layouts (explicit font classes) win.
    extraCss: `
html[data-theme="3"] body { font-family: 'Lato', system-ui, sans-serif; }
:where(html[data-theme="3"]) :is(h1, h2, h3, h4) { font-family: 'Arno Pro', Georgia, serif; letter-spacing: -0.01em; }
:where(html[data-theme="3"]) .font-display { font-family: 'Arno Pro', Georgia, serif; }
:where(html[data-theme="3"]) .font-mono { font-family: 'Lato', system-ui, sans-serif; }
`,
    map: {
      '#E76F35': 'ACCENT', '#E87532': 'ACCENT', '#D35B22': 'ACCENT', '#B4471B': '#7A5C30',
      '#171717': '#0F0E0C', '#202020': '#0F0E0C',
      '#F7F6F2': '#F6F2EA', '#F7F6F3': '#F6F2EA',
      '#E5E3DD': '#E2DACB', '#ECEAE4': '#EDE7DC', '#D5D3CC': '#CFC5B3',
      '#FFF8F5': '#F8F1E4', '#FFF4EE': '#F5ECDA',
    },
  },
};

const DARK = new Set(['#171717', '#202020']);

const VARIANTS = {
  hover: { suffix: ':hover' },
  focus: { suffix: ':focus' },
  active: { suffix: ':active' },
  disabled: { suffix: ':disabled' },
  placeholder: { suffix: '::placeholder' },
  'group-hover': { prefix: '.group:hover ' },
};

const PROPS = {
  text: (v) => `color: ${v};`,
  bg: (v) => `background-color: ${v};`,
  border: (v) => `border-color: ${v};`,
  'border-t': (v) => `border-top-color: ${v};`,
  'border-b': (v) => `border-bottom-color: ${v};`,
  'border-l': (v) => `border-left-color: ${v};`,
  'border-r': (v) => `border-right-color: ${v};`,
  divide: (v) => `border-color: ${v};`,
  ring: (v) => `--tw-ring-color: ${v};`,
  from: (v) => `--tw-gradient-from: ${v} var(--tw-gradient-from-position);`,
  via: (v) => `--tw-gradient-via: ${v} var(--tw-gradient-via-position);`,
  to: (v) => `--tw-gradient-to: ${v} var(--tw-gradient-to-position);`,
};

// Collect every hardcoded colour class used by the site.
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(jsx?|tsx?|html)$/.test(f)) files.push(p);
  }
})(join(root, 'src'));
files.push(join(root, 'index.html'));

const re = /((?:[a-z-]+:)*)(text|bg|border-[tblr]|border|divide|ring|from|via|to)-\[(#[0-9A-Fa-f]{6})\](?:\/(\d+))?/g;
const classes = new Set();
for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(re)) classes.add(m[0]);

const esc = (s) => s.replace(/[[\]#/:.]/g, (c) => '\\' + c);
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

function buildTheme(id, t) {
  const scope = `:where(html[data-theme="${id}"])`;
  const ink = `--t${id}-accent-ink`;
  const label = `--t${id}-label-bg`;
  const rules = [];
  const skipped = [];

  for (const cls of [...classes].sort()) {
    const [, variantStr, prop, rawHex, opacity] = cls.match(new RegExp(re.source));
    const hex = rawHex.toUpperCase();
    const target = t.map[hex];
    if (!target) continue;
    const variants = variantStr.split(':').filter(Boolean);
    if (variants.some((v) => !VARIANTS[v])) { skipped.push(cls); continue; }

    let value;
    if (target === 'ACCENT') value = prop === 'text' && !opacity ? `var(${ink})` : t.accentBg;
    else value = target;
    if (opacity) value = rgba(value, Number(opacity) / 100);

    let decl = PROPS[prop](value);
    // A solid accent surface always carries the matching text colour.
    if (target === 'ACCENT' && prop === 'bg' && !opacity) decl += ` color: ${t.onAccent}; ${ink}: ${t.onAccent};`;
    // Accent hover text gets an accent underline (the ink may be dark on light surfaces).
    if (target === 'ACCENT' && prop === 'text' && variants.length) {
      decl += ` text-decoration: underline; text-decoration-color: ${t.accentBg}; text-decoration-thickness: ${id === '2' ? '3px' : '1px'}; text-underline-offset: 4px;`;
    }
    // Dark surfaces switch the accent ink for everything inside them.
    if (prop === 'bg' && DARK.has(hex) && !opacity && !variants.length) decl += ` ${ink}: ${t.inkDark}; ${label}: transparent;`;

    let prefix = '', suffix = '';
    for (const v of variants) { prefix += VARIANTS[v].prefix || ''; suffix += VARIANTS[v].suffix || ''; }
    let sel = `${prefix}.${esc(cls)}${suffix}`;
    if (prop === 'divide') sel += ' > :not([hidden]) ~ :not([hidden])';
    // :where() keeps specificity equal to Tailwind's own utilities, so the
    // original hover/focus states still win over these base overrides.
    rules.push(`${scope} ${sel} { ${decl} }`);
  }

  const labelCss = t.labelHighlight ? `
/* Small uppercase accent labels get an accent highlighter on light surfaces. */
html[data-theme="${id}"] { ${label}: ${t.accentBg}; }
${scope} footer, ${scope} .bg-black { ${label}: transparent; }
${scope} .bg-white, ${scope} .bg-\\[\\#F7F6F2\\] { ${label}: ${t.accentBg}; }
html[data-theme="${id}"] .text-\\[\\#E76F35\\].uppercase,
html[data-theme="${id}"] .text-\\[\\#E87532\\].uppercase {
  background-color: var(${label});
  width: fit-content;
  padding: 0.15em 0.5em;
  border-radius: 4px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
` : '';

  const css = `/* GENERATED by scripts/build-themes.mjs — do not edit by hand. */
/* Theme ${id}: ${t.name}. Active only with <html data-theme="${id}">. */

html[data-theme="${id}"] { ${ink}: ${t.inkLight}; }
html[data-theme="${id}"] body { background-color: ${t.pageBg}; color: ${t.pageText}; }
html[data-theme="${id}"] ::selection { background-color: ${t.accentBg}; color: ${t.onAccent}; }
html[data-theme="${id}"] ::-webkit-scrollbar-track { background: ${t.pageBg}; }
html[data-theme="${id}"] ::-webkit-scrollbar-thumb { background: ${t.scrollThumb}; }
html[data-theme="${id}"] ::-webkit-scrollbar-thumb:hover { background: ${t.accentBg}; }
${scope} footer, ${scope} .bg-black { ${ink}: ${t.inkDark}; }
${scope} .bg-white { ${ink}: ${t.inkLight}; }

${rules.join('\n')}
${labelCss}${t.extraCss || ''}`;

  writeFileSync(join(root, `src/themes/theme-${id}.css`), css);
  console.log(`theme-${id}.css: ${rules.length} rules`);
  if (skipped.length) console.log(`  skipped (unsupported variant): ${skipped.join(' ')}`);
}

mkdirSync(join(root, 'src/themes'), { recursive: true });
console.log(`scanned ${files.length} files`);
for (const [id, t] of Object.entries(THEMES)) buildTheme(id, t);
