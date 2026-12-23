/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        maroon: '#6B1D2A',
        cream: '#FAF6F0',
        ivory: '#FFFFFF',
        antiqueGold: '#C5A059',
        mocha: '#6B1D2A',
        platinum: '#FAF6F0',
        lavender: '#C5A059',
        cocoa: '#4B111A',
        orange: {
          50: '#FAF6F0',
          100: '#FAF6F0',
          200: '#C5A059',
          300: '#C5A059',
          400: '#C5A059',
          500: '#C5A059',
          600: '#6B1D2A',
          700: '#6B1D2A',
          800: '#6B1D2A',
          900: '#4B111A'
        },
        gray: {
          50: '#FFFFFF',
          100: '#FAF6F0',
          200: '#FAF6F0',
          300: '#C5A059',
          400: '#6B1D2A',
          500: '#6B1D2A',
          600: '#6B1D2A',
          700: '#6B1D2A',
          800: '#6B1D2A',
          900: '#4B111A',
          950: '#4B111A'
        },
        brand: {
          50: '#FAF6F0',
          100: '#FAF6F0',
          200: '#C5A059',
          300: '#C5A059',
          400: '#6B1D2A',
          500: '#6B1D2A',
          600: '#6B1D2A',
          700: '#6B1D2A',
          800: '#6B1D2A',
          900: '#4B111A'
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
