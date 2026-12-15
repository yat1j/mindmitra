/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF8F2",
        forest: "#24483F",
        tealcalm: "#39766D",
        sage: "#DCE8DD",
        beige: "#EFE7DB",
        ink: "#24332F",
        inkmuted: "#586760",
      },
      fontFamily: {
        sans: ["'Atkinson Hyperlegible'", "'Inter'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
