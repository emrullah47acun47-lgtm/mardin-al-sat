/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cyber: {
          black: '#0a0a0c',
          purple: '#bc13fe',
          blue: '#00f3ff',
          dark: '#1a1a2e'
        }
      }
    },
  },
  plugins: [],
}