/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070E1E',
          900: '#0B162C',
          800: '#122240',
          700: '#1A3056',
          600: '#244272',
        },
        brand: {
          green: '#10B981',
          'green-dark': '#059669',
          orange: '#F97316',
          'orange-dark': '#EA580C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11,22,44,0.06), 0 4px 16px rgba(11,22,44,0.04)',
        'card-hover': '0 8px 28px rgba(11,22,44,0.09)',
      },
    },
  },
  plugins: [],
};
