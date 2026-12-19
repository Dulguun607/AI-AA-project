import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg-rgb) / <alpha-value>)",
        surface: "rgb(var(--surface-rgb) / <alpha-value>)",
        border: "rgb(var(--border-rgb) / <alpha-value>)",
        text: "rgb(var(--text-rgb) / <alpha-value>)",
        "text-2": "rgb(var(--text-2-rgb) / <alpha-value>)",
        brand: "rgb(var(--brand-rgb) / <alpha-value>)",
        "risk-red": "rgb(var(--risk-red-rgb) / <alpha-value>)",
        "risk-red-bg": "rgb(var(--risk-red-bg-rgb) / <alpha-value>)",
        "risk-yellow": "rgb(var(--risk-yellow-rgb) / <alpha-value>)",
        "risk-yellow-bg": "rgb(var(--risk-yellow-bg-rgb) / <alpha-value>)",
        "risk-none": "rgb(var(--risk-none-rgb) / <alpha-value>)",
        good: "rgb(var(--good-rgb) / <alpha-value>)",
        navy: "rgb(var(--navy-rgb) / <alpha-value>)",
        "navy-2": "rgb(var(--navy-2-rgb) / <alpha-value>)",
        lime: "rgb(var(--lime-rgb) / <alpha-value>)",
        "brand-hover": "#00744D",
        "brand-active": "#006241",
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", '"Segoe UI"', "sans-serif"],
      },
      fontSize: {
        display: ["36px", { lineHeight: "44px", fontWeight: "700", letterSpacing: "-0.02em" }],
        h1: ["24px", { lineHeight: "32px", fontWeight: "600" }],
        h2: ["18px", { lineHeight: "26px", fontWeight: "600" }],
        body: ["15px", { lineHeight: "24px" }],
        small: ["13px", { lineHeight: "20px" }],
      },
      borderRadius: { card: "16px", btn: "10px", badge: "999px" },
      boxShadow: {
        card: "0 1px 2px rgba(11,31,94,.04), 0 6px 16px rgba(11,31,94,.05)",
      },
      maxWidth: { shell: "1120px", page: "1080px" },
    },
  },
  plugins: [],
};
export default config;
