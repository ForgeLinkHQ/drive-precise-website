import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Award, Copy, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { messageOf, useAccount } from "@/components/account/use-account";
import { dayLabel } from "@/lib/account/booking";
import { inviteLink, referralFromSearch } from "@/lib/account/referral";

export const Route = createFileRoute("/account/club")({
  validateSearch: referralFromSearch,
  component: Club,
});

/** Drive Precise Car Club: points per visit, a referral code to share, and offers. */
function Club() {
  const { snapshot, run } = useAccount();
  const { ref } = Route.useSearch();
  const [code, setCode] = useState(ref ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!snapshot) return null;
  const { club, business } = snapshot;

  const attempt = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      setMessage(done);
    } catch (e) {
      setMessage(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  if (!club.member) {
    return (
      <div className="max-w-xl space-y-4">
        <Award className="size-8 text-accent" aria-hidden="true" />
        <h2 className="text-2xl">Drive Precise Car Club</h2>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>{business.club.pointsPerVisit} points every time we finish a visit.</li>
          <li>
            Share your code: when a friend's first visit is done you get{" "}
            {business.club.referrerPoints} points and they get {business.club.refereePoints}.
          </li>
          <li>
            Silver at {business.club.silverAt} lifetime points, Gold at {business.club.goldAt}.
            Spending points never drops your tier.
          </li>
          <li>Members-only offers, which you can choose to hear about.</li>
        </ul>
        {club.enabled ? (
          <form
            className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-card"
            onSubmit={(e) => {
              e.preventDefault();
              void attempt(
                () => run({ action: "club.join", referralCode: code.trim() || null }),
                "Welcome to the Car Club.",
              );
            }}
          >
            <label className="block text-sm">
              Referral code from a friend (optional)
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5 font-mono uppercase"
              />
            </label>
            <Button type="submit" disabled={busy}>
              Join — it's free
            </Button>
          </form>
        ) : (
          <p className="text-sm">The club isn't taking new members right now.</p>
        )}
        {message ? (
          <p role="status" className="text-sm">
            {message}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="text-sm text-muted-foreground">Points to spend</div>
          <div className="font-display text-4xl font-semibold">{club.balance}</div>
        </div>
        <div className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="text-sm text-muted-foreground">Tier</div>
          <div className="font-display text-4xl font-semibold">{club.tierLabel}</div>
          {club.nextTier ? (
            <div className="text-xs text-muted-foreground">
              {club.nextTier.pointsToGo} lifetime points to{" "}
              {club.nextTier.tier === "gold" ? "Gold" : "Silver"}
            </div>
          ) : null}
        </div>
        <div className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="text-sm text-muted-foreground">Your referral code</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-2xl font-semibold">{club.referralCode}</span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Copy referral code"
              onClick={() => {
                void navigator.clipboard?.writeText(club.referralCode ?? "");
                setMessage("Code copied.");
              }}
            >
              <Copy className="size-4" />
            </Button>
          </div>
          <button
            type="button"
            className="mt-1 text-sm underline"
            onClick={() => {
              const link = inviteLink(window.location.origin, club.referralCode ?? "");
              void navigator.clipboard?.writeText(link);
              setMessage("Invite link copied — your friend's code fills itself in.");
            }}
          >
            Copy invite link
          </button>
          <div className="text-xs text-muted-foreground">
            {club.referrals.joined} joined · {club.referrals.rewarded} rewarded
          </div>
        </div>
      </div>
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}

      <section>
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Gift className="size-5 text-accent" aria-hidden="true" /> Offers
        </h2>
        {club.offers.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No offers running right now.</p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {club.offers.map((o) => (
              <li key={o.id} className="rounded-lg border border-border bg-card p-4 shadow-card">
                <div className="font-medium">{o.title}</div>
                <p className="mt-1 text-sm text-muted-foreground">{o.body}</p>
                <div className="mt-2 text-xs text-muted-foreground">
                  {o.pointsCost ? `${o.pointsCost} points` : "Free for members"}
                  {o.endsOn ? ` · ends ${dayLabel(o.endsOn, true)}` : ""}
                </div>
                {o.terms ? <p className="mt-1 text-xs text-muted-foreground">{o.terms}</p> : null}
                {o.canRedeem ? (
                  <Button
                    className="mt-3"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void attempt(async () => {
                        const r = await run<{ code: string }>({
                          action: "club.redeem",
                          offerId: o.id,
                        });
                        setMessage(`Your code is ${r.code} — show it when we visit.`);
                      }, "")
                    }
                  >
                    Redeem
                  </Button>
                ) : (
                  <p className="mt-3 text-xs">{o.reason}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {club.redemptions.length ? (
        <section>
          <h2 className="font-display text-lg font-semibold">Your codes</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {club.redemptions.map((r) => (
              <li key={r.id} className="rounded-md border border-border p-3">
                <span className="font-mono font-semibold">{r.code}</span> · {r.offerTitle} ·{" "}
                {r.status === "issued" ? "ready to use" : r.status}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="font-display text-lg font-semibold">Points history</h2>
        {club.ledger.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Points appear here after your next completed visit.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border text-sm">
            {club.ledger.map((e, i) => (
              <li key={i} className="flex justify-between gap-2 px-4 py-2">
                <span>
                  {e.label}
                  {e.note && e.note !== e.label ? ` — ${e.note}` : ""}
                </span>
                <span className={e.points > 0 ? "text-status-good" : ""}>
                  {e.points > 0 ? "+" : ""}
                  {e.points}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
