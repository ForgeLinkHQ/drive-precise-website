import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, ClipboardCheck, FileText, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RegPlate } from "@/components/site/reg-plate";
import { useAccount } from "@/components/account/use-account";
import { dayLabel, dueLabel, gbp } from "@/lib/account/booking";

export const Route = createFileRoute("/account/")({ component: Overview });

/** At a glance: what needs doing, what is booked, what is waiting for a decision. */
function Overview() {
  const { snapshot } = useAccount();
  if (!snapshot) return null;
  const due = snapshot.vehicles
    .flatMap((v) =>
      v.due
        .filter((d) => d.status === "overdue" || d.status === "soon")
        .map((d) => ({ ...d, vehicle: v })),
    )
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0));
  const upcoming = snapshot.bookings.filter((b) =>
    ["requested", "awaiting_date", "confirmed", "on_the_way", "in_progress"].includes(b.status),
  );
  const quotes = snapshot.quotes.filter((q) => q.canDecide);
  const reports = snapshot.reports.slice(0, 3);
  const { business } = snapshot;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <CalendarClock className="size-5 text-accent" aria-hidden="true" /> Coming up
        </h2>
        {due.length === 0 && upcoming.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {snapshot.vehicles.length
              ? "Nothing due in the next month. We'll remind you."
              : "Add a car and we'll keep track of its MOT, tax, insurance and servicing."}
          </p>
        ) : null}
        <ul className="mt-3 space-y-3">
          {upcoming.map((b) => (
            <li key={b.id}>
              <Link
                to="/account/bookings/$bookingId"
                params={{ bookingId: b.id }}
                className="block rounded-md border border-border p-3 hover:bg-secondary"
              >
                <div className="text-sm font-medium">
                  {b.statusLabel}
                  {b.date
                    ? ` · ${dayLabel(b.date)} ${b.slot ?? ""}`
                    : b.requestedDate
                      ? ` · asked for ${dayLabel(b.requestedDate)} ${b.requestedSlot ?? ""}`
                      : ""}
                </div>
                <div className="text-sm text-muted-foreground">{b.work}</div>
              </Link>
            </li>
          ))}
          {due.map((d) => (
            <li
              key={d.key}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
            >
              <div>
                <div className="text-sm font-medium">
                  {d.title} · {dueLabel(d.daysLeft)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {d.vehicle.registration} {d.vehicle.make} {d.vehicle.model ?? ""}
                </div>
              </div>
              {d.bookServices.length ? (
                <Button asChild size="sm">
                  <Link to="/book" search={{ service: d.bookServices[0], car: d.vehicle.id }}>
                    Book
                  </Link>
                </Button>
              ) : (
                <Button asChild size="sm" variant="outline">
                  <Link to="/account/cars/$carId" params={{ carId: d.vehicle.id }}>
                    {d.action === "set" ? "Add date" : "View"}
                  </Link>
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <FileText className="size-5 text-accent" aria-hidden="true" /> Waiting for you
        </h2>
        {quotes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No quotes waiting.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {quotes.map((q) => (
              <li key={q.id}>
                <Link
                  to="/account/quotes/$quoteId"
                  params={{ quoteId: q.id }}
                  className="block rounded-md border border-accent/40 bg-accent-wash p-3"
                >
                  <div className="text-sm font-medium">
                    Quote {q.reference} · {gbp(q.total)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {q.lines.length} item{q.lines.length === 1 ? "" : "s"} · approve all or just
                    what you want
                    {q.validUntil ? ` · valid until ${dayLabel(q.validUntil, true)}` : ""}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <ClipboardCheck className="size-5 text-accent" aria-hidden="true" /> Reports
        </h2>
        {reports.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Service sheets, inspections and health checks appear here after a visit.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {reports.map((r) => {
              const car = snapshot.vehicles.find((v) => v.id === r.vehicleId);
              return (
                <li key={r.id}>
                  <Link
                    to="/account/reports/$reportId"
                    params={{ reportId: r.id }}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 hover:bg-secondary"
                  >
                    <span className="text-sm">
                      <span className="font-medium">{r.title}</span>
                      {car ? ` · ${car.registration}` : ""}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {r.score !== null ? `${r.score}/100 · ` : ""}
                      {r.urgent ? `${r.urgent} urgent · ` : ""}
                      {r.advise ? `${r.advise} to watch · ` : ""}
                      {r.completedAt ? dayLabel(r.completedAt.slice(0, 10), true) : ""}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Wrench className="size-5 text-accent" aria-hidden="true" /> Your cars
        </h2>
        <ul className="mt-3 space-y-2">
          {snapshot.vehicles.map((v) => (
            <li key={v.id}>
              <Link
                to="/account/cars/$carId"
                params={{ carId: v.id }}
                className="flex items-center gap-3 rounded-md border border-border p-3 hover:bg-secondary"
              >
                <RegPlate registration={v.registration} size="xs" />
                <span className="text-sm">
                  {v.nickname ?? [v.make, v.model].filter(Boolean).join(" ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link to="/account/cars">Add a car</Link>
        </Button>
        {business.appStoreUrl || business.playStoreUrl ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Reminders on your phone: get the app on{" "}
            {business.appStoreUrl ? (
              <a className="underline" href={business.appStoreUrl}>
                the App Store
              </a>
            ) : null}
            {business.appStoreUrl && business.playStoreUrl ? " or " : ""}
            {business.playStoreUrl ? (
              <a className="underline" href={business.playStoreUrl}>
                Google Play
              </a>
            ) : null}{" "}
            — same account.
          </p>
        ) : null}
      </section>
    </div>
  );
}
