import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const vercel = JSON.parse(
  readFileSync(new URL("./vercel.json", import.meta.url), "utf8"),
) as { headers: { headers: { key: string; value: string }[] }[] };
const headers = Object.fromEntries(
  vercel.headers[0]?.headers.map(({ key, value }) => [key, value]) ?? [],
);

export default defineConfig({
  plugins: [react()],
  worker: { format: "es" },
  build: { assetsInlineLimit: 0 },
  preview: { headers },
});
