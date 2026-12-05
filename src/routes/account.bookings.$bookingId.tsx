import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { RegPlate } from "@/components/site/reg-plate";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { messageOf, useAccount } from "@/components/account/use-account";
import { dayLabel } from "@/lib/account/booking";

export const Route = createFileRoute("/account/bookings/$bookingId")({ component: Booking });

const STEPS = ["requested", "confirmed", "on_the_way", "in_progress", "completed"] as const;

function Booking() {
  const { bookingId } = Route.useParams();
  const { snapshot, run } = useAccount();
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const booking = snapshot?.bookings.find((b) => b.id === bookingId);
  if (!snapshot) return null;
  if (!booking)
    return (
      <p className="text-muted-foreground">
        That booking isn't on your account.{" "}
        <Link className="underline" to="/account/bookings">
          Back to bookings
        </Link>
      </p>
    );
  const car = snapshot.vehicles.find((v) => v.id === booking.vehicleId);
  const step = STEPS.indexOf(
    booking.status === "awaiting_date" ? "requested" : (booking.status as (typeof STEPS)[number]),
  );

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {car ? <RegPlate registration={car.registration} size="md" /> : null}
        <span className="rounded-md border border-border bg-secondary px-3 py-1.5 font-mono text-sm">
          {booking.reference}
        </span>
      </div>
      <h2 className="text-2xl">{booking.statusLabel}</h2>
      {booking.status === "on_the_way" ? (
        <p className="rounded-md border border-accent/40 bg-accent-wash p-3 text-lg font-medium">
          {snapshot.business.mechanicName.split(" ")[0]} is on the way
          {booking.etaMinutes ? ` — about ${booking.etaMinutes} minutes` : ""}.
        </p>
      ) : null}
      {booking.status !== "cancelled" ? (
        <ol className="flex flex-wrap gap-2 text-xs" aria-label="Progress">
          {["Requested", "Confirmed", "On the way", "Working", "Done"].map((label, index) => (
            <li
              key={label}
              className={`rounded-full px-3 py-1 ${index <= step ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}
              aria-current={index === step ? "step" : undefined}
            >
              {label}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{booking.cancellationReason}</p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="font-medium">Work</dt>
        <dd>{booking.work}</dd>
        <dt className="font-medium">When</dt>
        <dd>
          {booking.date
            ? `${dayLabel(booking.date, true)}${booking.slot ? `, from ${booking.slot}` : ""}`
            : booking.requestedDate
              ? `You asked for ${dayLabel(booking.requestedDate, true)}${booking.requestedSlot ? ` at ${booking.requestedSlot}` : ""} — we'll confirm`
              : "To agree"}
        </dd>
        {booking.address ? (
          <>
            <dt className="font-medium">Where</dt>
            <dd>
              {booking.address} {booking.postcode}
            </dd>
          </>
        ) : null}
        {booking.notes ? (
          <>
            <dt className="font-medium">Your notes</dt>
            <dd>{booking.notes}</dd>
          </>
        ) : null}
      </dl>
      {booking.reportIds.length || booking.quoteIds.length ? (
        <div className="flex flex-wrap gap-3">
          {booking.reportIds.map((id) => (
            <Button key={id} asChild variant="outline" size="sm">
              <Link to="/account/reports/$reportId" params={{ reportId: id }}>
                Read the report
              </Link>
            </Button>
          ))}
          {booking.quoteIds.map((id) => (
            <Button key={id} asChild size="sm">
              <Link to="/account/quotes/$quoteId" params={{ quoteId: id }}>
                See the quote
              </Link>
            </Button>
          ))}
        </div>
      ) : null}
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}
      {booking.canCancel ? (
        confirming ? (
          <form
            className="space-y-2 rounded-lg border border-border p-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await run({
                  action: "booking.cancel",
                  id: booking.id,
                  reason: reason || undefined,
                });
                setMessage("Cancelled. We've let Drive Precise know.");
                setConfirming(false);
              } catch (err) {
                setMessage(messageOf(err));
              }
            }}
          >
            <label className="block text-sm">
              Why are you cancelling? (optional)
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" variant="outline" size="sm">
                Cancel this visit
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
            Cancel or change
          </Button>
        )
      ) : null}
      <div>
        <WhatsAppButton context={`booking ${booking.reference ?? ""}`} source="account-booking" />
      </div>
    </div>
  );
}
