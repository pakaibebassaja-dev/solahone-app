import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        alabaster: "#F8F7F4",
        charcoal: "#18181B",
        amber: {
          brand: "#B45309",
          hover: "#92400E",
          soft: "#FEF3C7",
        },
        emerald: {
          brand: "#059669",
          soft: "#D1FAE5",
        },
        terracotta: {
          brand: "#DC2626",
          soft: "#FEE2E2",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "Segoe UI", "Inter", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "Georgia", "Cambria", "Times New Roman", "serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(24, 24, 27, 0.06), 0 1px 2px -1px rgba(24, 24, 27, 0.04)",
        elevated: "0 10px 25px -5px rgba(24, 24, 27, 0.08), 0 8px 10px -6px rgba(24, 24, 27, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
