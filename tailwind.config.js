/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    /* Strict 8-point grid spacing helpers alongside default Tailwind scale */
    extend: {
      colors: {
        clinical: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#0F766E',
          800: '#115E59',
          900: '#134E4A',
          950: '#042F2E',
        },
        obsidian: {
          950: '#080A0C',
          900: '#0C1014',
          850: '#10151A',
          800: '#151B22',
          750: '#1A222B',
          700: '#212A35',
        },
        /* Theme-aware tokens driven by CSS variables (instant dark/light switching) */
        canvas: 'var(--bg-canvas)',
        ink: {
          DEFAULT: 'var(--ink-primary)',
          secondary: 'var(--ink-secondary)',
          muted: 'var(--ink-muted)',
          subtle: 'var(--ink-subtle)',
        },
        line: {
          DEFAULT: 'var(--border-hairline)',
          strong: 'var(--border-strong)',
        },
        glass: {
          1: 'var(--glass-layer-1)',
          2: 'var(--glass-layer-2)',
          3: 'var(--glass-layer-3)',
        },
        surface: {
          canvas: 'var(--bg-canvas)',
          card: 'var(--bg-elevated)',
          muted: 'var(--bg-sunken)',
          border: 'var(--border-hairline)',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'system-ui', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', '"Inter"', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        grid: '8px',
        card: '16px',
        panel: '24px',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        elevated: 'var(--shadow-elevated)',
        paper: '0 24px 64px -16px rgba(0, 0, 0, 0.55), 0 4px 16px -4px rgba(0, 0, 0, 0.35)',
        modal: 'var(--shadow-modal)',
        specular: 'inset 0 1px 0 0 var(--glass-specular)',
      },
    },
  },
  plugins: [],
};
