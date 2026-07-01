/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,vue}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        ocher: "#8B4513",
        beige: "#F5E6D3",
        "dark-brown": "#3E2723",
        "forest-green": "#2E7D32",
        "sunset-orange": "#E65100",
        "lake-blue": "#0277BD",
        "lavender-purple": "#6A1B9A",
      },
      fontFamily: {
        "ma-shan": ['"Ma Shan Zheng"', "cursive"],
        "noto-sans": ['"Noto Sans SC"', "sans-serif"],
      },
    },
  },
  plugins: [],
};
