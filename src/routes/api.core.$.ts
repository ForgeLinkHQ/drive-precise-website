import { createFileRoute } from "@tanstack/react-router";
import { coreApiUrl, coreTarget } from "@/lib/account/core";

/**
 * Same-origin door to the Control Centre's customer API.
 *
 *   /api/core/public   → {CORE_API_URL}/api/customer/public
 *   /api/core/account  → {CORE_API_URL}/api/customer
 *
 * Forwards the method, query string, body and the customer's Bearer token,
 * and marks the call as coming from the website. Nothing else is reachable
 * through it, and no secret of this site's is added on the way.
 */
async function forward(request: Request, splat: string | undefined): Promise<Response> {
  const base = coreApiUrl();
  const target = coreTarget(splat ?? "");
  if (!target)
    return Response.json({ ok: false, code: "not_found", error: "Not found." }, { status: 404 });
  if (!base)
    return Response.json(
      {
        ok: false,
        code: "not_configured",
        error:
          "Accounts and online booking are not available right now. Call or WhatsApp us instead.",
      },
      { status: 503 },
    );

  const url = new URL(request.url);
  const headers = new Headers({ "x-client": "website", accept: "application/json" });
  const authorization = request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);
  if (request.method === "POST") headers.set("content-type", "application/json");

  try {
    const upstream = await fetch(`${base}${target}${url.search}`, {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.text() : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/json",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json(
      {
        ok: false,
        code: "unreachable",
        error: "We couldn't reach our booking system just now. Please try again in a minute.",
      },
      { status: 502 },
    );
  }
}

export const Route = createFileRoute("/api/core/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => forward(request, params._splat),
      POST: ({ request, params }) => forward(request, params._splat),
    },
  },
});
