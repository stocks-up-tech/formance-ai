/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'kulu-blue': '#58AFEB',
        'kulu-medium-blue': '#133E94',
        'kulu-dark-blue': '#0A2360',
        'kulu-light-blue': '#D3EFFE',
      },
      fontFamily: {
        'inter': ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
