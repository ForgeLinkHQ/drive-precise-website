import { useState } from "react";
import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AccountProvider } from "@/components/account/account-context";
import { messageOf, useAccount } from "@/components/account/use-account";
import { SignIn } from "@/components/account/sign-in";
import { accountsEnabled } from "@/lib/account/core";
import { signOut } from "@/lib/account/client";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/account")({
  head: () =>
    pageMeta({
      title: "Your account | Drive Precise",
      description: "Your cars, bookings, quotes, reports and Car Club.",
      path: "/account",
      noIndex: true,
    }),
  component: AccountLayout,
});

const TABS = [
  { to: "/account", label: "Overview", exact: true },
  { to: "/account/cars", label: "Cars" },
  { to: "/account/bookings", label: "Bookings" },
  { to: "/account/club", label: "Car Club" },
  { to: "/account/settings", label: "Settings" },
] as const;

function AccountLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1 pb-mobile-bar">
        <AccountProvider>
          <AccountShell />
        </AccountProvider>
      </main>
      <SiteFooter />
    </div>
  );
}

function AccountShell() {
  const { ready, signedIn, snapshot, error, refresh } = useAccount();
  const location = useLocation();

  if (!accountsEnabled()) {
    return (
      <div className="shell max-w-xl py-14">
        <h1 className="text-3xl">Accounts are on their way</h1>
        <p className="mt-3 text-muted-foreground">
          Online accounts aren't switched on yet. Message us and we'll sort whatever you need.
        </p>
        <div className="mt-6">
          <WhatsAppButton context="my booking" source="account-unavailable" />
        </div>
      </div>
    );
  }
  if (!ready)
    return (
      <div className="shell py-14">
        <h1 className="text-3xl">Your account</h1>
        <p className="mt-3 text-muted-foreground" role="status">
          Checking your sign-in…
        </p>
      </div>
    );
  if (!signedIn)
    return (
      <div className="shell py-14">
        <h1 className="mb-6 text-3xl">Your account</h1>
        <SignIn returnTo={location.href} />
      </div>
    );
  if (!snapshot) {
    return (
      <div className="shell py-14" role="status">
        <h1 className="mb-3 text-3xl">Your account</h1>
        {error ? (
          <>
            <p className="text-muted-foreground">{error}</p>
            <Button className="mt-4" onClick={() => void refresh()}>
              Try again
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground">Loading your account…</p>
        )}
      </div>
    );
  }
  if (snapshot.account.needsName)
    return (
      <div className="shell py-14">
        <h1 className="mb-6 text-3xl">Welcome</h1>
        <NameStep />
      </div>
    );

  return (
    <div className="shell py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-2 text-3xl">Hello, {snapshot.account.name.split(" ")[0]}</h1>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
      <nav aria-label="Account" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={{ exact: "exact" in tab ? tab.exact : false }}
            className="whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-sm font-medium text-muted-foreground hover:text-foreground"
            activeProps={{ className: "!border-accent !text-foreground" }}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}

function NameStep() {
  const { run } = useAccount();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="max-w-md rounded-lg border border-border bg-card p-6 shadow-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await run({ action: "profile.update", name });
        } catch (err) {
          setError(messageOf(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-display text-lg font-semibold">What should we call you?</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        So the person who turns up knows who to ask for.
      </p>
      <Field label="Your name" error={error ?? undefined} required>
        {(props) => (
          <input
            {...props}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5 text-base"
          />
        )}
      </Field>
      <Button type="submit" className="mt-4" disabled={busy || name.trim().length < 2}>
        Continue
      </Button>
    </form>
  );
}
