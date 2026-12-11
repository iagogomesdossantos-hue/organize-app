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
    },
  },
  plugins: [],
}
