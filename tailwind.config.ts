import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-telugu)", "sans-serif"],
        telugu: ["var(--font-telugu)", "var(--font-inter)", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "#4F46E5",
          hover: "#6366F1",
          dark: "#3730A3",
          soft: "#EEF2FF",
        },
        streak: {
          DEFAULT: "#F59E0B",
          dark: "#D97706",
          soft: "#FEF3C7",
        },
        correct: "#10B981",
        wrong: "#EF4444",
      },
      borderRadius: {
        card: "16px",
      },
    },
  },
  plugins: [],
};

export default config;
