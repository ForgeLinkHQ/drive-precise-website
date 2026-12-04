import { useCallback, useEffect, useState, type ReactNode } from "react";
import { act, fetchAccount, useCoreSession } from "@/lib/account/client";
import type { CustomerAction, CustomerSnapshot } from "@/lib/account/contract";
import { AccountContext } from "./use-account";

const ACCOUNT_REFRESH_MS = 60_000;

export function AccountProvider({ children }: { children: ReactNode }) {
  const { session, ready } = useCoreSession();
  const [snapshot, setSnapshot] = useState<CustomerSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setSnapshot(await fetchAccount());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your account could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) void refresh();
    else setSnapshot(null);
  }, [session, refresh]);

  // Drive Precise confirms, moves and sets "on the way" from the Control Centre, so an open
  // page picks those up: when the tab comes back into view, and every minute while it is in view.
  useEffect(() => {
    if (!session) return;
    const quiet = () => {
      void fetchAccount()
        .then((next) => setSnapshot(next))
        .catch(() => undefined);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") quiet();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") quiet();
    }, ACCOUNT_REFRESH_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [session]);

  const run = useCallback(
    async <T extends Record<string, unknown>>(action: CustomerAction): Promise<T> => {
      const { result, snapshot: next } = await act<T>(action);
      if (next) setSnapshot(next);
      return result;
    },
    [],
  );

  return (
    <AccountContext.Provider
      value={{ snapshot, signedIn: Boolean(session), ready, loading, error, refresh, run }}
    >
      {children}
    </AccountContext.Provider>
  );
}
