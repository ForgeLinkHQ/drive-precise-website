import { createContext, useContext } from "react";
import type { CustomerAction, CustomerSnapshot } from "@/lib/account/contract";

export interface AccountState {
  snapshot: CustomerSnapshot | null;
  signedIn: boolean;
  ready: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  /** Run one action; resolves to its result, and refreshes the account from the response. */
  run: <T extends Record<string, unknown> = Record<string, unknown>>(
    action: CustomerAction,
  ) => Promise<T>;
}

export const AccountContext = createContext<AccountState | null>(null);

export function useAccount(): AccountState {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside <AccountProvider>.");
  return value;
}

export { messageOf } from "@/lib/account/client";
