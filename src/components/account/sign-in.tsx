import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { sendCode, signInWith, verifyCode } from "@/lib/account/client";
import { messageOf } from "./use-account";

/**
 * Sign in or create an account in one step: an email gets a six-digit code,
 * or Google / Apple. The same account works in the Drive Precise app.
 */
export function SignIn({ returnTo, intro }: { returnTo: string; intro?: string }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attempt = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md rounded-lg border border-border bg-card p-6 shadow-card">
      <Mail className="size-6 text-accent" aria-hidden="true" />
      <h2 className="mt-4 font-display text-lg font-semibold">
        {sent ? "Enter your code" : "Sign in or create an account"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {sent
          ? `We've emailed a six-digit code to ${email}.`
          : (intro ??
            "Your cars, bookings, quotes and reports in one place — the same account as the Drive Precise app. No password to remember.")}
      </p>
      {!sent ? (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            void attempt(async () => {
              await sendCode(email);
              setSent(true);
            });
          }}
        >
          <Field label="Email" required>
            {(props) => (
              <input
                {...props}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5 text-base"
              />
            )}
          </Field>
          <Button type="submit" block className="mt-4" disabled={busy || !email.includes("@")}>
            Email me a code
          </Button>
        </form>
      ) : (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            void attempt(() => verifyCode(email, code));
          }}
        >
          <Field label="Six-digit code" required>
            {(props) => (
              <input
                {...props}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="mt-2 w-full min-h-12 rounded-md border border-input bg-background px-4 py-2.5 text-center font-mono text-2xl tracking-[0.4em]"
              />
            )}
          </Field>
          <Button type="submit" block className="mt-4" disabled={busy || code.length !== 6}>
            Sign in
          </Button>
          <button
            type="button"
            className="mt-3 text-sm underline underline-offset-4"
            onClick={() => {
              setSent(false);
              setCode("");
            }}
          >
            Use a different email
          </button>
        </form>
      )}
      {!sent ? (
        <div className="mt-5 grid gap-2 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            block
            disabled={busy}
            onClick={() => void attempt(() => signInWith("apple", returnTo))}
          >
            Continue with Apple
          </Button>
          <Button
            type="button"
            variant="outline"
            block
            disabled={busy}
            onClick={() => void attempt(() => signInWith("google", returnTo))}
          >
            Continue with Google
          </Button>
        </div>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-status-monitor/50 bg-status-monitor-wash px-3 py-2 text-sm"
        >
          {error}
        </p>
      ) : null}
      <p className="mt-4 text-xs text-muted-foreground">
        By signing in you agree to the{" "}
        <a className="underline" href="/legal/terms">
          terms
        </a>
        . We use your details to run your bookings — see our{" "}
        <a className="underline" href="/legal/privacy">
          privacy notice
        </a>
        .
      </p>
    </div>
  );
}
