/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      colors: {
        purple: {
          light: "oklch(0.74 0.1394 299.78)",
          vibrant: "oklch(0.5 0.1829 292.42)",
          rich: "oklch(0.57 0.1812 294.13)",
          deep: "oklch(0.44 0.1466 291.37)",
        },
      },
      animation: {
        "spin-progress": "spin-progress 1.5s linear infinite",
      },
      keyframes: {
        "spin-progress": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
    },
  },
  plugins: [],
};
