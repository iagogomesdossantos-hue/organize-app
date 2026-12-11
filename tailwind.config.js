/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Identidade visual Lumes
        lumes: {
          navy: '#141E29',
          teal: '#00A3AD',
          tealDark: '#008C96',
          green: '#46B594',
          greenDark: '#3AA080',
          mist: '#F2F2F2',
        },
        // Superfícies no estilo AppFlowy
        surface: {
          sidebar: '#F7F8FA',
          hover: '#EEF1F4',
          line: '#E5E8EC',
          muted: '#8A94A1',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        pop: '0 8px 24px -6px rgba(20,30,41,0.18), 0 2px 6px rgba(20,30,41,0.06)',
      },
    },
  },
  plugins: [],
}
