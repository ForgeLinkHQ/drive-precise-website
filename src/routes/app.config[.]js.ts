import { createFileRoute } from "@tanstack/react-router";
import { coreAuthConfig } from "@/lib/account/core";

/**
 * The settings the customer screens at /app read when they load: the Control
 * Centre's sign-in project, and this site's same-origin door to its API. The
 * build itself carries none, so one copy of it works on every deployment.
 * Public values only — the same ones the account pages already ship.
 */
export function customerAppConfig(origin: string): string {
  const auth = coreAuthConfig();
  const config = {
    supabaseUrl: auth?.url ?? "",
    supabasePublishableKey: auth?.key ?? "",
    coreApiUrl: `${origin}/api/core/app`,
  };
  return `window.__DP_CONFIG__=${JSON.stringify(config).replace(/</g, "\\u003c")};`;
}

export const Route = createFileRoute("/app/config.js")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(customerAppConfig(new URL(request.url).origin), {
          headers: {
            "content-type": "application/javascript; charset=utf-8",
            "cache-control": "public, max-age=300",
          },
        }),
    },
  },
});
