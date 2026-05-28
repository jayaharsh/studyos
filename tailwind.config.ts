import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0c0c0e',
        surface: '#111114',
        elev: '#18181c',
        elev2: '#1e1e23',
        border: 'rgba(255,255,255,0.07)',
        borderStrong: 'rgba(255,255,255,0.10)',
        ink: '#e6e4dc',
        ink2: 'rgba(230,228,220,0.65)',
        ink3: 'rgba(230,228,220,0.45)',
        ink4: 'rgba(230,228,220,0.25)',
        brand: '#7F77DD',
        brandSoft: 'rgba(127,119,221,0.14)',
        ok: '#1D9E75',
        warn: '#C9922A',
        danger: '#C0392B',
      },
      letterSpacing: {
        tightest: '-0.045em',
        tighter2: '-0.015em',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
