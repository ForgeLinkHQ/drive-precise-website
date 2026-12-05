import { Link } from "@tanstack/react-router";

import { BUSINESS, SERVICE_AREAS } from "@/lib/business";
import { CATEGORY_LABEL, CATEGORY_ORDER, CATEGORY_SLUG, FROM_PRICE_CAVEAT } from "@/lib/services";
import { mailtoHref, telHref } from "@/lib/contact-links";
import { accountsEnabled } from "@/lib/account/core";
import { Wordmark } from "@/components/site/site-header";
import { cn } from "@/lib/utils";

// A footer list is all links stacked tight, which is where a thumb misses.
// On a phone each one is a full 44px row; on a desktop it relaxes to text.
const LINK =
  "flex min-h-11 items-center text-deep-muted transition-colors hover:text-deep-foreground lg:inline lg:min-h-0";

/**
 * The footer carries the legal framework (§48).
 *
 * A UK limited company must state its registered name, number and registered
 * office on its website. Those values are configuration, and when they are
 * unset the block is omitted rather than rendered with placeholder text — a
 * made-up company number is a worse outcome than a missing one, and
 * `configurationIssues()` surfaces the gap in admin where someone will act on
 * it.
 *
 * Navy, so every page closes on the brand colour it opened on. `flush` drops
 * the gap above it for a page whose last section is already on the navy band,
 * so the two read as one surface divided by a hairline.
 */
export function SiteFooter({ flush = false }: { flush?: boolean }) {
  return (
    <footer
      className={cn(
        "on-deep bg-deep-2 text-sm text-deep-muted",
        flush && "border-t border-[var(--color-deep-rule)]",
      )}
    >
      <div className="shell py-14 lg:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Wordmark className="text-white" />
            <p className="mt-2 text-xs text-deep-muted">{BUSINESS.descriptor}</p>
            <p className="mt-5 max-w-xs leading-relaxed">
              BMW servicing, maintenance and repairs at your home or workplace, with collection and
              workshop-supported repairs available where required.
            </p>
          </div>

          <div>
            <h2 className="font-sans text-[15px] font-medium tracking-normal text-deep-foreground [font-stretch:100%]">
              Services
            </h2>
            <ul className="mt-3 lg:mt-5 lg:space-y-3">
              {CATEGORY_ORDER.map((category) => (
                <li key={category}>
                  <Link
                    to="/services/$category"
                    params={{ category: CATEGORY_SLUG[category] }}
                    className={LINK}
                  >
                    {CATEGORY_LABEL[category]}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/packages" className={LINK}>
                  Packages
                </Link>
              </li>
              <li>
                <Link to="/promotions" className={LINK}>
                  Seasonal offers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-sans text-[15px] font-medium tracking-normal text-deep-foreground [font-stretch:100%]">
              Drive Precise
            </h2>
            <ul className="mt-3 lg:mt-5 lg:space-y-3">
              <li>
                <Link to="/how-it-works" className={LINK}>
                  How it works
                </Link>
              </li>
              <li>
                <Link to="/about" className={LINK}>
                  About
                </Link>
              </li>
              <li>
                <Link to="/service-areas" className={LINK}>
                  Service areas
                </Link>
              </li>
              <li>
                <Link to="/faq" className={LINK}>
                  Questions
                </Link>
              </li>
              <li>
                <Link to="/partners" className={LINK}>
                  Who we work with
                </Link>
              </li>
              <li>
                <Link to="/trade" className={LINK}>
                  Trade enquiries
                </Link>
              </li>
              <li>
                <Link to="/contact" className={LINK}>
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-sans text-[15px] font-medium tracking-normal text-deep-foreground [font-stretch:100%]">
              Get in touch
            </h2>
            <ul className="mt-3 lg:mt-5 lg:space-y-3">
              <li>
                <a href={telHref(BUSINESS.phone)} className={LINK}>
                  {BUSINESS.phoneDisplay}
                </a>
              </li>
              <li>
                <a href={mailtoHref(BUSINESS.email)} className={cn(LINK, "break-all")}>
                  {BUSINESS.email}
                </a>
              </li>
            </ul>
            <h2 className="mt-8 font-sans text-[15px] font-medium tracking-normal text-deep-foreground [font-stretch:100%]">
              Hours
            </h2>
            <ul className="mt-4 space-y-2">
              {BUSINESS.hours.map((row) => (
                <li key={row.days} className="flex justify-between gap-4">
                  <span>{row.days}</span>
                  <span className="tabular text-deep-foreground">{row.hours}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* The area list is a real navigation aid, not a keyword dump — these
            are the towns people search for, and the postcode check is the
            answer for anyone not on the list. */}
        <div className="mt-14 border-t border-[var(--color-deep-rule)] pt-10">
          <h2 className="font-sans text-[15px] font-medium tracking-normal text-deep-foreground [font-stretch:100%]">
            Where we come to
          </h2>
          <ul className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            {SERVICE_AREAS.filter((a) => a.tier === "core").map((area) => (
              <li key={area.name}>{area.name}</li>
            ))}
            <li>
              <Link
                to="/service-areas"
                className="inline-flex min-h-11 items-center font-medium text-brass-light underline decoration-brass-light/40 underline-offset-4 hover:decoration-brass-light lg:min-h-0"
              >
                Check your postcode
              </Link>
            </li>
          </ul>
          <p className="mt-4 max-w-3xl">
            Plus Weybridge, Cobham, Esher, Leatherhead, Chertsey, Egham, Bracknell, Basingstoke and
            Reading, depending on the job.
          </p>

          <p className="mt-4 max-w-3xl">
            <span className="font-medium text-deep-foreground">Pricing:</span> {FROM_PRICE_CAVEAT}{" "}
            <Link
              to="/legal/pricing"
              className="underline decoration-white/30 underline-offset-4 hover:text-deep-foreground"
            >
              Pricing terms
            </Link>
            .
          </p>

          <p className="mt-4 max-w-3xl">
            Drive Precise is an independent specialist. We are not affiliated with, authorised by or
            endorsed by BMW AG or BMW (UK) Ltd. BMW is our vehicle specialism, not our employer.
          </p>

          <div className="mt-10 flex flex-col gap-6 border-t border-[var(--color-deep-rule)] pt-8 text-[13px] sm:flex-row sm:items-start sm:justify-between">
            {/* The statutory disclosures. Registered name, company number,
                place of registration and registered office are required to be
                accessible on the site by the Trading Disclosures Regulations
                2015 and the E-Commerce Regulations 2002, and this is where
                they live. The registered office is never presented as an
                address to visit (§55). */}
            <div>
              <p>
                © {new Date().getFullYear()} {BUSINESS.legalName}
                {BUSINESS.companyNumber &&
                  ` · Registered in ${BUSINESS.placeOfRegistration}, company number ${BUSINESS.companyNumber}`}
              </p>
              {BUSINESS.registeredAddress && (
                <p className="mt-1">Registered office: {BUSINESS.registeredAddress}</p>
              )}
              {BUSINESS.vatRegistered ? (
                BUSINESS.vatNumber && <p className="mt-1">VAT registration {BUSINESS.vatNumber}</p>
              ) : (
                <p className="mt-1">
                  Not VAT registered, so no VAT is added to any price on this site.
                </p>
              )}
              <p className="mt-1">
                {BUSINESS.director.name}, {BUSINESS.director.role}
              </p>
            </div>
            <ul className="flex flex-wrap gap-x-5 lg:gap-y-2">
              <li>
                <Link
                  to="/legal/terms"
                  className="inline-flex min-h-11 items-center hover:text-deep-foreground lg:min-h-0"
                >
                  Terms
                </Link>
              </li>
              <li>
                <Link
                  to="/legal/privacy"
                  className="inline-flex min-h-11 items-center hover:text-deep-foreground lg:min-h-0"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link
                  to="/legal/cookies"
                  className="inline-flex min-h-11 items-center hover:text-deep-foreground lg:min-h-0"
                >
                  Cookies
                </Link>
              </li>
              <li>
                <Link
                  to="/legal/booking"
                  className="inline-flex min-h-11 items-center hover:text-deep-foreground lg:min-h-0"
                >
                  Booking & cancellation
                </Link>
              </li>
              {/* The customer account: bookings, quotes to approve, reports and
                  the Car Club — the same account as the app. Omitted when
                  accounts are switched off, rather than rendered as a dead link. */}
              {accountsEnabled() && (
                <li>
                  <Link
                    to="/account"
                    className="inline-flex min-h-11 items-center hover:text-deep-foreground lg:min-h-0"
                  >
                    Your account
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
