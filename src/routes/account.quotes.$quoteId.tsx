import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { messageOf, useAccount } from "@/components/account/use-account";
import { usePublicSnapshot } from "@/lib/account/client";
import { dayLabel, gbp } from "@/lib/account/booking";

export const Route = createFileRoute("/account/quotes/$quoteId")({ component: Quote });

/**
 * Approve all of it, or just the lines you want, and pick a date.
 * Nothing here is a total of anything unpriced: every line on a sent quote
 * carries a real price, because the console refuses to send one that doesn't.
 */
function Quote() {
  const { quoteId } = Route.useParams();
  const { snapshot, run } = useAccount();
  const open = usePublicSnapshot();
  const quote = snapshot?.quotes.find((q) => q.id === quoteId);
  const [decisions, setDecisions] = useState<Record<string, "approved" | "declined">>({});
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (quote && !quote.lines.some((l) => l.decision !== "pending")) {
      setDecisions(Object.fromEntries(quote.lines.map((l) => [l.id, "approved" as const])));
    }
  }, [quote?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- seed once per quote
  useEffect(() => {
    if (quote?.canDecide) void run({ action: "quote.view", id: quote.id }).catch(() => undefined);
  }, [quote?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- mark seen once

  const approvedTotal = useMemo(
    () =>
      quote
        ? quote.lines.reduce(
            (sum, l) =>
              sum +
              ((quote.canDecide ? decisions[l.id] : l.decision) === "approved" ? l.lineTotal : 0),
            0,
          )
        : 0,
    [quote, decisions],
  );
  if (!snapshot) return null;
  if (!quote)
    return (
      <p className="text-muted-foreground">
        That quote isn't on your account.{" "}
        <Link className="underline" to="/account/bookings">
          Back to bookings
        </Link>
      </p>
    );
  const car = snapshot.vehicles.find((v) => v.id === quote.vehicleId);
  const day = open.data?.availability.find((d) => d.date === date);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="eyebrow">Quote {quote.reference}</p>
        <h2 className="mt-2 text-2xl">
          {car
            ? `${car.registration} · ${[car.make, car.model].filter(Boolean).join(" ")}`
            : "Your quote"}
        </h2>
        {quote.message ? (
          <p className="mt-3 whitespace-pre-line text-muted-foreground">{quote.message}</p>
        ) : null}
        {quote.reportId ? (
          <p className="mt-2 text-sm">
            <Link
              className="underline"
              to="/account/reports/$reportId"
              params={{ reportId: quote.reportId }}
            >
              Read the report this came from
            </Link>
          </p>
        ) : null}
      </div>

      <ul className="space-y-3">
        {quote.lines.map((line) => {
          const decision = quote.canDecide ? (decisions[line.id] ?? "pending") : line.decision;
          return (
            <li
              key={line.id}
              className={`rounded-lg border p-4 ${decision === "approved" ? "border-accent bg-accent-wash" : decision === "declined" ? "border-border opacity-70" : "border-border"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium">{line.description}</div>
                  <div
                    className={`text-xs font-medium ${line.priority === "urgent" ? "text-status-action" : "text-muted-foreground"}`}
                  >
                    {line.priorityLabel}
                  </div>
                  {line.detail ? (
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {line.detail}
                    </p>
                  ) : null}
                </div>
                <div className="text-right font-medium">
                  {gbp(line.lineTotal)}
                  {line.quantity !== 1 ? (
                    <div className="text-xs text-muted-foreground">
                      {line.quantity} × {gbp(line.unitPrice)}
                    </div>
                  ) : null}
                </div>
              </div>
              {quote.canDecide ? (
                <div
                  className="mt-3 flex gap-2"
                  role="radiogroup"
                  aria-label={`${line.description}: approve or decline`}
                >
                  <Button
                    type="button"
                    size="sm"
                    variant={decision === "approved" ? "accent" : "outline"}
                    role="radio"
                    aria-checked={decision === "approved"}
                    onClick={() => setDecisions({ ...decisions, [line.id]: "approved" })}
                  >
                    <Check className="size-4" aria-hidden="true" /> Yes, do it
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={decision === "declined" ? "primary" : "outline"}
                    role="radio"
                    aria-checked={decision === "declined"}
                    onClick={() => setDecisions({ ...decisions, [line.id]: "declined" })}
                  >
                    <X className="size-4" aria-hidden="true" /> Not now
                  </Button>
                </div>
              ) : (
                <div className="mt-2 text-sm">
                  {decision === "approved"
                    ? "Approved"
                    : decision === "declined"
                      ? "Declined"
                      : "Not decided"}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm text-muted-foreground">Quote total {gbp(quote.total)}</span>
        <span className="text-lg">
          You're approving <strong>{gbp(approvedTotal)}</strong>
        </span>
      </div>

      {quote.canDecide ? (
        <form
          className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-card"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMessage(null);
            try {
              const result = await run<{ status: string }>({
                action: "quote.decide",
                id: quote.id,
                decisions,
                date: date || null,
                slot: slot || null,
              });
              setMessage(
                result.status === "declined"
                  ? "Thanks — we've noted you don't want this done for now."
                  : date
                    ? "Thanks — we'll confirm the date shortly."
                    : "Thanks — we'll be in touch to agree a date.",
              );
            } catch (err) {
              setMessage(messageOf(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div>
            <h3 className="font-display text-lg font-semibold">When suits you?</h3>
            <p className="text-sm text-muted-foreground">
              Optional — pick a day and we'll confirm it, or leave it and we'll get in touch.
            </p>
          </div>
          {open.data ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Day"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSlot("");
                }}
                className="min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
              >
                <option value="">No date yet</option>
                {open.data.availability
                  .filter((d) => d.slots.some((s) => s.available))
                  .map((d) => (
                    <option key={d.date} value={d.date}>
                      {dayLabel(d.date)}
                    </option>
                  ))}
              </select>
              <select
                aria-label="Start time"
                value={slot}
                disabled={!day}
                onChange={(e) => setSlot(e.target.value)}
                className="min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
              >
                <option value="">Time</option>
                {day?.slots
                  .filter((s) => s.available)
                  .map((s) => (
                    <option key={s.time} value={s.time}>
                      {s.time}
                    </option>
                  ))}
              </select>
            </div>
          ) : null}
          <Button
            type="submit"
            size="lg"
            disabled={
              busy || Object.keys(decisions).length === 0 || Boolean(date) !== Boolean(slot)
            }
          >
            Send my decision
          </Button>
          {quote.validUntil ? (
            <p className="text-xs text-muted-foreground">
              Prices held until {dayLabel(quote.validUntil, true)}.
            </p>
          ) : null}
        </form>
      ) : null}
      {message ? (
        <p role="status" className="rounded-md border border-border p-3 text-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
