import { createFileRoute } from "@tanstack/react-router";

/**
 * A one-tap link from a text or email. On a phone with the app the link opens
 * the app instead (see app-links.ts); everywhere else it lands here and goes to
 * the same screen in the customer screens this site serves at /app.
 */
export const Route = createFileRoute("/l/$token")({
  server: {
    handlers: {
      GET: ({ params }) => {
        const token = /^[A-Za-z0-9_.-]{20,600}$/.test(params.token) ? params.token : "invalid";
        return new Response(null, {
          status: 302,
          headers: { location: `/app/l/${token}`, "cache-control": "no-store" },
        });
      },
    },
  },
});
