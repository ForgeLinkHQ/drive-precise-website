import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { messageOf, useAccount } from "@/components/account/use-account";
import { signOut } from "@/lib/account/client";

export const Route = createFileRoute("/account/settings")({ component: Settings });

const LEADS = [60, 30, 14, 7, 3, 1, 0];

/** Your details, how we remind you, and leaving. */
function Settings() {
  const { snapshot, run } = useAccount();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  if (!snapshot) return null;
  const { account, preferences } = snapshot;

  const attempt = async (fn: () => Promise<unknown>, done = "Saved.") => {
    try {
      await fn();
      setMessage(done);
    } catch (e) {
      setMessage(messageOf(e));
    }
  };

  return (
    <div className="grid max-w-3xl gap-6">
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}
      <form
        className="grid gap-3 rounded-lg border border-border bg-card p-5 shadow-card sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void attempt(() =>
            run({
              action: "profile.update",
              name: String(form.get("name")),
              phone: String(form.get("phone")) || null,
              address: String(form.get("address")) || null,
              postcode: String(form.get("postcode")) || null,
            }),
          );
        }}
      >
        <h2 className="font-display text-lg font-semibold sm:col-span-2">Your details</h2>
        <label className="text-sm">
          Name
          <input
            name="name"
            defaultValue={account.name}
            autoComplete="name"
            className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
          />
        </label>
        <label className="text-sm">
          Mobile
          <input
            name="phone"
            defaultValue={account.phone ?? ""}
            autoComplete="tel"
            inputMode="tel"
            className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Usual address for visits
          <input
            name="address"
            defaultValue={account.address ?? ""}
            autoComplete="street-address"
            className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5"
          />
        </label>
        <label className="text-sm">
          Postcode
          <input
            name="postcode"
            defaultValue={account.postcode ?? ""}
            autoComplete="postal-code"
            className="mt-1 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5 uppercase"
          />
        </label>
        <div className="flex items-end">
          <Button type="submit" size="sm">
            Save details
          </Button>
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">Signed in as {account.email}.</p>
      </form>

      <section className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="font-display text-lg font-semibold">Reminders and messages</h2>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            defaultChecked={preferences.emailEnabled}
            onChange={(e) =>
              void attempt(() =>
                run({ action: "preferences.update", patch: { emailEnabled: e.target.checked } }),
              )
            }
          />{" "}
          Email me reminders and booking updates
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            defaultChecked={preferences.pushEnabled}
            onChange={(e) =>
              void attempt(() =>
                run({ action: "preferences.update", patch: { pushEnabled: e.target.checked } }),
              )
            }
          />{" "}
          Notifications in the Drive Precise app
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            defaultChecked={preferences.marketingOptIn}
            onChange={(e) =>
              void attempt(() =>
                run({ action: "preferences.update", patch: { marketingOptIn: e.target.checked } }),
              )
            }
          />{" "}
          Tell me about Car Club offers (you can stop any time)
        </label>
        <fieldset>
          <legend className="text-sm">
            Remind me before MOT, tax, insurance and servicing are due
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {LEADS.map((days) => {
              const on = preferences.reminderLeadDays.includes(days);
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={on}
                  className={`min-h-11 rounded-full border px-4 text-sm ${on ? "border-accent bg-accent-wash" : "border-border"}`}
                  onClick={() => {
                    const next = on
                      ? preferences.reminderLeadDays.filter((d) => d !== days)
                      : [...preferences.reminderLeadDays, days];
                    void attempt(() =>
                      run({ action: "preferences.update", patch: { reminderLeadDays: next } }),
                    );
                  }}
                >
                  {days === 0 ? "On the day" : days === 1 ? "1 day" : `${days} days`}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <section className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="font-display text-lg font-semibold">Delete your account</h2>
        <p className="text-sm text-muted-foreground">
          Removes your sign-in, cars, reminders and Car Club points from the app and this site.
          Records of work we've done and invoices are kept, as the law requires for our accounts.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            if (!window.confirm("Delete your account? This can't be undone.")) return;
            try {
              await run({ action: "account.delete" });
              await signOut();
              await navigate({ to: "/" });
            } catch (e) {
              setMessage(messageOf(e));
            }
          }}
        >
          Delete my account
        </Button>
      </section>
    </div>
  );
}
