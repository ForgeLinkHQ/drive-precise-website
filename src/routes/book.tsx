import { useMemo, useState } from "react";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { AlertTriangle, CalendarCheck, Check } from "lucide-react";

import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { PageHeader } from "@/components/site/page-header";
import { RegPlate } from "@/components/site/reg-plate";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { Button } from "@/components/ui/button";
import { AccountProvider } from "@/components/account/account-context";
import { messageOf, useAccount } from "@/components/account/use-account";
import { SignIn } from "@/components/account/sign-in";
import { accountsEnabled } from "@/lib/account/core";
import { usePublicSnapshot } from "@/lib/account/client";
import { dayLabel, gbp, newRequestKey } from "@/lib/account/booking";
import { checkCoverage } from "@/lib/business";
import { trackEvent } from "@/lib/analytics";
import { pageMeta } from "@/lib/seo";
import { useCatalogue } from "@/lib/service-catalog";
import { CATEGORY_ORDER, type Service } from "@/lib/services";
import { cn } from "@/lib/utils";

interface BookSearch {
  service?: string;
  car?: string;
  /** The website enquiry this booking follows, so the two become one job. */
  enquiry?: string;
}

export const Route = createFileRoute("/book")({
  validateSearch: (search: Record<string, unknown>): BookSearch => ({
    service: typeof search.service === "string" ? search.service : undefined,
    car: typeof search.car === "string" ? search.car : undefined,
    enquiry:
      typeof search.enquiry === "string" && /^DP-\d{4,8}$/.test(search.enquiry)
        ? search.enquiry
        : undefined,
  }),
  head: () =>
    pageMeta({
      title: "Book a visit | Drive Precise",
      description:
        "Choose the work, the day and the time. We come to you across Surrey and Hampshire.",
      path: "/book",
    }),
  component: BookPage,
});

/**
 * Online booking, against the same diary the Control Centre runs.
 *
 * `/quote` is still the door for work whose price depends on the car. This
 * page books a visit: the customer picks the work, where the car will be, and
 * a day and start time from what is actually free. A single confirmed
 * fixed-price service books itself; anything else is a request Brandon
 * confirms — the page says which before it is sent (§20).
 *
 * It needs an account, because a booking belongs to someone: the same account
 * as the app, so the visit, its report and any quote follow them there.
 */
function BookPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1 pb-mobile-bar">
        <PageHeader
          eyebrow="Book online"
          title="Book a visit"
          intro="Pick the work, tell us where the car is, and choose a day. For anything where the price depends on your car, build a quote instead and we'll come back to you with a firm number."
        />
        <div className="shell py-10 lg:py-14">
          {accountsEnabled() ? (
            <AccountProvider>
              <BookingGate />
            </AccountProvider>
          ) : (
            <BookingNotAvailable />
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function BookingGate() {
  const { ready, signedIn, snapshot, error, refresh } = useAccount();
  const location = useLocation();
  if (!ready)
    return (
      <p className="text-muted-foreground" role="status">
        Checking your sign-in…
      </p>
    );
  if (!signedIn)
    return (
      <SignIn
        returnTo={location.href}
        intro="Sign in to book — it takes a moment, and the same account works in the Drive Precise app, where you'll see your booking, report and any quote."
      />
    );
  if (!snapshot)
    return error ? (
      <div>
        <p className="text-muted-foreground">{error}</p>
        <Button className="mt-4" onClick={() => void refresh()}>
          Try again
        </Button>
      </div>
    ) : (
      <p className="text-muted-foreground" role="status">
        Loading…
      </p>
    );
  return <BookingForm />;
}

function priceLabel(service: Service): string {
  if (service.pricing === "quote" || service.priceGbp === undefined) return "Priced for your car";
  return `${service.pricing === "from" ? "From " : ""}${gbp(service.priceGbp)}${service.priceConfirmed ? "" : " (indicative)"}`;
}

function BookingForm() {
  const { snapshot, run } = useAccount();
  const search = Route.useSearch();
  const { services } = useCatalogue();
  const open = usePublicSnapshot();
  const offered = useMemo(
    () => services.filter((s) => s.active && !s.addOnOnly && CATEGORY_ORDER.includes(s.category)),
    [services],
  );

  const [vehicleId, setVehicleId] = useState(search.car ?? snapshot?.vehicles[0]?.id ?? "");
  const [chosen, setChosen] = useState<string[]>(search.service ? [search.service] : []);
  const [adding, setAdding] = useState("");
  const [work, setWork] = useState("");
  const [address, setAddress] = useState(snapshot?.account.address ?? "");
  const [postcode, setPostcode] = useState(snapshot?.account.postcode ?? "");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [key] = useState(newRequestKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ bookingId: string; confirmed: boolean } | null>(null);
  if (!snapshot) return null;

  const coverage = postcode.trim() ? checkCoverage(postcode) : null;
  const picked = chosen
    .map((id) => offered.find((s) => s.id === id))
    .filter((s): s is Service => Boolean(s));
  const selfBooks =
    picked.length === 1 &&
    picked[0].selfBookable === true &&
    picked[0].pricing === "fixed" &&
    picked[0].priceConfirmed;
  const day = open.data?.availability.find((d) => d.date === date);
  const car = snapshot.vehicles.find((v) => v.id === vehicleId);

  if (done) {
    return (
      <div className="max-w-xl rounded-lg border border-border bg-card p-6 shadow-card">
        <span className="inline-flex size-10 items-center justify-center rounded-full bg-status-good-wash text-status-good">
          <Check className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-2xl">{done.confirmed ? "You're booked in" : "Request sent"}</h2>
        <p className="mt-2 text-muted-foreground">
          {done.confirmed
            ? `${dayLabel(date, true)} from ${slot}. We'll message you when we're on the way.`
            : `You asked for ${dayLabel(date, true)} from ${slot}. We'll confirm shortly — usually the same working day.`}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/account/bookings/$bookingId" params={{ bookingId: done.bookingId }}>
              View your booking
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/account">Your account</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (snapshot.vehicles.length === 0) {
    return (
      <div className="max-w-xl rounded-lg border border-border bg-card p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold">First, add your car</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We look it up with the DVLA so we bring the right parts.
        </p>
        <Button asChild className="mt-4">
          <Link to="/account/cars">Add a car</Link>
        </Button>
      </div>
    );
  }

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      trackEvent("booking_started", { meta: { services: chosen.join(",") } });
      const result = await run<{ bookingId: string; confirmed?: boolean }>({
        action: "booking.request",
        vehicleId,
        services: chosen,
        work: work || undefined,
        date,
        slot,
        address,
        postcode,
        idempotencyKey: key,
        enquiryReference: search.enquiry ?? null,
      });
      setDone({ bookingId: result.bookingId, confirmed: Boolean(result.confirmed) });
    } catch (e) {
      setError(messageOf(e));
      trackEvent("booking_unavailable", { meta: { reason: messageOf(e).slice(0, 60) } });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="grid max-w-3xl gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="font-display text-lg font-semibold">1. Which car?</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Car">
          {snapshot.vehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={vehicleId === v.id}
              onClick={() => setVehicleId(v.id)}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-md border px-3 py-2 text-sm",
                vehicleId === v.id ? "border-accent bg-accent-wash" : "border-border",
              )}
            >
              <RegPlate registration={v.registration} size="xs" /> {v.nickname ?? v.make}
            </button>
          ))}
          <Link
            to="/account/cars"
            className="flex min-h-11 items-center px-3 text-sm underline underline-offset-4"
          >
            Add another car
          </Link>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="font-display text-lg font-semibold">2. What needs doing?</h2>
        <ul className="mt-3 space-y-2">
          {picked.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
            >
              <span>
                <span className="font-medium">{s.name}</span> · {priceLabel(s)}
              </span>
              <button
                type="button"
                className="underline"
                onClick={() => setChosen(chosen.filter((id) => id !== s.id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <select
            aria-label="Add a service"
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            className="min-h-11 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="">Add a service…</option>
            {CATEGORY_ORDER.map((category) => (
              <optgroup key={category} label={category.replace(/-/g, " ")}>
                {offered
                  .filter((s) => s.category === category && !chosen.includes(s.id))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {priceLabel(s)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            disabled={!adding}
            onClick={() => {
              setChosen([...chosen, adding]);
              setAdding("");
            }}
          >
            Add
          </Button>
        </div>
        <label className="mt-4 block text-sm">
          Anything else we should know? (symptoms, warning lights, parts you've bought)
          <textarea
            value={work}
            onChange={(e) => setWork(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
          />
        </label>
        {picked.length ? (
          <p
            className={cn(
              "mt-3 rounded-md px-3 py-2 text-sm",
              selfBooks ? "bg-status-good-wash" : "bg-secondary",
            )}
          >
            {selfBooks
              ? "This one has a confirmed fixed price, so it books straight in."
              : "We'll confirm the day and the price for your exact car before anything is booked."}
          </p>
        ) : null}
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="font-display text-lg font-semibold">3. Where will the car be?</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr]">
          <label className="text-sm">
            Address
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              autoComplete="street-address"
              required
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Postcode
            <input
              value={postcode}
              onChange={(e) => setPostcode(e.target.value.toUpperCase())}
              autoComplete="postal-code"
              required
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 uppercase"
            />
          </label>
        </div>
        {coverage?.status === "outside" ? (
          <div
            role="status"
            className="mt-3 rounded-md border border-status-monitor/50 bg-status-monitor-wash px-3 py-2 text-sm"
          >
            That's outside the area we normally cover, so we can't take it online — but ask anyway.{" "}
            <span className="mt-2 block">
              <WhatsAppButton
                context="a job outside your usual area"
                source="book-outside-area"
                size="sm"
              />
            </span>
          </div>
        ) : coverage?.status === "extended" ? (
          <p className="mt-2 text-sm text-muted-foreground">
            We cover you, a little further out — we may suggest days when we're nearby.
          </p>
        ) : null}
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <CalendarCheck className="size-5 text-accent" aria-hidden="true" /> 4. When?
        </h2>
        {open.error ? (
          <p className="mt-2 text-sm">{open.error}</p>
        ) : !open.data ? (
          <p className="mt-2 text-sm text-muted-foreground" role="status">
            Loading the diary…
          </p>
        ) : (
          <>
            <div
              className="mt-3 flex gap-2 overflow-x-auto pb-2"
              role="radiogroup"
              aria-label="Day"
            >
              {open.data.availability
                .filter((d) => d.slots.some((s) => s.available))
                .map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    role="radio"
                    aria-checked={date === d.date}
                    onClick={() => {
                      setDate(d.date);
                      setSlot("");
                    }}
                    className={cn(
                      "min-h-14 shrink-0 rounded-md border px-3 py-2 text-sm",
                      date === d.date
                        ? "border-accent bg-accent-wash font-medium"
                        : "border-border",
                    )}
                  >
                    {dayLabel(d.date)}
                  </button>
                ))}
            </div>
            {day ? (
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Start time">
                {day.slots.map((s) => (
                  <button
                    key={s.time}
                    type="button"
                    role="radio"
                    aria-checked={slot === s.time}
                    disabled={!s.available}
                    onClick={() => setSlot(s.time)}
                    className={cn(
                      "min-h-11 rounded-md border px-4 text-sm disabled:opacity-40",
                      slot === s.time
                        ? "border-accent bg-accent-wash font-medium"
                        : "border-border",
                    )}
                  >
                    {s.time}
                    {s.available ? "" : " · taken"}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        )}
      </section>

      {error ? (
        <p
          role="alert"
          className="rounded-md border border-status-monitor/50 bg-status-monitor-wash px-4 py-3 text-sm"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          size="lg"
          disabled={
            busy ||
            !car ||
            (chosen.length === 0 && !work.trim()) ||
            !address.trim() ||
            !postcode.trim() ||
            coverage?.status === "outside" ||
            !date ||
            !slot
          }
        >
          {busy ? "Sending…" : selfBooks ? "Book it" : "Send request"}
        </Button>
        <Link to="/quote" className="text-sm underline underline-offset-4">
          Not sure what it needs? Build a quote instead
        </Link>
      </div>
    </form>
  );
}

/** Accounts are switched off on this deployment: the quote builder and WhatsApp still work. */
function BookingNotAvailable() {
  return (
    <div className="max-w-xl rounded-lg border border-border bg-card p-6 shadow-card">
      <AlertTriangle className="size-6 text-accent" aria-hidden="true" />
      <h2 className="mt-4 font-display text-lg font-semibold">
        Online booking isn't available right now
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Build your request and we'll confirm a firm price and a date with you directly. It usually
        takes us less than a working day.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/quote">Build your quote</Link>
        </Button>
        <WhatsAppButton context="booking a job" source="book-unconfigured" />
      </div>
    </div>
  );
}
