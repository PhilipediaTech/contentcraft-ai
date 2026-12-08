/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      colors: {
        ink: "#1e1633",
        soft: "#5f5873",
        paper: "#faf9fc",
        line: "#e5e1ee",
        brand: { 50: "#f3effd", 100: "#e6defb", 600: "#6b3fd4", 700: "#5a2fc0", 800: "#452394" },
        danger: "#b3261e",
      },
    },
  },
};
