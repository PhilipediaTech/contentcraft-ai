const colour = (name) => `rgb(var(--${name}) / <alpha-value>)`;

// Every colour is a variable set in globals.css, so dark mode changes them all at once.
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      colors: {
        ...Object.fromEntries(["ink", "soft", "paper", "card", "line", "field", "danger", "warn", "good", "action"].map((name) => [name, colour(name)])),
        brand: { 50: colour("brand-50"), 100: colour("brand-100"), 600: colour("brand-600"), 700: colour("brand-700"), 800: colour("brand-800") },
      },
    },
  },
};
