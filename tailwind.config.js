/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      // Page tokens. Values live in globals.css and drift with scroll.
      canvas: 'var(--bg)',
      ink: 'var(--ink)',
      'ink-soft': 'var(--ink-soft)',
      line: 'var(--line)',
      accent: 'var(--accent)',
      'accent-ink': 'var(--accent-ink)',
      // Fixed brand values for places that never drift.
      violet: '#9004ef',
      night: '#0e0c13',
      paper: '#efedf3',
      // Pure values for surfaces that sit on fixed dark plates (Work).
      white: '#ffffff',
      black: '#000000',
    },
    fontFamily: {
      display: ['var(--font-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      sans: ['var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
    },
    screens: {
      '500': '500px',
      '750': '750px',
      '800': '800px',
      '1000': '1000px',
      '1250': '1250px',
    },
    extend: {
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
      maxWidth: {
        measure: '62ch',
      },
    },
  },
  plugins: [],
}
