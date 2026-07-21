/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8ff",
          100: "#d9eeff",
          200: "#bce2ff",
          300: "#8ed0ff",
          400: "#59b4ff",
          500: "#3393ff",
          600: "#1b73f5",
          700: "#145ce1",
          800: "#174ab6",
          900: "#19418f",
          950: "#142957",
        },
        surface: {
          light: "#f5f7fb",
          dark: "#0b1220",
        },
      },
      fontFamily: {
        sans: ["\"DM Sans\"", "system-ui", "sans-serif"],
        display: ["\"Outfit\"", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 40px -12px rgba(15, 23, 42, 0.18)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out",
        "pulse-soft": "pulseSoft 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
