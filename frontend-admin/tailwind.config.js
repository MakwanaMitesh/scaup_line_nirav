/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        salespro: {
          orange: '#FF5C00',
          blue: '#2F65F6',
          green: '#10B981',
          bg: '#FAFBFC',
          border: '#EAECF0',
          card: '#FFFFFF',
          textMain: '#101828',
          textSub: '#475467',
          textMuted: '#667085',
          sidebarActive: '#FFF4EE',
          sidebarActiveText: '#FF5C00'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif']
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16, 24, 40, 0.05), 0 1px 2px 0 rgba(16, 24, 40, 0.03)',
        sm: '0 1px 2px 0 rgba(16, 24, 40, 0.05)'
      }
    },
  },
  plugins: [],
}
