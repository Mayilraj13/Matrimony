/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        mocha: '#6F4E37',
        platinum: '#E5E4E2',
        lavender: '#E6E0F0',
        cocoa: '#2E211A',
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          600: '#c2410c',
          700: '#9a3412',
          800: '#7c2d12',
          900: '#431407'
        }
      },
      fontFamily: {
        display: ['Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
