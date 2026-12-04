/**
 * The files that tie the Drive Precise app to this website:
 *
 *   /.well-known/apple-app-site-association  (iOS: passkeys, and /account links opening in the app)
 *   /.well-known/assetlinks.json             (Android: the same)
 *
 * Built from server configuration so the store identities never live in code.
 * With nothing configured they are not served at all (404), which is what the
 * phones expect from a site with no app: an invented Team ID or certificate
 * fingerprint would be worse than no file, because the OS caches what it reads.
 *
 *   APP_BUNDLE_ID       uk.co.driveprecise.app — iOS bundle id and Android package
 *   APP_APPLE_TEAM_ID   Apple Developer → Membership → Team ID (10 characters)
 *   APP_ANDROID_SHA256  Play Console → App integrity → App signing key SHA-256;
 *                       comma-separated to add the upload key for internal builds
 */

type Env = Record<string, string | undefined>;

const BUNDLE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;
const TEAM = /^[A-Z0-9]{10}$/;
const SHA256 = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

/**
 * Links into the account, and one-tap links from texts and emails (/l/…), open
 * in the app when it is installed; a shared /report link stays on the web for
 * buyers without it.
 */
export const APP_LINK_PATHS = ["/account", "/account/*", "/l/*"];

export function appleAppSiteAssociation(env: Env): object | null {
  const bundle = env.APP_BUNDLE_ID?.trim();
  const team = env.APP_APPLE_TEAM_ID?.trim().toUpperCase();
  if (!bundle || !BUNDLE.test(bundle) || !team || !TEAM.test(team)) return null;
  const appID = `${team}.${bundle}`;
  return {
    webcredentials: { apps: [appID] },
    applinks: {
      details: [{ appIDs: [appID], components: APP_LINK_PATHS.map((path) => ({ "/": path })) }],
    },
  };
}

export function androidAssetLinks(env: Env): object[] | null {
  const bundle = env.APP_BUNDLE_ID?.trim();
  const fingerprints = (env.APP_ANDROID_SHA256 ?? "")
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter(Boolean);
  if (
    !bundle ||
    !BUNDLE.test(bundle) ||
    fingerprints.length === 0 ||
    !fingerprints.every((f) => SHA256.test(f))
  )
    return null;
  return [
    {
      relation: [
        "delegate_permission/common.handle_all_urls",
        "delegate_permission/common.get_login_creds",
      ],
      target: {
        namespace: "android_app",
        package_name: bundle,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}

export function serverEnv(): Env {
  return typeof process !== "undefined" && process.env ? process.env : {};
}

/** JSON with no redirect and no HTML fallback — both platforms refuse anything else. */
export function wellKnownResponse(body: object | null): Response {
  if (!body)
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  return Response.json(body, { headers: { "cache-control": "public, max-age=3600" } });
}
