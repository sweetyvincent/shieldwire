/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'brand-navy': '#1E2A5E',
        'brand-teal': '#0EA5A5',
        'brand-red': '#DC2626',
        'brand-amber': '#F59E0B',
        'brand-darkbg': '#0B1120',
        'brand-lightbg': '#F8FAFC',
      },
      fontFamily: {
        mono: ['"Fira Code"', 'monospace'],
        sans: ['"Fira Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
