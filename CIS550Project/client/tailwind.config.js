/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F1B2D',
        surface: '#F6F8FC',
        border: '#E3E8F0',
        primary: {
          50: '#EEF3FB',
          100: '#D9E4F5',
          300: '#7A9AD1',
          500: '#1C4A8C',
          600: '#123C7A',
          700: '#0D2F63',
          800: '#0A2350',
          900: '#081A3B',
        },
        accent: {
          DEFAULT: '#2563EB',
          soft: '#EFF4FF',
        },
        signal: {
          safe: '#188A5E',
          safeSoft: '#E4F5EE',
          watch: '#B9790A',
          watchSoft: '#FBF0DE',
          high: '#C23B3B',
          highSoft: '#FBEAEA',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Manrope"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 27, 45, 0.04), 0 8px 24px -12px rgba(15, 27, 45, 0.12)',
        cardHover: '0 4px 10px rgba(15, 27, 45, 0.06), 0 16px 32px -12px rgba(15, 27, 45, 0.16)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
}
