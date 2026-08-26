/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: {
          50: '#fff4f1',
          100: '#ffe3dc',
          400: '#fb806b',
          500: '#ee624f',
          600: '#d94b3c',
          700: '#b83b32',
        },
        aqua: {
          50: '#effcfb',
          100: '#d3f5f2',
          400: '#44c9c0',
          500: '#1baea8',
          600: '#138d8a',
          700: '#126f70',
        },
        // Primary — deep forest green
        forest: {
          50: '#f0f7f1',
          100: '#dbedde',
          200: '#b9dcbf',
          300: '#8cc396',
          400: '#5ea66d',
          500: '#3d8a4f',
          600: '#2c6e3c',
          700: '#245832',
          800: '#1f4629',
          900: '#1a3a23',
          950: '#0d2113',
        },
        // Secondary — earthy sage
        sage: {
          50: '#f5f7f3',
          100: '#e9efe4',
          200: '#d4e0c9',
          300: '#b3c5a2',
          400: '#8fa678',
          500: '#728d5a',
          600: '#587145',
          700: '#475a38',
          800: '#3a4a30',
          900: '#313f29',
          950: '#1a2316',
        },
        // Accent — warm amber (recycled/sun)
        amber: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
        // Neutrals — warm stone
        stone: {
          50: '#fafaf9',
          100: '#f5f5f4',
          200: '#e7e5e4',
          300: '#d6d3d1',
          400: '#a8a29e',
          500: '#78716c',
          600: '#57534e',
          700: '#44403c',
          800: '#292524',
          900: '#1c1917',
          950: '#0c0a09',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.6s ease-out',
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
      },
    },
  },
  plugins: [],
};
