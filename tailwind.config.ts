import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "Arial", "sans-serif"],
      },
      colors: {
        ink: "#16233f",
        muted: "#78849c",
        brand: "#5867e8",
      },
      boxShadow: {
        card: "0 18px 55px rgba(34, 54, 100, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
