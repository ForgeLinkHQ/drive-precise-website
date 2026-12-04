import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  CUSTOMER_API_VERSION,
  type CustomerAction,
  type CustomerReport,
  type CustomerSnapshot,
  type PublicSnapshot,
} from "./contract";
import { coreAuthConfig, safeReturnPath } from "./core";

/**
 * The customer side of the Control Centre, in the browser.
 *
 * Sign-in: a six-digit email code, or Google / Apple. The session lives in
 * this browser's storage under its own key, apart from this site's database.
 */

let client: SupabaseClient | null = null;

export function coreAuth(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (client) return client;
  const config = coreAuthConfig();
  if (!config) return null;
  client = createClient(config.url, config.key, {
    auth: {
      storageKey: "dp-core-auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  });
  return client;
}

export class AccountError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** An action's error as a sentence for the person who pressed the button. */
export function messageOf(error: unknown): string {
  if (error instanceof AccountError) return error.message;
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

async function readJson(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    code?: string;
  } | null;
  if (!response.ok || !body?.ok)
    throw new AccountError(
      response.status,
      body?.code ?? "error",
      body?.error ?? "Something went wrong. Please try again.",
    );
  return body as Record<string, unknown>;
}

export async function fetchPublic(signal?: AbortSignal): Promise<PublicSnapshot> {
  const body = await readJson(
    await fetch("/api/core/public", { signal, headers: { accept: "application/json" } }),
  );
  const snapshot = body.public as PublicSnapshot;
  if (snapshot.version !== CUSTOMER_API_VERSION)
    throw new AccountError(409, "version", "This page is out of date. Refresh to continue.");
  return snapshot;
}

export async function fetchSharedReport(token: string): Promise<CustomerReport> {
  const body = await readJson(await fetch(`/api/core/public?report=${encodeURIComponent(token)}`));
  return body.report as CustomerReport;
}

async function token(): Promise<string> {
  const auth = coreAuth();
  if (!auth) throw new AccountError(503, "accounts_off", "Accounts are not available right now.");
  const { data } = await auth.auth.getSession();
  if (!data.session) throw new AccountError(401, "signed_out", "Sign in to continue.");
  return data.session.access_token;
}

export async function fetchAccount(): Promise<CustomerSnapshot> {
  const body = await readJson(
    await fetch("/api/core/account", {
      headers: { authorization: `Bearer ${await token()}`, accept: "application/json" },
    }),
  );
  return body.snapshot as CustomerSnapshot;
}

export async function fetchReport(id: string): Promise<CustomerReport> {
  const body = await readJson(
    await fetch(`/api/core/account?report=${encodeURIComponent(id)}`, {
      headers: { authorization: `Bearer ${await token()}` },
    }),
  );
  return body.report as CustomerReport;
}

export async function act<T extends Record<string, unknown> = Record<string, unknown>>(
  action: CustomerAction,
): Promise<{ result: T; snapshot: CustomerSnapshot | null }> {
  const body = await readJson(
    await fetch("/api/core/account", {
      method: "POST",
      headers: { authorization: `Bearer ${await token()}`, "content-type": "application/json" },
      body: JSON.stringify(action),
    }),
  );
  return {
    result: (body.result ?? {}) as T,
    snapshot: (body.snapshot as CustomerSnapshot | undefined) ?? null,
  };
}

/* ── Sign-in ─────────────────────────────────────────────────────────────── */

export async function sendCode(email: string): Promise<void> {
  const auth = coreAuth();
  if (!auth) throw new AccountError(503, "accounts_off", "Accounts are not available right now.");
  const { error } = await auth.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true },
  });
  if (error) throw new AccountError(400, "otp", error.message);
}

export async function verifyCode(email: string, code: string): Promise<void> {
  const auth = coreAuth();
  if (!auth) throw new AccountError(503, "accounts_off", "Accounts are not available right now.");
  const { error } = await auth.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.replace(/\D/g, ""),
    type: "email",
  });
  if (error)
    throw new AccountError(400, "otp", "That code didn't work. Check it, or send a new one.");
}

export async function signInWith(provider: "google" | "apple", returnTo: string): Promise<void> {
  const auth = coreAuth();
  if (!auth) throw new AccountError(503, "accounts_off", "Accounts are not available right now.");
  const { error } = await auth.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${window.location.origin}${safeReturnPath(returnTo)}` },
  });
  if (error) throw new AccountError(400, "oauth", error.message);
}

export async function signOut(): Promise<void> {
  await coreAuth()?.auth.signOut();
}

/* ── React ───────────────────────────────────────────────────────────────── */

const listeners = new Set<() => void>();
let current: { session: Session | null; ready: boolean } = { session: null, ready: false };
let started = false;

function start() {
  if (started) return;
  started = true;
  const auth = coreAuth();
  if (!auth) {
    current = { session: null, ready: true };
    listeners.forEach((l) => l());
    return;
  }
  void auth.auth.getSession().then(({ data }) => {
    current = { session: data.session, ready: true };
    listeners.forEach((l) => l());
  });
  auth.auth.onAuthStateChange((_event, session) => {
    current = { session, ready: true };
    listeners.forEach((l) => l());
  });
}

const SERVER = { session: null, ready: false };

/** The signed-in session, or null; `ready` is false until the browser has checked. */
export function useCoreSession(): { session: Session | null; ready: boolean } {
  const state = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => current,
    () => SERVER,
  );
  useEffect(() => start(), []);
  return state;
}

/** The public snapshot (business, price list, open dates), loaded once per page. */
export function usePublicSnapshot(): { data: PublicSnapshot | null; error: string | null } {
  const [state, setState] = useState<{ data: PublicSnapshot | null; error: string | null }>({
    data: null,
    error: null,
  });
  useEffect(() => {
    const controller = new AbortController();
    fetchPublic(controller.signal)
      .then((data) => setState({ data, error: null }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState({ data: null, error: error instanceof Error ? error.message : "Unavailable" });
      });
    return () => controller.abort();
  }, []);
  return state;
}
