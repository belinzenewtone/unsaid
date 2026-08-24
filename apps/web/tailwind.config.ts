import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/design-tokens/src/**/*.{ts,tsx}',
  ],
  darkMode: ['class'],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        background: 'var(--background)',
        surface: 'var(--surface)',
        'surface-muted': 'var(--surface-muted)',
        'surface-sunken': 'var(--surface-sunken)',
        border: 'var(--border)',
        'border-strong': 'var(--border-strong)',
        text: 'var(--text)',
        'text-muted': 'var(--text-muted)',
        'text-subtle': 'var(--text-subtle)',
        'text-inverse': 'var(--text-inverse)',
        brand: 'var(--brand)',
        'brand-soft': 'var(--brand-soft)',
        'brand-ink': 'var(--brand-ink)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        danger: 'var(--danger)',
        info: 'var(--info)',
        sad: 'var(--sad)',
        lonely: 'var(--lonely)',
        anxious: 'var(--anxious)',
        angry: 'var(--angry)',
        overwhelmed: 'var(--overwhelmed)',
        heartbroken: 'var(--heartbroken)',
        confused: 'var(--confused)',
        hopeful: 'var(--hopeful)',
        happy: 'var(--happy)',
        grateful: 'var(--grateful)',
        proud: 'var(--proud)',
        calm: 'var(--calm)',
        excited: 'var(--excited)',
        numb: 'var(--numb)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xs: '6px',
        sm: '10px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
        '3xl': '32px',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(31, 27, 22, 0.04)',
        sm: '0 2px 6px rgba(31, 27, 22, 0.05), 0 1px 2px rgba(31, 27, 22, 0.04)',
        md: '0 6px 16px rgba(31, 27, 22, 0.06), 0 2px 4px rgba(31, 27, 22, 0.04)',
        lg: '0 16px 40px rgba(31, 27, 22, 0.08), 0 4px 12px rgba(31, 27, 22, 0.04)',
        glow: '0 0 0 1px rgba(255, 255, 255, 0.6) inset, 0 12px 32px rgba(31, 27, 22, 0.06)',
      },
      keyframes: {
        'breathe': {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.85' },
          '50%': { transform: 'scale(1.08)', opacity: '1' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        breathe: 'breathe 3.2s ease-in-out infinite',
        'fade-in': 'fade-in 220ms cubic-bezier(0.2, 0, 0, 1)',
        'slide-up': 'slide-up 360ms cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
