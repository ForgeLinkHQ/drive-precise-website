import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Home, Truck, Wrench } from "lucide-react";

import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { CampaignBanner } from "@/components/site/campaign-banner";
import { ResumeQuote } from "@/components/site/resume-quote";
import { Hero } from "@/components/site/hero";
import { SymptomRouter } from "@/components/site/symptom-router";
import { ServiceCard } from "@/components/site/service-card";
import { TrustPanel } from "@/components/site/trust-panel";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { PriceBadge } from "@/components/site/price-badge";
import { Button } from "@/components/ui/button";
import { BUSINESS, HEADLINE_AREAS, SERVICE_AREAS } from "@/lib/business";
import { localBusinessJsonLd, pageMeta } from "@/lib/seo";
import { useCatalogue } from "@/lib/service-catalog";
import { seasonalPrompt } from "@/lib/seasonal";
import {
  CATEGORY_BLURB,
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  CATEGORY_SLUG,
  FROM_PRICE_CAVEAT,
  retailServices,
} from "@/lib/services";
import { activePackages, getPackageById } from "@/lib/packages";
import { getServiceById } from "@/lib/services";

export const Route = createFileRoute("/")({
  head: () => {
    const meta = pageMeta({
      title: "Mobile BMW Specialist in Surrey: Servicing, Repairs & Checks | Drive Precise",
      description:
        "Independent mobile BMW specialist covering Camberley, Woking, Guildford, Farnham and across Surrey. Servicing, brakes, suspension and repairs at your home or workplace. Build your quote online in two minutes.",
      path: "/",
    });
    return {
      ...meta,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(localBusinessJsonLd(SERVICE_AREAS.map((a) => a.name))),
        },
      ],
    };
  },
  component: HomePage,
});

function HomePage() {
  const { services, packages } = useCatalogue();
  const featured = retailServices(services)
    .filter((s) => s.featured)
    .slice(0, 6);
  const featuredPackages = (packages.length > 0 ? packages : activePackages())
    .filter((p) => p.active && p.featured)
    .slice(0, 4);

  const seasonal = seasonalPrompt();
  const seasonalTarget = seasonal.packageId
    ? getPackageById(seasonal.packageId)
    : getServiceById(seasonal.serviceId ?? "");

  const coreAreas = SERVICE_AREAS.filter((a) => a.tier === "core");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <CampaignBanner />
      <ResumeQuote />

      <main id="main" className="flex-1 pb-mobile-bar">
        <Hero />

        {/* Symptom router (§7) — placed immediately under the hero because the
            customer who cannot name what they need is the one most likely to
            leave, and this is the only thing on the page addressed to them. */}
        <section className="section-y">
          <div className="shell">
            <SymptomRouter />
          </div>
        </section>

        {/* Seasonal prompt. Always correct, never generic — and it always
            leads into a real service rather than a dead-end message (§37). */}
        {seasonalTarget && (
          <section className="border-y border-border bg-secondary">
            <div className="shell section-y-sm grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-16">
              <div className="lg:col-span-7">
                <p className="eyebrow">{seasonal.label}</p>
                <h2 className="mt-3 text-2xl md:text-[2rem]">{seasonal.headline}</h2>
                <p className="lede mt-4">{seasonal.body}</p>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-lg border border-border bg-card p-6">
                  <p className="font-display text-lg font-semibold">{seasonalTarget.name}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {seasonalTarget.shortDescription}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                    <PriceBadge
                      pricing={seasonalTarget.pricing}
                      priceGbp={seasonalTarget.priceGbp}
                    />
                    <Button asChild size="sm">
                      <Link
                        to="/quote"
                        search={
                          seasonal.packageId
                            ? { package: seasonal.packageId }
                            : { add: seasonal.serviceId }
                        }
                      >
                        {seasonal.ctaLabel}
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* The six departments (§8), as one object divided by hairlines — the
            way a dealer's service reception lists what it does — rather than
            six separate boxes. */}
        <section className="section-y">
          <div className="shell">
            <SectionHead
              title="What we do"
              lede={`Six areas of work. Each one lists exactly what's involved and what it's likely to cost. No "call for pricing".`}
              action={{ to: "/services", label: "All services and prices" }}
            />

            <ul className="hairline-grid mt-12 md:grid-cols-2 lg:grid-cols-3">
              {CATEGORY_ORDER.map((category) => (
                <li key={category} className="flex">
                  <Link
                    to="/services/$category"
                    params={{ category: CATEGORY_SLUG[category] }}
                    className="group flex w-full flex-col p-7 transition-colors hover:bg-secondary/70 lg:p-8"
                  >
                    <h3 className="text-xl">{CATEGORY_LABEL[category]}</h3>
                    <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-muted-foreground">
                      {CATEGORY_BLURB[category]}
                    </p>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                      See prices
                      <ChevronRight
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Most requested */}
        {featured.length > 0 && (
          <section className="section-y border-t border-border bg-secondary">
            <div className="shell">
              <SectionHead
                title="Most requested"
                lede="Add anything straight to your quote. Nothing is booked until we've confirmed the price for your car."
                action={{ to: "/services", label: "All services" }}
              />

              <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featured.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>

              <p className="mt-8 text-sm text-muted-foreground">{FROM_PRICE_CAVEAT}</p>
            </div>
          </section>
        )}

        {/* Packages (§11) */}
        {featuredPackages.length > 0 && (
          <section className="section-y">
            <div className="shell">
              <SectionHead
                title="Put together for you"
                lede="Combinations that cover a whole situation rather than a single part, and cost less than booking the same work separately."
                action={{ to: "/packages", label: "All packages" }}
              />

              <ul className="hairline-grid mt-12 sm:grid-cols-2 lg:grid-cols-4">
                {featuredPackages.map((pkg) => (
                  <li key={pkg.id} className="flex">
                    <Link
                      to="/quote"
                      search={{ package: pkg.id }}
                      className="group flex w-full flex-col p-7 transition-colors hover:bg-secondary/70"
                    >
                      <h3 className="text-lg">{pkg.name}</h3>
                      <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted-foreground">
                        {pkg.shortDescription}
                      </p>
                      <PriceBadge pricing={pkg.pricing} priceGbp={pkg.priceGbp} className="mt-8" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Trust — replaces the testimonial wall we're not willing to fake. */}
        <section className="section-y border-t border-border bg-secondary">
          <div className="shell">
            <TrustPanel />
          </div>
        </section>

        {/* Three ways to have the work done (§17) */}
        <section className="section-y">
          <div className="shell">
            <SectionHead
              title="Three ways we can do the work"
              lede="Whichever suits the job and suits your week. We'll tell you which one applies before you commit to anything."
            />

            <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
              <HowItem
                icon={Home}
                title="At your home or workplace"
                body="Servicing, brakes, checks and plenty of repairs happen perfectly well on a driveway or in a car park, as long as the location is safe and suitable."
              />
              <HowItem
                icon={Truck}
                title="Collected and returned"
                body="Where a job needs more than we can bring, we can collect the car, get the work done and bring it back to you."
              />
              <HowItem
                icon={Wrench}
                title="Workshop-supported"
                body="Some work genuinely needs a ramp. We coordinate access to suitable facilities, and you still deal with one person throughout."
              />
            </div>

            <div className="mt-12">
              <Button asChild variant="outline">
                <Link to="/how-it-works">How it works, step by step</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Local proof. Named towns beat a radius on a map, and they are what
            someone actually searches for. */}
        <section className="section-y border-t border-border bg-secondary">
          <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <h2 className="text-3xl md:text-[2.5rem]">Where we come to</h2>
              <p className="lede mt-4">
                Surrey and the north-east Hampshire border, with wider coverage where the job
                justifies the trip. If you're outside this, ask anyway and we'll give you a straight
                answer.
              </p>
              <Button asChild variant="outline" className="mt-8">
                <Link to="/service-areas">Check your postcode</Link>
              </Button>
            </div>

            <div className="lg:col-span-7">
              <ul className="grid grid-cols-2 border-t border-border sm:grid-cols-3 sm:gap-x-8">
                {coreAreas.map((area) => (
                  <li key={area.name} className="border-b border-border py-4">
                    <span className="block font-medium">{area.name}</span>
                    <span className="tabular mt-0.5 block text-[13px] text-muted-foreground">
                      {area.outwardCodes.join(", ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Closing panel on navy, running straight into the footer, so the
            page opens and closes on the same confident surface. */}
        <section className="band-deep on-deep">
          <div className="shell section-y grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2 className="text-3xl md:text-[2.75rem]">Not sure what you need?</h2>
              <p className="lede mt-5 text-lg">
                Tell us what the car is doing in your own words. You don't need to know what the
                part is called, and you won't be sold anything we can't show you a reason for.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <Button asChild size="lg" variant="inverse">
                <Link to="/quote">Build a quote</Link>
              </Button>
              <WhatsAppButton
                size="lg"
                tone="deep"
                label="Message us on WhatsApp"
                source="home-footer"
              />
            </div>
            <p className="muted-on-deep text-sm lg:col-span-12">
              Covering {HEADLINE_AREAS.join(", ")} and across Surrey. {BUSINESS.phoneDisplay}
            </p>
          </div>
        </section>
      </main>

      <SiteFooter flush />
    </div>
  );
}

/**
 * A section heading with its lede and, optionally, one way onward — the same
 * shape on every section, so the page reads as one document.
 */
function SectionHead({
  title,
  lede,
  action,
}: {
  title: string;
  lede: string;
  action?: { to: "/services" | "/packages"; label: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div>
        <h2 className="text-3xl md:text-[2.5rem]">{title}</h2>
        <p className="lede mt-4">{lede}</p>
      </div>
      {action && (
        <Link
          to={action.to}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

function HowItem({ icon: Icon, title, body }: { icon: typeof Home; title: string; body: string }) {
  return (
    <div className="border-t border-border pt-7">
      <Icon className="size-5 text-brass-ink" strokeWidth={1.75} aria-hidden="true" />
      <h3 className="mt-4 text-xl">{title}</h3>
      <p className="mt-2.5 leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}
