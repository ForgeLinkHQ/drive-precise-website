import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The Content-Security-Policy in vercel.json.
 *
 * Nothing else in this suite reads `vercel.json`. The site used to embed
 * TechMan's booking widget, which needed a third-party script, frame and fetch
 * origin; booking now runs against the Control Centre through this site's own
 * `/api/core` route, so the policy admits no third-party script or frame at
 * all, and this suite makes sure the old holes stay shut.
 */

const REPO = resolve(__dirname, "../..");
const CONFIG = join(REPO, "vercel.json");

interface VercelConfig {
  headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
}

const config = JSON.parse(readFileSync(CONFIG, "utf8")) as VercelConfig;

function cspValue(): string {
  const all = (config.headers ?? []).flatMap((rule) => rule.headers);
  const header = all.find((h) => h.key.toLowerCase() === "content-security-policy");
  if (!header) throw new Error("No Content-Security-Policy header in vercel.json");
  return header.value;
}

/** The sources listed for one directive, or null when it is absent entirely. */
function directive(name: string): string[] | null {
  const found = cspValue()
    .split(";")
    .map((part) => part.trim())
    .find((part) => part === name || part.startsWith(`${name} `));
  if (found === undefined) return null;
  return found.split(/\s+/).slice(1);
}

describe("vercel.json is a valid, applied policy", () => {
  it("applies its headers to every path", () => {
    expect((config.headers ?? []).map((rule) => rule.source)).toContain("/(.*)");
  });

  it("has a Content-Security-Policy at all", () => {
    expect(cspValue().length).toBeGreaterThan(0);
  });
});

describe("no third party runs code or frames inside the site", () => {
  it("loads scripts from this origin only", () => {
    expect(directive("script-src")?.filter((s) => s.startsWith("http"))).toEqual([]);
  });

  it("frames this origin only", () => {
    expect(directive("frame-src")).toEqual(["'self'"]);
  });

  it("no longer admits the old booking widget host", () => {
    expect(cspValue()).not.toContain("wsptm.com");
  });

  it("reaches the Control Centre through its own origin, so connect-src needs no new host", () => {
    const connect = directive("connect-src");
    expect(connect).toContain("'self'");
    expect(connect?.filter((s) => !s.includes("supabase.co") && s !== "'self'")).toEqual([]);
  });
});

describe("the policy the site already depended on still holds", () => {
  it("still lets the Portal's visual editor embed this site", () => {
    const ancestors = directive("frame-ancestors");
    expect(ancestors).toContain("'self'");
    expect(ancestors?.some((s) => s.includes("forgelink"))).toBe(true);
  });

  it("has not loosened the fundamentals", () => {
    expect(directive("default-src")).toEqual(["'self'"]);
    expect(directive("object-src")).toEqual(["'none'"]);
    expect(directive("base-uri")).toEqual(["'self'"]);
    expect(directive("form-action")).toEqual(["'self'"]);
  });

  it("still reaches Supabase — this site's database and the Control Centre's sign-in", () => {
    const connect = directive("connect-src");
    expect(connect).toContain("https://*.supabase.co");
    expect(connect).toContain("wss://*.supabase.co");
  });

  it("still upgrades insecure requests", () => {
    expect(cspValue()).toContain("upgrade-insecure-requests");
  });
});

/*
 * Fonts are self-hosted from @fontsource-variable, so the page makes no
 * request to Google to render. That removed a third party from the cookie
 * page's disclosure, and it only stays true if the policy refuses the old
 * hosts — otherwise a stray <link> to Google Fonts would quietly work again
 * and the cookie page would be wrong.
 */
describe("fonts come from this origin", () => {
  it("admits no third-party stylesheet host", () => {
    expect(directive("style-src")?.filter((s) => s.startsWith("http"))).toEqual([]);
  });

  it("admits no third-party font host", () => {
    expect(directive("font-src")?.filter((s) => s.startsWith("http"))).toEqual([]);
    expect(cspValue()).not.toContain("fonts.googleapis.com");
    expect(cspValue()).not.toContain("fonts.gstatic.com");
  });

  it("is not undone by the document head", () => {
    const root = readFileSync(join(REPO, "src/routes/__root.tsx"), "utf8");
    expect(root).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});
