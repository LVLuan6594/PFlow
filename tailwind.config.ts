import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { pflow: { blue: "#1F5CA9", cyan: "#00AFEF" } }, fontFamily: { sans: ["Arial", "sans-serif"] } } },
  plugins: []
};
export default config;
