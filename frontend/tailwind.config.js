/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Obsidian Black / Carbon Neutral scale
        navy: {
          950: '#080808', // Obsidian Black
          900: '#0d0d0d',
          850: '#121212',
          800: '#181818',
          750: '#202020',
          700: '#2a2a2a',
          600: '#3d3c3c',
        },
        obsidian: '#080808',
        chrome: {
          DEFAULT: '#CDCBCA', // Chrome Silver
          bright: '#EBEAE9',
          dim: '#8F8D8C',
          muted: '#5E5C5B',
        },
        crimson: {
          DEFAULT: '#D41514', // Laser Crimson Red
          hover: '#E62221',
          dark: '#8C0E0D',
        },
        brand: {
          DEFAULT: '#D41514',
          hover: '#E62221',
          muted: '#8C0E0D',
        },
        // Harmonize secondary Tailwind color utilities to Obsidian / Chrome Silver / Laser Crimson
        blue: {
          100: '#EBEAE9',
          200: '#CDCBCA',
          300: '#EBEAE9',
          400: '#E03534',
          500: '#D41514',
          600: '#B81211',
          950: '#1a0909',
        },
        sky: {
          300: '#CDCBCA',
          400: '#B5B3B2',
          500: '#8F8D8C',
        },
        cyan: {
          100: '#EBEAE9',
          200: '#D9D7D6',
          300: '#CDCBCA',
          400: '#B5B3B2',
          500: '#8F8D8C',
          600: '#5E5C5B',
        },
        emerald: {
          200: '#EBEAE9',
          300: '#CDCBCA',
          400: '#CDCBCA',
          500: '#9A9897',
        },
        amber: {
          100: '#f5dede',
          200: '#f0baba',
          300: '#eb6c6b',
          400: '#D41514',
          500: '#D41514',
        },
        rose: {
          100: '#ffd4d3',
          200: '#ff9e9d',
          300: '#ff6f6e',
          400: '#D41514',
          500: '#D41514',
        },
        slate: {
          50: '#F5F4F3',
          100: '#EBEAE9',
          200: '#D8D6D5',
          300: '#CDCBCA',
          400: '#8F8D8C',
          500: '#6C6A69',
          600: '#4A4847',
          700: '#2E2D2D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Cascadia Code', 'Consolas', 'monospace'],
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};
