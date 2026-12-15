/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#070D1D",
          900: "#0B132B",
          800: "#1C2541",
          700: "#2B3658",
        },
        gold: {
          300: "#E8D08B",
          400: "#D4AF37",
          500: "#C59B27",
          600: "#A67C1E",
        },
        ivory: {
          50: "#FDFCFA",
          100: "#FAF8F5",
          200: "#F2EDE4",
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ['"Poppins"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
