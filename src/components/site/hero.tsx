import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Phone } from "lucide-react";

import { RegPlateInput } from "@/components/site/reg-plate";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { Button } from "@/components/ui/button";
import { BUSINESS } from "@/lib/business";
import { telHref } from "@/lib/contact-links";
import { setVehicle, useQuoteDraft } from "@/lib/basket";
import { isPlausibleRegistration, normaliseRegistration } from "@/lib/vehicle";
import { trackEvent } from "@/lib/analytics";

/**
 * The homepage hero.
 *
 * A dealer site opens dark and asks for your registration. So does this — but
 * where a dealer asks in order to put you into a finance funnel, this asks
 * because the registration is genuinely what makes a price accurate rather
 * than a guess, and the copy says exactly that.
 *
 * The plate is the primary action, not a decorative flourish. Typing a
 * registration here and pressing the button lands the customer on step two of
 * the builder with step one already done, which removes the single most common
 * reason people abandon a quote form: being asked to start.
 *
 * Trust points sit inside the navy band rather than in a separate strip below
 * it. On a dealer site those claims are the badge wall; here they are five
 * short factual statements, every one of which Drive Precise can support.

 */

const TRUST = [
  "BMW-trained",
  "We come to you",
  "Collection available",
  "Clear vehicle-specific quotes",
  "Evidence, never scare stories",
];

export function Hero() {
  const navigate = useNavigate();
  const draft = useQuoteDraft();
  const [reg, setReg] = useState(draft.vehicle.registration);
  const [touched, setTouched] = useState(false);

  const normalised = normaliseRegistration(reg);
  const looksWrong = touched && normalised.length > 0 && !isPlausibleRegistration(normalised);

  const start = () => {
    setTouched(true);
    if (!normalised) return;
    setVehicle({ registration: normalised });
    trackEvent("builder_started", { meta: { from: "hero-plate" } });
    void navigate({ to: "/quote" });
  };

  return (
    <section className="band-deep on-deep">
      {/* Three blocks, not two columns: on a phone the registration desk
          comes straight after the headline, where a thumb can reach it, and
          the promises follow; on a desktop the desk sits beside both. */}
      <div className="shell grid gap-x-16 gap-y-10 pt-11 pb-14 sm:pt-16 lg:grid-cols-12 lg:pt-24 lg:pb-28">
        <div className="min-w-0 lg:col-span-7 lg:pt-6">
          <p className="eyebrow">{BUSINESS.descriptor}</p>

          <h1 className="mt-5 text-[2.3rem] leading-[1.04] sm:text-5xl lg:text-[4.1rem]">
            The BMW specialist that comes to your driveway.
          </h1>

          <p className="lede mt-6 text-[17px] sm:text-lg lg:mt-7">
            Servicing, brakes, suspension and repairs, done properly at your home or your workplace
            across Surrey and north-east Hampshire. Where a job genuinely needs a ramp, we collect
            the car and bring it back.
          </p>
          <p className="mt-5 text-[17px] font-medium sm:text-lg">{BUSINESS.promise}</p>
        </div>

        {/* The registration desk. A white surface on the navy, edged in brass:
            the one place on the page the eye is meant to land, and the first
            thing a dealer would ask you for. */}
        <div className="min-w-0 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="surface-light rounded-lg border-t-[3px] border-brass bg-card p-6 text-card-foreground shadow-panel sm:p-8">
            <h2 className="text-[1.375rem]">Start with your registration</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
              It tells us which parts your car takes, which is the difference between a real price
              and a guess. Nothing else needed yet: no name, no phone number.
            </p>

            <form
              className="mt-7"
              onSubmit={(event) => {
                event.preventDefault();
                start();
              }}
            >
              <RegPlateInput
                value={reg}
                onChange={setReg}
                onBlur={() => setTouched(true)}
                label="Your registration"
                size="lg"
                error={
                  looksWrong
                    ? "That doesn't look like a UK registration. Have another look."
                    : touched && !normalised
                      ? "Pop your registration in and we'll take it from there."
                      : undefined
                }
                className="[&_.plate]:max-w-none"
              />

              <Button type="submit" size="lg" block className="mt-5">
                Build my quote
              </Button>
            </form>

            <div className="mt-7 flex flex-col gap-3 border-t border-border pt-6">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Rather just ask a question? Send us a photo or a video of the noise. It beats trying
                to describe it.
              </p>
              <WhatsAppButton label="Message us on WhatsApp" block source="hero" />
            </div>
          </div>
        </div>
        <div className="min-w-0 lg:col-span-7 lg:row-start-2">
          {/* The five promises, set as a quiet two-column list on a hairline
              rather than a badge wall. Every one is something Drive Precise
              can support. */}
          <ul className="grid max-w-xl gap-x-8 gap-y-3 border-t border-[var(--color-deep-rule)] pt-7 sm:grid-cols-2">
            {TRUST.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-[15px]">
                <Check className="size-4 shrink-0 text-brass-light" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
            <a
              href={telHref(BUSINESS.phone)}
              className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium underline-offset-4 hover:underline"
              onClick={() => trackEvent("whatsapp_clicked", { meta: { source: "hero-call" } })}
            >
              <Phone className="size-4 text-brass-light" aria-hidden="true" />
              {BUSINESS.phoneDisplay}
            </a>
            <p className="muted-on-deep text-[15px]">
              Or{" "}
              <Link
                to="/services"
                className="text-deep-foreground underline decoration-white/30 underline-offset-4 hover:decoration-brass-light"
              >
                look through what we do
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
