/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#F7F6F2',
          surface: '#FFFFFF',
          dark: '#171717',
          primary: '#171717',
          secondary: '#686868',
          accent: '#E76F35',
          accentHover: '#D35B22',
          border: '#E5E3DD',
          borderLight: '#ECEAE4',
          subtle: '#8C8C8C'
        },
        brand: {
          offwhite: '#F7F6F2',
          dark: '#171717',
          secondary: '#686868',
          accent: '#E76F35',
          accentHover: '#D35B22'
        }
      },
      fontFamily: {
        sans: ['Lato', 'system-ui', 'sans-serif'],
        display: ['"Arno Pro"', 'Georgia', 'serif'],
        serif: ['"Arno Pro"', 'Georgia', 'serif'],
        lux: ['Lato', 'system-ui', 'sans-serif'],
        script: ['"Baby Girly Script"', 'cursive'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace']
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' }
        },
        kenburns: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.12)' }
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        marquee: 'marquee 60s linear infinite',
        kenburns: 'kenburns 9s ease-out forwards',
        rise: 'rise 1.1s cubic-bezier(0.22, 1, 0.36, 1) both'
      },
      letterSpacing: {
        tighter: '-0.04em',
        tight: '-0.02em',
        widest: '0.18em',
        mega: '0.25em'
      }
    },
  },
  plugins: [],
}
