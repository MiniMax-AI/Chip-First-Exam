import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { taskReferenceChecks } from "./scripts/task-reference-checks.mjs";

const rawBase =
  (
    globalThis as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process?.env?.VITE_BASE_PATH?.trim() || "/";
const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

export default defineConfig({
  base,
  define: { __TASK_REFERENCE_CHECKS__: JSON.stringify(taskReferenceChecks()) },
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // Stable font filenames so index.html can preload them.
        assetFileNames: (info) =>
          info.names?.[0]?.endsWith(".woff2")
            ? "assets/[name][extname]"
            : "assets/[name]-[hash][extname]",
      },
    },
  },
});
