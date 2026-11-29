import type { Config } from "tailwindcss"

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "var(--color-ink)",
        paper: "var(--color-paper)",
        surface: "var(--color-surface)",
        primary: "var(--color-primary)",
        secondary: "var(--color-secondary)",
        accent: "var(--color-accent)",
        highlight: "var(--color-highlight)",
        soft: "var(--color-soft)",
        muted: "var(--color-muted)",
        late: "#b10048",
      },
      borderWidth: {
        2: "2px",
        3: "var(--border-width)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
      boxShadow: {
        brutal: "var(--shadow-offset) var(--shadow-offset) 0 var(--color-ink)",
        "brutal-sm": "4px 4px 0 var(--color-ink)",
        "brutal-xs": "3px 3px 0 var(--color-ink)",
        "brutal-btn": "5px 5px 0 var(--color-ink)",
        "brutal-btn-sm": "4px 4px 0 var(--color-ink)",
      },
      borderRadius: {
        none: "var(--radius)",
      },
      maxWidth: {
        content: "1320px",
      },
      screens: {
        wide: "1081px",
        plan: { max: "1080px" },
        shell: { max: "900px" },
        compact: { max: "640px" },
      },
    },
  },
  plugins: [],
}

export default config
