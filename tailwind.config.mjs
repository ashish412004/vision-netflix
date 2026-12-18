export default {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: "#11111a",
        panel: "#1b1a29",
        line: "#37344b",
        soft: "#bcb8cd",
        lilac: "#c4b5fd",
        ink: "#211345",
        foreground: "#f6f4ff",
        destructive: "#b12642",
      },
      fontFamily: { sans: ["Segoe UI", "system-ui", "sans-serif"] },
      opacity: { 55: "0.55" },
    },
  },
};
