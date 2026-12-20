/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          600: '#c2410c',
          700: '#9a3412',
          800: '#7c2d12',
          900: '#431407'
        }
      }
    }
  },
  plugins: []
};
