/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F5F9FF',
          100: '#E1EFFF',
          200: '#BDE0FF',
          300: '#84C5FF',
          400: '#3BA3FF',
          500: '#007AFF', // Apple System Blue (Light Mode base)
          600: '#0062D6',
          700: '#004BAA',
          800: '#003A85',
          900: '#0A84FF', // Apple System Blue (Dark Mode equivalent used selectively)
          950: '#001940',
        },
        surface: {
          50: '#F2F2F7',   // iOS System Gray 6 (Light)
          100: '#E5E5EA',  // iOS System Gray 5 (Light)
          200: '#D1D1D6',  // iOS System Gray 4 (Light)
          300: '#C7C7CC',  // iOS System Gray 3 (Light)
          400: '#AEAEB2',  // iOS System Gray 2 (Light)
          500: '#8E8E93',  // iOS System Gray
          600: '#636366',  // iOS System Gray 2 (Dark)
          700: '#48484A',  // iOS System Gray 3 (Dark)
          800: '#3A3A3C',  // iOS System Gray 4 (Dark)
          850: '#2C2C2E',  // iOS System Gray 5 (Dark)
          900: '#1C1C1E',  // iOS System Gray 6 (Dark)
          950: '#000000',  // Pure Black
        }
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Helvetica Neue"', 'sans-serif'],
        mono: ['"SF Mono"', 'Menlo', 'Monaco', 'Consolas', '"Liberation Mono"', '"Courier New"', 'monospace'],
      },
      animation: {
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(99, 102, 241, 0.3)' },
          '100%': { boxShadow: '0 0 20px rgba(99, 102, 241, 0.6)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
