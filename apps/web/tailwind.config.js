/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'iris-black': '#020407',
        'iris-deep': '#060d1a',
        'iris-navy': '#0a1628',
        'iris-blue': '#1a3a6e',
        'iris-electric': '#2563EB',
        'iris-sky': '#60a5fa',
        'iris-glow': '#93c5fd',
        'iris-white': '#f8faff',
        'iris-danger': '#ef4444',
        'iris-warn': '#f59e0b',
        'iris-ok': '#10b981',
      },
      fontFamily: {
        display: ['"Clash Display"', 'Fraunces', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
