import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          50: '#f2fbf5',
          100: '#e0f7e8',
          200: '#c2eed2',
          300: '#92dfaf',
          400: '#5ac785',
          500: '#34ac63',
          600: '#258c4e',
          700: '#206f40',
          800: '#1e5836',
          900: '#1a492e',
          950: '#092817',
        },
        ink: {
          950: '#07090c',
          900: '#0c0f14',
          850: '#11151c',
          800: '#171c25',
          700: '#232a37',
          600: '#333c4d',
          500: '#4b5568',
          400: '#6d788d',
          300: '#98a2b5',
          200: '#c3cad8',
          100: '#e2e6ee',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
export default config;
