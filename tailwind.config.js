/** @type {import('tailwindcss').Config} */
const softBlueScale = {
  50: '#F0F7FD',
  100: '#E1EFFB',
  200: '#C7E1F8',
  300: '#A7D0F5',
  400: '#88BDF2',
  500: '#88BDF2',
  600: '#6BAAEB',
  700: '#4B91E0',
  800: '#2D72C4',
  900: '#1E4E8C',
  950: '#133159',
};

const neutralScale = {
  50: '#FFFFFF',
  100: '#F8FAFC',
  200: '#F1F5F9',
  300: '#E2E8F0',
  400: '#CBD5E1',
  500: '#94A3B8',
  600: '#64748B',
  700: '#475569',
  800: '#1E293B',
  900: '#0F172A',
  950: '#020617',
};

const blueAliases = Object.fromEntries(
  [
    'indigo', 'violet', 'blue', 'sky', 'purple', 'pink', 'rose', 'cyan',
    'teal', 'aqua', 'forest', 'emerald', 'green', 'sage',
  ].map((name) => [name, softBlueScale])
);

const neutralAliases = Object.fromEntries(
  ['stone', 'gray', 'slate', 'zinc', 'neutral'].map((name) => [name, neutralScale])
);

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        white: '#FFFFFF',
        black: '#0F172A',
        surface: '#FFFFFF',
        surfaceRaised: '#F8FAFC',
        primary: '#88BDF2',
        primaryPink: '#88BDF2',
        hotPink: '#6BAAEB',
        glowPink: '#A7D0F5',
        deepPink: '#1E4E8C',
        textPrimary: '#0F172A',
        textSecondary: '#64748B',
        borderSoft: 'rgba(136, 189, 242, 0.4)',
        borderPink: 'rgba(136, 189, 242, 0.65)',
        seashell: '#F0F7FD',
        garnet: '#88BDF2',
        powder: '#E1EFFB',
        dustyRose: '#A7D0F5',
        vibrantTeal: '#88BDF2',
        ocean: '#2D72C4',
        ...blueAliases,
        ...neutralAliases,
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.6s ease-out',
        float: 'float 6s ease-in-out infinite',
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
