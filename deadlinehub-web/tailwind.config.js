/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-interface)'],
        mono: ['var(--font-data)'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        rail: 'var(--bg-rail)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        subtle: 'var(--bg-subtle)',
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        line: {
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
          text: 'var(--accent-text)',
          fg: 'var(--accent-fg)',
        },
        palette: {
          vermilion: 'var(--palette-vermilion)',
          cobalt: 'var(--palette-cobalt)',
          ochre: 'var(--palette-ochre)',
          sage: 'var(--palette-sage)',
        },
        status: {
          success: 'var(--status-success)',
          'success-bg': 'var(--status-success-bg)',
          warning: 'var(--status-warning)',
          'warning-bg': 'var(--status-warning-bg)',
          danger: 'var(--status-danger)',
          'danger-bg': 'var(--status-danger-bg)',
        },
        cat: {
          academic: 'var(--cat-academic)',
          'academic-bg': 'var(--cat-academic-bg)',
          club: 'var(--cat-club)',
          'club-bg': 'var(--cat-club-bg)',
          personal: 'var(--cat-personal)',
          'personal-bg': 'var(--cat-personal-bg)',
        },
      },
      boxShadow: {
        popover: 'var(--shadow-popover)',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
        pill: 'var(--radius-pill)',
      },
    },
  },
  plugins: [],
};
