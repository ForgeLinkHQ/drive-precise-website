import { createFileRoute } from "@tanstack/react-router";
// The customer screens' single page, copied in by scripts/customer-app-sync.mjs.
import page from "../../public/app/index.html?raw";

/**
 * /app/* — the Drive Precise app's own screens, built for the web. Its files
 * (/app/_expo/…, /app/assets/…) are served as they are; every other path under
 * /app is one of its screens, so it gets the page and the app's router takes it
 * from there.
 */
export const Route = createFileRoute("/app/$")({
  server: {
    handlers: {
      GET: () =>
        new Response(page, {
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        }),
    },
  },
});
