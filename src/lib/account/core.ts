/**
 * Where the Control Centre lives, as this site sees it.
 *
 * The browser never calls the Control Centre directly. It calls
 * `/api/core/...` on this site, and the server route forwards to
 * `CORE_API_URL` — so there is no cross-origin policy to keep in step, and the
 * Control Centre's address is server configuration, not a public constant.
 *
 * Sign-in is the Control Centre's Supabase Auth (VITE_CORE_SUPABASE_URL and its
 * publishable key), which is a different project from this site's own
 * database. With either half missing, accounts are off and the site says so.
 */

function env(key: string): string | undefined {
  const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
  const fromVite = viteEnv?.[key]?.trim();
  if (fromVite) return fromVite;
  if (typeof process !== "undefined" && process.env) return process.env[key]?.trim() || undefined;
  return undefined;
}

export function coreAuthConfig(): { url: string; key: string } | null {
  const url = env("VITE_CORE_SUPABASE_URL");
  const key = env("VITE_CORE_SUPABASE_PUBLISHABLE_KEY");
  if (!url || !key || !/^https:\/\//.test(url)) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export function accountsEnabled(): boolean {
  return coreAuthConfig() !== null && env("VITE_ACCOUNTS_ENABLED") !== "false";
}

/** Server only: the Control Centre's base URL. */
export function coreApiUrl(): string | null {
  const url = typeof process !== "undefined" ? process.env.CORE_API_URL?.trim() : undefined;
  if (!url || !/^https?:\/\//.test(url)) return null;
  return url.replace(/\/$/, "");
}

/**
 * `/api/core/<rest>` on this site → the Control Centre path it forwards to.
 * Only two destinations exist; anything else is refused before a request is made.
 */
export function coreTarget(
  rest: string,
): "/api/customer" | "/api/customer/public" | "/api/customer/link" | null {
  const clean = rest.replace(/^\/+|\/+$/g, "");
  if (clean === "account") return "/api/customer";
  if (clean === "public") return "/api/customer/public";
  // The customer screens served at /app call the Control Centre's own paths under /api/core/app.
  if (clean === "app/api/customer") return "/api/customer";
  if (clean === "app/api/customer/public") return "/api/customer/public";
  if (clean === "app/api/customer/link") return "/api/customer/link";
  return null;
}

/** Operational gaps, shown in /admin next to the other pre-launch checks. */
export function coreConfigurationIssues(): string[] {
  const issues: string[] = [];
  if (!coreAuthConfig())
    issues.push(
      "Customer accounts are off: set VITE_CORE_SUPABASE_URL and VITE_CORE_SUPABASE_PUBLISHABLE_KEY to the Control Centre's Supabase project.",
    );
  if (typeof window === "undefined" && !coreApiUrl())
    issues.push(
      "Online booking and accounts cannot reach the Control Centre: set CORE_API_URL on the server.",
    );
  return issues;
}

/**
 * Where to land after Google or Apple sign-in: the page the customer was on, with its query
 * (a referral code, a preselected service), and never another site.
 */
export function safeReturnPath(returnTo: string): string {
  return returnTo.startsWith("/") && !returnTo.startsWith("//") && !returnTo.startsWith("/\\")
    ? returnTo
    : "/account";
}
