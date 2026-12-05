import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, Phone, Search } from "lucide-react";

import { MainNav } from "@/components/site/main-nav";
import { SearchOverlay } from "@/components/site/search-overlay";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useQuoteDraft } from "@/lib/basket";
import { BUSINESS, HEADLINE_AREAS } from "@/lib/business";
import { telHref } from "@/lib/contact-links";
import { trackEvent } from "@/lib/analytics";
import { CATEGORY_LABEL, CATEGORY_ORDER, CATEGORY_SLUG } from "@/lib/services";
import { cn } from "@/lib/utils";

/**
 * The site header.
 *
 * Two rows on desktop, which is the dealer convention and earns its space: a
 * thin utility strip carrying the phone number and the area covered, then the
 * navigation with a services mega-panel. A mobile specialist's phone number is
 * the single most valuable thing on the page for a certain kind of customer
 * (§3: older customers, people who would simply rather ring), and burying it
 * behind a Contact link loses them.
 *
 * The strip is also where "Surrey" gets said on every page without shouting
 * about it in the logo.
 */

const MOBILE_ITEM =
  "flex min-h-[52px] items-center border-b border-border/60 px-5 text-[15px] font-medium";

const MOBILE_LINKS = [
  { to: "/packages", label: "Packages" },
  { to: "/promotions", label: "Seasonal offers" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/service-areas", label: "Areas we cover" },
  { to: "/partners", label: "Who we work with" },
  { to: "/trade", label: "Trade" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "Questions" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const draft = useQuoteDraft();
  const count = draft.items.length;

  // ⌘K / Ctrl+K opens search. Costs nothing, and the people who reach for it
  // are exactly the busy professionals §3 asks us to remove friction for.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
        {/* Utility strip — desktop only. On a phone the fixed bottom bar and
            the menu already carry these, and a second strip eats the fold.
            Navy, so the page opens on the brand colour before the hero has
            even started. */}
        <div className="on-deep hidden bg-deep text-deep-muted lg:block">
          <div className="shell flex h-9 items-center justify-between text-[13px]">
            <p>
              Mobile BMW specialist covering{" "}
              <Link
                to="/service-areas"
                className="text-deep-foreground underline decoration-white/30 underline-offset-4 hover:decoration-brass-light"
              >
                {HEADLINE_AREAS.slice(0, 4).join(", ")}
              </Link>{" "}
              and across Surrey
            </p>
            <div className="flex items-center gap-6">
              <Link to="/service-areas" className="hover:text-deep-foreground">
                Check your postcode
              </Link>
              <a
                href={telHref(BUSINESS.phone)}
                onClick={() => trackEvent("whatsapp_clicked", { meta: { source: "header-strip" } })}
                className="inline-flex items-center gap-1.5 font-medium text-deep-foreground hover:text-brass-light"
              >
                <Phone className="size-3.5" aria-hidden="true" />
                {BUSINESS.phoneDisplay}
              </a>
            </div>
          </div>
        </div>

        <div className="shell flex items-center justify-between gap-4 py-3.5 lg:py-5">
          <Link to="/" className="group flex min-h-11 flex-col justify-center leading-none">
            <Wordmark />
            <span className="mt-1.5 text-[11px] text-muted-foreground lg:text-xs">
              {BUSINESS.descriptor}
            </span>
            <span className="sr-only">, home</span>
          </Link>

          <MainNav />

          <div className="flex items-center gap-2">
            <a
              href={telHref(BUSINESS.phone)}
              className="tap inline-flex items-center justify-center rounded-md text-foreground/75 hover:text-foreground lg:hidden"
              aria-label={`Call Drive Precise on ${BUSINESS.phoneDisplay}`}
              onClick={() => trackEvent("whatsapp_clicked", { meta: { source: "header-mobile" } })}
            >
              <Phone className="size-5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="tap inline-flex items-center justify-center gap-2 rounded-md px-2 text-foreground/75 hover:text-foreground lg:border lg:border-border lg:px-3.5 lg:text-sm lg:text-muted-foreground lg:hover:border-border-strong lg:hover:text-foreground"
              aria-keyshortcuts="Meta+K Control+K"
            >
              <Search className="size-5 lg:size-4" aria-hidden="true" />
              {/* The visible word starts the accessible name (WCAG 2.5.3), so a
                  voice user can say "click Search". */}
              <span className="sr-only lg:not-sr-only">Search</span>
              <span className="sr-only"> services</span>
              <kbd
                aria-hidden="true"
                className="hidden rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground xl:inline"
              >
                ⌘K
              </kbd>
            </button>

            <Button asChild size="sm" className="hidden lg:inline-flex">
              <Link to="/quote">
                Get a quote
                {count > 0 && (
                  <span
                    className="tabular ml-1 rounded-sm bg-brass-light px-1.5 py-0.5 text-xs font-semibold text-primary"
                    aria-label={`${count} ${count === 1 ? "item" : "items"} in your request`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            </Button>

            <button
              type="button"
              className="tap relative inline-flex items-center justify-center rounded-md xl:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-6" aria-hidden="true" />
              {count > 0 && (
                <span
                  className="absolute top-1.5 right-1 size-2 rounded-full bg-brass"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu as a real sheet: focus trapped, Escape closes it, the page
          behind stops scrolling. The previous version was a block that pushed
          content down and left the page scrolling underneath it. */}
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent side="right" className="xl:hidden">
          <DialogHeader>
            <DialogTitle>Menu</DialogTitle>
          </DialogHeader>

          <DialogBody className="px-0 py-0">
            <p className="px-5 pt-5 pb-2 text-[13px] font-medium text-brass-ink">Services</p>
            <ul>
              {CATEGORY_ORDER.map((category) => (
                <li key={category}>
                  {/* Same reasoning as the desktop panel: checks goes to its
                      own landing page, and the duplicate entry that used to
                      sit further down this menu is gone. */}
                  {category === "checks" ? (
                    <Link
                      to="/checks"
                      onClick={() => setMenuOpen(false)}
                      className={MOBILE_ITEM}
                      activeProps={{ className: "text-accent" }}
                    >
                      {CATEGORY_LABEL[category]}
                    </Link>
                  ) : (
                    <Link
                      to="/services/$category"
                      params={{ category: CATEGORY_SLUG[category] }}
                      onClick={() => setMenuOpen(false)}
                      className={MOBILE_ITEM}
                      activeProps={{ className: "text-accent" }}
                    >
                      {CATEGORY_LABEL[category]}
                    </Link>
                  )}
                </li>
              ))}
              <li>
                <Link
                  to="/services"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[52px] items-center border-b border-border/60 px-5 text-[15px] font-medium text-accent underline decoration-accent/30 underline-offset-4"
                >
                  Every service, with prices
                </Link>
              </li>
            </ul>

            <p className="px-5 pt-6 pb-2 text-[13px] font-medium text-brass-ink">Drive Precise</p>
            <ul>
              {MOBILE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[52px] items-center border-b border-border/60 px-5 text-[15px] font-medium last:border-0"
                    activeProps={{ className: "text-accent" }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </DialogBody>

          <DialogFooter className="flex-col">
            <Button asChild block size="lg" onClick={() => setMenuOpen(false)}>
              <Link to="/quote">
                Get a quote
                {count > 0 && ` (${count})`}
              </Link>
            </Button>
            <WhatsAppButton block label="Message us on WhatsApp" source="mobile-menu" />
            <a
              href={telHref(BUSINESS.phone)}
              className="flex min-h-11 items-center justify-center gap-2 text-sm font-medium"
            >
              <Phone className="size-4 text-brass-ink" aria-hidden="true" />
              {BUSINESS.phoneDisplay}
            </a>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SearchOverlay open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}

/**
 * The wordmark, set rather than drawn: Archivo at its widest, which is what
 * gives a name on a dealer's fascia its stance. Capitals here are the logo,
 * not a label style — this is the one place they belong.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[1.05rem] leading-none font-[620] tracking-[0.06em] text-primary [font-stretch:125%] lg:text-[1.2rem]",
        className,
      )}
    >
      DRIVE PRECISE
    </span>
  );
}
