import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Shared dark-fintech palette. `white` is remapped to the soft-white text token
        // so glass surfaces and text use one consistent grey family.
        ink: { 0: '#050816', 1: '#0B1026', 2: '#111936' },
        surface: '#0B1026',
        electric: '#2563EB',
        cyan: { DEFAULT: '#22D3EE' },
        violet: { DEFAULT: '#8B5CF6' },
        success: '#34D399',
        warning: '#FBBF24',
        text: '#E5E7EB',
        muted: '#94A3B8',
        white: '#E5E7EB',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: { content: '1280px' },
      boxShadow: {
        soft: 'inset 0 1px 0 rgba(229,231,235,0.06), 0 24px 70px -36px rgba(37,99,235,0.42)',
        glow: '0 10px 34px -14px rgba(37,99,235,0.8)',
        'glow-cyan': '0 14px 44px -14px rgba(34,211,238,0.5)',
        'glow-violet': '0 26px 70px -30px rgba(139,92,246,0.5)',
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '200% 0' }, '100%': { backgroundPosition: '-200% 0' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        shimmer: 'shimmer 2.4s linear infinite',
        marquee: 'marquee 38s linear infinite',
        'spin-slow': 'spin-slow 14s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
