/**
 * Referral links. A member shares `/account/club?ref=GARY-7KQ2` (from here or
 * from the app); the friend signs in and finds their code already filled in.
 * The Control Centre still decides whether the code is valid — this only
 * carries it across.
 */

/** The same characters the Control Centre keeps in normaliseReferralCode(). */
export function cleanReferralCode(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 16);
}

export function referralFromSearch(search: Record<string, unknown>): { ref?: string } {
  const ref = typeof search.ref === "string" ? cleanReferralCode(search.ref) : "";
  return ref ? { ref } : {};
}

export function inviteLink(origin: string, code: string): string {
  return `${origin.replace(/\/$/, "")}/account/club?ref=${encodeURIComponent(cleanReferralCode(code))}`;
}
