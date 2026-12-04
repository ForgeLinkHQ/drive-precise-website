import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { dayLabel, dueLabel, selfBookableService } from "@/lib/account/booking";
import { CUSTOMER_API_VERSION } from "@/lib/account/contract";
import { coreTarget, safeReturnPath } from "@/lib/account/core";
import { inviteLink, referralFromSearch } from "@/lib/account/referral";
import {
  androidAssetLinks,
  appleAppSiteAssociation,
  wellKnownResponse,
} from "@/lib/account/app-links";
import { applyCorePrices } from "@/lib/service-catalog";
import { SERVICES, type Service } from "@/lib/services";

/**
 * The website's half of the customer platform: who may book without a call,
 * how the Control Centre's prices land on this catalogue, and what the
 * same-origin door to the Control Centre will and will not forward.
 */

const fixed = (overrides: Partial<Service> = {}): Service => ({
  ...SERVICES.find((s) => s.id === "minor-service")!,
  pricing: "fixed",
  priceGbp: 179,
  priceConfirmed: true,
  selfBookable: true,
  ...overrides,
});
const basket = (overrides: Partial<{ kind: string; id: string; pricing: string }> = {}) => [
  { kind: "service", id: "minor-service", pricing: "fixed", ...overrides },
];

describe("selfBookableService: who may book without speaking to anyone", () => {
  it("books one confirmed fixed-price service the price list marks as booking itself", () => {
    expect(selfBookableService(basket(), [fixed()])).toBe("minor-service");
  });
  it("refuses more than one job, or none", () => {
    expect(
      selfBookableService([...basket(), ...basket({ id: "wiper-blades" })], [fixed()]),
    ).toBeNull();
    expect(selfBookableService([], [fixed()])).toBeNull();
  });
  it("refuses a package, which is several jobs wearing one name", () => {
    expect(selfBookableService(basket({ kind: "package" }), [fixed()])).toBeNull();
  });
  it("refuses `from` and `quote` pricing (§20), on the line or in the catalogue", () => {
    expect(selfBookableService(basket({ pricing: "from" }), [fixed()])).toBeNull();
    expect(selfBookableService(basket(), [fixed({ pricing: "from" })])).toBeNull();
    expect(selfBookableService(basket({ pricing: "quote" }), [fixed()])).toBeNull();
  });
  it("refuses a price nobody has confirmed — a placeholder is never a booking", () => {
    expect(selfBookableService(basket(), [fixed({ priceConfirmed: false })])).toBeNull();
  });
  it("refuses a service the owner has not marked as booking itself", () => {
    expect(selfBookableService(basket(), [fixed({ selfBookable: false })])).toBeNull();
    expect(selfBookableService(basket(), [fixed({ selfBookable: undefined })])).toBeNull();
  });
  it("refuses a line that is no longer in the catalogue", () => {
    expect(selfBookableService(basket({ id: "gone" }), [fixed()])).toBeNull();
  });
  it("never ships a service that books itself: only the Control Centre can say so", () => {
    expect(SERVICES.filter((s) => s.selfBookable)).toEqual([]);
  });
});

describe("applyCorePrices: the Control Centre's price list over this catalogue", () => {
  const core = (slug: string, overrides: Record<string, unknown> = {}) => ({
    slug,
    name: "Minor service",
    category: "servicing",
    shortDescription: "",
    pricingType: "fixed" as const,
    priceGbp: 199,
    priceSuffix: null,
    priceConfirmed: true,
    durationMinutes: 90,
    selfBookable: true,
    ...overrides,
  });

  it("changes nothing until a price list exists", () => {
    expect(applyCorePrices(SERVICES, [])).toBe(SERVICES);
  });
  it("takes the price, confirmation and booking flag from the Control Centre", () => {
    const [service] = applyCorePrices(
      [SERVICES.find((s) => s.id === "minor-service")!],
      [core("minor-service")],
    );
    expect(service).toMatchObject({
      priceGbp: 199,
      priceConfirmed: true,
      selfBookable: true,
      pricing: "fixed",
    });
  });
  it("drops a service the Control Centre has switched off", () => {
    expect(
      applyCorePrices([SERVICES.find((s) => s.id === "minor-service")!], [core("major-service")]),
    ).toEqual([]);
  });
  it("§20: a quote service carries no number and can never book itself", () => {
    const [service] = applyCorePrices(
      [SERVICES.find((s) => s.id === "minor-service")!],
      [core("minor-service", { pricingType: "quote", priceGbp: null, selfBookable: true })],
    );
    expect(service.priceGbp).toBeUndefined();
    expect(service.selfBookable).toBe(false);
    expect(service.priceConfirmed).toBe(false);
  });
  it("ignores a malformed fixed price rather than trusting it", () => {
    const original = SERVICES.find((s) => s.id === "minor-service")!;
    expect(applyCorePrices([original], [core("minor-service", { priceGbp: null })])[0]).toBe(
      original,
    );
  });
});

describe("the same-origin door to the Control Centre", () => {
  it("forwards to exactly the customer API's three paths", () => {
    expect(coreTarget("account")).toBe("/api/customer");
    expect(coreTarget("/public/")).toBe("/api/customer/public");
    // The customer screens at /app call the Control Centre's own paths through /api/core/app.
    expect(coreTarget("app/api/customer")).toBe("/api/customer");
    expect(coreTarget("app/api/customer/public")).toBe("/api/customer/public");
    expect(coreTarget("app/api/customer/link")).toBe("/api/customer/link");
  });
  it("refuses everything else before a request is made", () => {
    for (const path of [
      "",
      "dispatch",
      "reminders",
      "../integrations/drive-precise/enquiry",
      "account/extra",
      "app/api/customer/dispatch",
      "app/api/customer/reminders",
      "app/api/integrations/drive-precise/enquiry",
    ]) {
      expect(coreTarget(path)).toBeNull();
    }
  });
  it("speaks the same contract version as the Control Centre", () => {
    expect(CUSTOMER_API_VERSION).toBe(1);
  });
});

describe("dates read like a person wrote them", () => {
  it("labels days and due dates", () => {
    expect(dayLabel("2026-12-03")).toBe("Thu 3 Dec");
    expect(dayLabel("2026-12-03", true)).toBe("Thu 3 Dec 2026");
    expect(dueLabel(-2)).toBe("2 days overdue");
    expect(dueLabel(0)).toBe("Due today");
    expect(dueLabel(null)).toBe("Date needed");
  });
});

describe("TechMan is gone", () => {
  it("is not referenced by any page or library", () => {
    for (const file of [
      "src/routes/book.tsx",
      "src/routes/quote.tsx",
      "src/components/site/site-footer.tsx",
      "src/routes/admin.enquiries.tsx",
      "src/routes/admin.index.tsx",
    ]) {
      expect(readFileSync(resolve(__dirname, "../..", file), "utf8").toLowerCase()).not.toContain(
        "techman",
      );
    }
  });
});

describe("referral links", () => {
  it("carries a shared code into the join form, cleaned the way the Control Centre cleans it", () => {
    expect(referralFromSearch({ ref: " gary-7kq2 " })).toEqual({ ref: "GARY-7KQ2" });
    expect(referralFromSearch({ ref: "<script>" })).toEqual({ ref: "SCRIPT" });
    expect(referralFromSearch({})).toEqual({});
    expect(referralFromSearch({ ref: 42 })).toEqual({});
  });

  it("builds a link the website can open", () => {
    expect(inviteLink("https://www.driveprecise.co.uk/", "GARY-7KQ2")).toBe(
      "https://www.driveprecise.co.uk/account/club?ref=GARY-7KQ2",
    );
  });
});

describe("app links (/.well-known)", () => {
  const FP = Array.from({ length: 32 }, () => "AB").join(":");

  it("serves nothing until the store identities are configured — phones cache what they read", () => {
    expect(appleAppSiteAssociation({})).toBeNull();
    expect(appleAppSiteAssociation({ APP_BUNDLE_ID: "uk.co.driveprecise.app" })).toBeNull();
    expect(androidAssetLinks({ APP_BUNDLE_ID: "uk.co.driveprecise.app" })).toBeNull();
    expect(wellKnownResponse(null).status).toBe(404);
  });

  it("refuses a malformed Team ID or fingerprint rather than publishing it", () => {
    expect(
      appleAppSiteAssociation({
        APP_BUNDLE_ID: "uk.co.driveprecise.app",
        APP_APPLE_TEAM_ID: "TEAMID",
      }),
    ).toBeNull();
    expect(
      androidAssetLinks({
        APP_BUNDLE_ID: "uk.co.driveprecise.app",
        APP_ANDROID_SHA256: "REPLACE:ME",
      }),
    ).toBeNull();
  });

  it("ties the app to passkeys, /account links and one-tap /l/ links only", () => {
    expect(
      appleAppSiteAssociation({
        APP_BUNDLE_ID: "uk.co.driveprecise.app",
        APP_APPLE_TEAM_ID: "abcde12345",
      }),
    ).toEqual({
      webcredentials: { apps: ["ABCDE12345.uk.co.driveprecise.app"] },
      applinks: {
        details: [
          {
            appIDs: ["ABCDE12345.uk.co.driveprecise.app"],
            components: [{ "/": "/account" }, { "/": "/account/*" }, { "/": "/l/*" }],
          },
        ],
      },
    });
    const links = androidAssetLinks({
      APP_BUNDLE_ID: "uk.co.driveprecise.app",
      APP_ANDROID_SHA256: `${FP.toLowerCase()}, ${FP}`,
    });
    expect(links?.[0]).toMatchObject({
      target: { package_name: "uk.co.driveprecise.app", sha256_cert_fingerprints: [FP, FP] },
    });
  });
});

describe("returning from Google or Apple sign-in", () => {
  it("lands on the same page with its query, so a referral code or chosen service survives", () => {
    expect(safeReturnPath("/account/club?ref=GARY-7KQ2")).toBe("/account/club?ref=GARY-7KQ2");
    expect(safeReturnPath("/book?service=vehicle-health-check")).toBe(
      "/book?service=vehicle-health-check",
    );
  });

  it("never sends the customer to another site", () => {
    expect(safeReturnPath("//evil.example/account")).toBe("/account");
    expect(safeReturnPath("/\\evil.example")).toBe("/account");
    expect(safeReturnPath("https://evil.example")).toBe("/account");
  });
});
