import { useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { RegPlate } from "@/components/site/reg-plate";
import { messageOf, useAccount } from "@/components/account/use-account";
import { dayLabel, dueLabel } from "@/lib/account/booking";
import type { CustomerVehicle } from "@/lib/account/contract";

export const Route = createFileRoute("/account/cars/$carId")({ component: Car });

const TONE = {
  overdue: "border-status-action bg-status-action-wash",
  soon: "border-status-monitor bg-status-monitor-wash",
  ok: "border-border",
  unknown: "border-dashed border-border",
} as const;
type Patch = Extract<
  Parameters<ReturnType<typeof useAccount>["run"]>[0],
  { action: "vehicle.update" }
>["patch"];

function Car() {
  const { carId } = Route.useParams();
  const { snapshot, run } = useAccount();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  const car = snapshot?.vehicles.find((v) => v.id === carId);
  if (!snapshot) return null;
  if (!car)
    return (
      <p className="text-muted-foreground">
        That car isn't on your account.{" "}
        <Link className="underline" to="/account/cars">
          Back to your cars
        </Link>
      </p>
    );

  const save = async (patch: Patch) => {
    try {
      await run({ action: "vehicle.update", id: car.id, patch });
      setMessage("Saved.");
    } catch (e) {
      setMessage(messageOf(e));
    }
  };
  const bookings = snapshot.bookings.filter((b) => b.vehicleId === car.id);
  const reports = snapshot.reports.filter((r) => r.vehicleId === car.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-4">
        <RegPlate registration={car.registration} size="md" />
        <div>
          <h2 className="text-2xl">
            {car.nickname ?? [car.make, car.model].filter(Boolean).join(" ")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {[
              car.colour,
              car.fuel,
              car.year,
              car.estimatedMileage
                ? `about ${car.estimatedMileage.toLocaleString("en-GB")} miles`
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}
      {car.recallStatus ? (
        <p className="rounded-md border border-status-action bg-status-action-wash p-3 text-sm">
          <strong>Outstanding manufacturer recall.</strong> Recall work is done free by a franchised
          dealer — contact one with your registration.
        </p>
      ) : null}

      <section>
        <h3 className="font-display text-lg font-semibold">What's due</h3>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {car.due.map((d) => (
            <li key={d.key} className={`rounded-lg border p-4 ${TONE[d.status]}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium">{d.title}</div>
                  <div className="text-sm">
                    {d.dueDate
                      ? `${dayLabel(d.dueDate, true)} · ${dueLabel(d.daysLeft)}`
                      : dueLabel(null)}
                  </div>
                  <div className="text-xs text-muted-foreground">{d.basis}</div>
                </div>
                {d.bookServices.length ? (
                  <Button asChild size="sm">
                    <Link to="/book" search={{ service: d.bookServices[0], car: car.id }}>
                      Book
                    </Link>
                  </Button>
                ) : null}
              </div>
              {d.kind === "custom" ? (
                <div className="mt-3 flex gap-3 text-sm">
                  <button
                    className="underline"
                    onClick={() =>
                      void run({ action: "reminder.done", id: d.key.split(":")[2] }).catch((e) =>
                        setMessage(messageOf(e)),
                      )
                    }
                  >
                    Done
                  </button>
                  <button
                    className="underline"
                    onClick={() =>
                      void run({ action: "reminder.delete", id: d.key.split(":")[2] }).catch((e) =>
                        setMessage(messageOf(e)),
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <DateCard label="MOT expiry" value={car.motDue} onSave={(v) => save({ motDue: v })} />
        <DateCard label="Road tax due" value={car.taxDue} onSave={(v) => save({ taxDue: v })} />
        <DateCard
          label="Insurance renewal"
          value={car.insuranceDue}
          onSave={(v) => save({ insuranceDue: v })}
          extra={
            <TextInline label="Insurer" value={car.insurer} onSave={(v) => save({ insurer: v })} />
          }
        />
        <DateCard
          label="Last service"
          value={car.lastServiceDate}
          onSave={(v) => save({ lastServiceDate: v })}
          extra={
            <TextInline
              label="Mileage at that service"
              value={car.lastServiceMileage?.toString() ?? null}
              numeric
              onSave={(v) => save({ lastServiceMileage: v ? Number(v) : null })}
            />
          }
        />
        <Card title="Service schedule">
          <TextInline
            label="Every (months)"
            value={car.serviceIntervalMonths?.toString() ?? null}
            numeric
            placeholder="12"
            onSave={(v) => save({ serviceIntervalMonths: v ? Number(v) : null })}
          />
          <TextInline
            label="Or every (miles)"
            value={car.serviceIntervalMiles?.toString() ?? null}
            numeric
            placeholder="10000"
            onSave={(v) => save({ serviceIntervalMiles: v ? Number(v) : null })}
          />
        </Card>
        <Card title="Mileage">
          <TextInline
            label="Odometer today"
            value={car.mileage?.toString() ?? null}
            numeric
            onSave={(v) => save({ mileage: v ? Number(v) : null })}
          />
          <TextInline
            label="Miles a year"
            value={car.annualMileage?.toString() ?? null}
            numeric
            placeholder={`${car.milesPerYear} (${car.milesPerYearBasis === "mot" ? "from MOT history" : "estimate"})`}
            onSave={(v) => save({ annualMileage: v ? Number(v) : null })}
          />
        </Card>
        <Card title="About this car">
          <TextInline label="Nickname" value={car.nickname} onSave={(v) => save({ nickname: v })} />
          <TextInline
            label="Who drives it"
            value={car.driverName}
            onSave={(v) => save({ driverName: v })}
          />
          {!car.model ? (
            <TextInline label="Model" value={car.model} onSave={(v) => save({ model: v })} />
          ) : null}
        </Card>
        <ReminderCard car={car} onError={setMessage} />
      </section>

      {car.advisories.length ? (
        <section>
          <h3 className="font-display text-lg font-semibold">Advised by Drive Precise</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {car.advisories.map((a) => (
              <li key={a.id} className="rounded-md border border-border p-3">
                <span className="font-medium">
                  {a.priority === "urgent" ? "Needs attention now" : "Worth watching"}
                </span>{" "}
                · {a.description}{" "}
                <span className="text-muted-foreground">({dayLabel(a.foundOn, true)})</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {reports.length || bookings.length ? (
        <section>
          <h3 className="font-display text-lg font-semibold">History</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {reports.map((r) => (
              <li key={r.id}>
                <Link
                  className="underline"
                  to="/account/reports/$reportId"
                  params={{ reportId: r.id }}
                >
                  {r.title}
                </Link>{" "}
                {r.completedAt ? `· ${dayLabel(r.completedAt.slice(0, 10), true)}` : ""}
              </li>
            ))}
            {bookings.map((b) => (
              <li key={b.id}>
                <Link
                  className="underline"
                  to="/account/bookings/$bookingId"
                  params={{ bookingId: b.id }}
                >
                  {b.work}
                </Link>{" "}
                · {b.statusLabel}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {car.motHistory.length ? (
        <section>
          <h3 className="font-display text-lg font-semibold">MOT history</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {car.motHistory.slice(0, 8).map((t) => (
              <li key={`${t.date}-${t.odometer}`} className="rounded-md border border-border p-3">
                <span
                  className={
                    t.result === "pass"
                      ? "font-medium text-status-good"
                      : "font-medium text-status-action"
                  }
                >
                  {t.result === "pass" ? "Pass" : "Fail"}
                </span>{" "}
                · {dayLabel(t.date, true)}
                {t.odometer ? ` · ${t.odometer.toLocaleString("en-GB")} miles` : ""}
                {t.failures.length ? (
                  <ul className="mt-1 list-disc pl-5">
                    {t.failures.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                ) : null}
                {t.advisories.length ? (
                  <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                    {t.advisories.map((a) => (
                      <li key={a}>Advisory: {a}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void run({ action: "vehicle.refresh", id: car.id })
              .then(() => setMessage("Updated from the DVLA and DVSA."))
              .catch((e) => setMessage(messageOf(e)))
          }
        >
          Refresh from DVLA
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            if (
              !window.confirm(
                `Remove ${car.registration} from your account? Your history with us is kept.`,
              )
            )
              return;
            try {
              await run({ action: "vehicle.remove", id: car.id });
              await navigate({ to: "/account/cars" });
            } catch (e) {
              setMessage(messageOf(e));
            }
          }}
        >
          Remove this car
        </Button>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="font-medium">{title}</div>
      {children}
    </div>
  );
}

function DateCard({
  label,
  value,
  onSave,
  extra,
}: {
  label: string;
  value: string | null;
  onSave: (v: string | null) => Promise<void>;
  extra?: ReactNode;
}) {
  return (
    <Card title={label}>
      <label className="block text-sm">
        <span className="sr-only">{label}</span>
        <input
          type="date"
          defaultValue={value ?? ""}
          onBlur={(e) => {
            const v = e.target.value || null;
            if (v !== value) void onSave(v);
          }}
          className="w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
        />
      </label>
      {extra}
    </Card>
  );
}

function TextInline({
  label,
  value,
  onSave,
  numeric,
  placeholder,
}: {
  label: string;
  value: string | null;
  onSave: (v: string | null) => Promise<void>;
  numeric?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted-foreground">{label}</span>
      <input
        inputMode={numeric ? "numeric" : undefined}
        defaultValue={value ?? ""}
        placeholder={placeholder}
        onBlur={(e) => {
          const v =
            (numeric ? e.target.value.replace(/[^\d]/g, "") : e.target.value).trim() || null;
          if (v !== value) void onSave(v);
        }}
        className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
      />
    </label>
  );
}

function ReminderCard({ car, onError }: { car: CustomerVehicle; onError: (m: string) => void }) {
  const { run } = useAccount();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [repeat, setRepeat] = useState("");
  return (
    <Card title="Add your own reminder">
      <form
        className="space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await run({
              action: "reminder.add",
              vehicleId: car.id,
              title,
              dueDate: date,
              repeatMonths: repeat ? Number(repeat) : null,
            });
            setTitle("");
            setDate("");
            setRepeat("");
          } catch (err) {
            onError(messageOf(err));
          }
        }}
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Warranty ends, breakdown cover"
          aria-label="Reminder"
          className="w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5 text-sm"
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Due date"
            className="flex-1 min-h-12 rounded-md border border-input bg-background px-4 py-2.5 text-sm"
          />
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            aria-label="Repeats"
            className="rounded-md border border-border bg-background px-2 py-2 text-sm"
          >
            <option value="">Once</option>
            <option value="12">Yearly</option>
            <option value="6">6 months</option>
            <option value="3">3 months</option>
          </select>
        </div>
        <Button type="submit" size="sm" disabled={!title.trim() || !date}>
          Add reminder
        </Button>
      </form>
    </Card>
  );
}
