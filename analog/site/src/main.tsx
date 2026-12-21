import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import App, { reloadOnceOnStaleChunk } from "./App";
import { stripBase } from "./lib/basePath";

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadOnceOnStaleChunk()) {
      event.preventDefault();
    }
  });
}

const root = document.getElementById("root")!;

if (root.hasChildNodes() && stripBase(window.location.pathname) === "/") {
  // Prerendered "/" HTML from scripts/prerender-home.mjs.
  hydrateRoot(
    root,
    <StrictMode>
      <App />
    </StrictMode>,
  );
} else {
  // SPA deep links (/tasks, /models/*, etc.) served via index.html or 404.html fallback.
  root.replaceChildren();
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
