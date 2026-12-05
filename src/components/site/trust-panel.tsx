import { Link } from "@tanstack/react-router";
import { CircleDollarSign, ClipboardCheck, MessageSquare, UserRound } from "lucide-react";

/**
 * Why people call us back.
 *
 * Deliberately not a testimonial wall. §39 is explicit that only real reviews
 * may be displayed, and there aren't any yet — a row of invented five-star
 * quotes is the single fastest way to lose the trust this whole site is built
 * to earn.
 *
 * So this does the job a testimonial section is *supposed* to do — answer "why
 * would I use this person instead of the garage down the road" — using things
 * that are verifiably true today. Each one is a promise the site itself keeps:
 * the pricing model, the health report, the single point of contact, the
 * evidence-led recommendation. When real reviews exist they go beneath this,
 * not instead of it.
 */

const REASONS = [
  {
    icon: UserRound,
    title: "One person, start to finish",
    body: "The person who quotes your job is the person who does it and the person who explains it afterwards. No service advisor in the middle translating badly.",
  },
  {
    icon: CircleDollarSign,
    title: "You see the price before you commit",
    body: "Prices are on the site. Where a figure depends on which engine your car has we say so, confirm it for your car, and you're free to walk away at that point owing nothing.",
    to: "/legal/pricing" as const,
    linkLabel: "How our pricing works",
  },
  {
    icon: ClipboardCheck,
    title: "Findings come with measurements",
    body: "Pad thickness in millimetres, tread depth, photos. Green, amber or red, with the reason attached, so you decide rather than being told.",
    to: "/checks" as const,
    linkLabel: "See how we report findings",
  },
  {
    icon: MessageSquare,
    title: "If it can wait, we say it can wait",
    body: "And if it's fine, we say it's fine. We'd rather tell you that and see you again next year than sell you a job you didn't need and never hear from you.",
  },
];

export function TrustPanel() {
  return (
    <section aria-labelledby="trust-heading">
      <h2 id="trust-heading" className="text-3xl md:text-[2.5rem]">
        Why people call us back
      </h2>
      <p className="lede mt-4">
        We're a small operation looking after families, their kids' first cars and the odd
        enthusiast. That only works if you'd recommend us, so the whole thing is built around being
        worth recommending.
      </p>

      {/* Four promises on hairlines, not four boxes: they are statements to
          read, not objects to click. */}
      <div className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
        {REASONS.map((reason) => (
          <article key={reason.title} className="border-t border-border pt-7">
            <reason.icon className="size-5 text-brass-ink" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="mt-4 text-xl">{reason.title}</h3>
            <p className="mt-2.5 max-w-lg leading-relaxed text-muted-foreground">{reason.body}</p>
            {reason.to && (
              <Link
                to={reason.to}
                className="mt-4 inline-block text-sm font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent"
              >
                {reason.linkLabel}
              </Link>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
