import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { RegPlate, RegPlateInput } from "@/components/site/reg-plate";
import { messageOf, useAccount } from "@/components/account/use-account";
import { dueLabel } from "@/lib/account/booking";

export const Route = createFileRoute("/account/cars/")({ component: Cars });

const TONE = {
  overdue: "text-status-action",
  soon: "text-status-monitor",
  ok: "text-status-good",
  unknown: "text-muted-foreground",
} as const;

/** Every car on the account — the household's too — with what each needs next. */
function Cars() {
  const { snapshot, run } = useAccount();
  const navigate = useNavigate();
  const [registration, setRegistration] = useState("");
  const [manual, setManual] = useState<{ make: string; model: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!snapshot) return null;

  const add = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await run<{ vehicleId: string }>({
        action: "vehicle.add",
        registration,
        manual: manual ?? undefined,
      });
      setRegistration("");
      setManual(null);
      await navigate({ to: "/account/cars/$carId", params: { carId: result.vehicleId } });
    } catch (e) {
      const message = messageOf(e);
      setError(message);
      // With the registers unreachable the customer can still type the make in.
      if (/make/i.test(message)) setManual({ make: "", model: "" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <ul className="grid gap-4 md:grid-cols-2">
        {snapshot.vehicles.map((v) => {
          const next = v.due
            .filter((d) => d.action !== "none")
            .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999))[0];
          return (
            <li key={v.id}>
              <Link
                to="/account/cars/$carId"
                params={{ carId: v.id }}
                className="block rounded-lg border border-border bg-card p-5 shadow-card hover:shadow-lift"
              >
                <RegPlate registration={v.registration} size="md" />
                <div className="mt-3 font-medium">
                  {v.nickname ?? [v.make, v.model].filter(Boolean).join(" ")}
                </div>
                <div className="text-sm text-muted-foreground">
                  {[v.colour, v.fuel, v.year].filter(Boolean).join(" · ")}
                  {v.driverName ? ` · driven by ${v.driverName}` : ""}
                </div>
                {next ? (
                  <div className={`mt-3 text-sm font-medium ${TONE[next.status]}`}>
                    {next.title}: {dueLabel(next.daysLeft)}
                  </div>
                ) : null}
                {v.recallStatus ? (
                  <div className="mt-2 text-sm font-medium text-status-action">
                    Outstanding manufacturer recall — contact a franchised dealer.
                  </div>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>

      <form
        className="max-w-md rounded-lg border border-border bg-card p-6 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <h2 className="font-display text-lg font-semibold">Add a car</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Yours or anyone's in the household. We fetch the details and MOT history from the DVLA and
          DVSA.
        </p>
        <div className="mt-4">
          <RegPlateInput value={registration} onChange={setRegistration} label="Registration" />
        </div>
        {manual ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Make" required>
              {(props) => (
                <input
                  {...props}
                  value={manual.make}
                  onChange={(e) => setManual({ ...manual, make: e.target.value })}
                  className="mt-2 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
                />
              )}
            </Field>
            <Field label="Model">
              {(props) => (
                <input
                  {...props}
                  value={manual.model}
                  onChange={(e) => setManual({ ...manual, model: e.target.value })}
                  className="mt-2 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
                />
              )}
            </Field>
          </div>
        ) : null}
        <Button
          type="submit"
          className="mt-4"
          disabled={busy || registration.replace(/\s/g, "").length < 2}
        >
          {busy ? "Looking it up…" : "Add car"}
        </Button>
        {error ? (
          <p role="alert" className="mt-3 text-sm">
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}
