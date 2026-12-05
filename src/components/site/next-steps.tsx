import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { Button } from "@/components/ui/button";

/**
 * The block that ends every page.
 *
 * A page that stops is a page someone leaves. On a site where the whole point
 * is to get from "my car is making a noise" to a structured enquiry, every
 * page needs to name the two or three sensible next moves — and one of them
 * should always be a way to talk to a human, because the customers this brief
 * is written for (§3: older customers, new drivers, people who don't know the
 * vocabulary) often want to ask rather than click.
 *
 * `links` are the page-specific routes. The quote and WhatsApp actions are
 * constant, because they are the two things Drive Precise always wants
 * someone to be one tap from.
 */

export type NextLink =
  | { label: string; description: string; to: "/services" | "/checks" | "/packages" }
  | { label: string; description: string; to: "/modifications" | "/return-to-standard" }
  | { label: string; description: string; to: "/how-it-works" | "/about" | "/faq" }
  | { label: string; description: string; to: "/service-areas" | "/contact" | "/trade" }
  | {
      label: string;
      description: string;
      to: "/services/$category";
      params: { category: string };
    };

export function NextSteps({
  heading = "What next?",
  intro,
  links,
  whatsappContext,
}: {
  heading?: string;
  intro?: string;
  links: NextLink[];
  /** Topic for the WhatsApp opener, e.g. "brake work". */
  whatsappContext?: string;
}) {
  return (
    <section
      aria-labelledby="next-heading"
      className="section-y border-t border-border bg-secondary"
    >
      <div className="shell">
        <div className="max-w-2xl">
          <h2 id="next-heading" className="text-2xl md:text-[2rem]">
            {heading}
          </h2>
          {intro && <p className="lede mt-4">{intro}</p>}
        </div>

        {links.length > 0 && (
          <ul className="hairline-grid mt-10 md:grid-cols-2 lg:grid-cols-3">
            {links.map((link) => (
              <li key={link.label} className="flex">
                {link.to === "/services/$category" ? (
                  <Link to={link.to} params={link.params} className={CELL}>
                    <NextCardBody label={link.label} description={link.description} />
                  </Link>
                ) : (
                  <Link to={link.to} className={CELL}>
                    <NextCardBody label={link.label} description={link.description} />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/quote">Build a quote</Link>
          </Button>
          <WhatsAppButton
            size="lg"
            context={whatsappContext}
            label="Ask us a question"
            source="next-steps"
          />
        </div>
      </div>
    </section>
  );
}

/** One cell of the hairline grid. The whole cell is the link, so it carries
 * no separate "Open" label — the chevron says it goes somewhere. */
const CELL = "group flex w-full flex-col p-6 transition-colors hover:bg-secondary/70 lg:p-7";

function NextCardBody({ label, description }: { label: string; description: string }) {
  return (
    <>
      <span className="flex items-center justify-between gap-3 font-display text-lg font-semibold">
        {label}
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </span>
      <span className="mt-2 flex-1 text-[15px] leading-relaxed text-muted-foreground">
        {description}
      </span>
    </>
  );
}
