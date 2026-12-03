import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/components/account/use-account";
import { dayLabel } from "@/lib/account/booking";

export const Route = createFileRoute("/account/bookings/")({ component: Bookings });

/** Every visit, past and future, and every quote. */
function Bookings() {
  const { snapshot } = useAccount();
  if (!snapshot) return null;
  const open = snapshot.bookings.filter((b) => !["completed", "cancelled"].includes(b.status));
  const past = snapshot.bookings.filter((b) => ["completed", "cancelled"].includes(b.status));
  const car = (id: string | null) => snapshot.vehicles.find((v) => v.id === id)?.registration ?? "";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Bookings</h2>
        <Button asChild>
          <Link to="/book">Book a visit</Link>
        </Button>
      </div>
      {snapshot.quotes.length ? (
        <section>
          <h3 className="font-display text-lg font-semibold">Quotes</h3>
          <ul className="mt-3 space-y-2">
            {snapshot.quotes.map((q) => (
              <li key={q.id}>
                <Link
                  to="/account/quotes/$quoteId"
                  params={{ quoteId: q.id }}
                  className="flex flex-wrap justify-between gap-2 rounded-md border border-border p-3 text-sm hover:bg-secondary"
                >
                  <span className="font-medium">
                    Quote {q.reference} · {car(q.vehicleId)}
                  </span>
                  <span className="text-muted-foreground">
                    {q.canDecide ? "Waiting for you" : q.status.replace("_", " ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <List
        title="Upcoming"
        rows={open}
        car={car}
        empty="Nothing booked. Use “Book a visit” — we come to you."
      />
      <List title="Past" rows={past} car={car} empty="No past visits yet." />
    </div>
  );
}

function List({
  title,
  rows,
  car,
  empty,
}: {
  title: string;
  rows: NonNullable<ReturnType<typeof useAccount>["snapshot"]>["bookings"];
  car: (id: string | null) => string;
  empty: string;
}) {
  return (
    <section>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((b) => (
            <li key={b.id}>
              <Link
                to="/account/bookings/$bookingId"
                params={{ bookingId: b.id }}
                className="block rounded-md border border-border p-3 hover:bg-secondary"
              >
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium">{b.statusLabel}</span>
                  <span className="text-muted-foreground">
                    {b.date
                      ? `${dayLabel(b.date, true)} ${b.slot ?? ""}`
                      : b.requestedDate
                        ? `asked for ${dayLabel(b.requestedDate)} ${b.requestedSlot ?? ""}`
                        : ""}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {car(b.vehicleId)} · {b.work}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
