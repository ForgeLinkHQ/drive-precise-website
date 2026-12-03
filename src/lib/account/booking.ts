import type { Service } from "../services";

/**
 * Can this basket be booked without a conversation?
 *
 * Every branch stops a specific bad booking:
 *   - one service only: a visit is booked for one piece of work at a known price;
 *   - a service, not a package: a package is several jobs wearing one name;
 *   - `fixed` pricing, on the line and in the catalogue (§20): `from` and
 *     `quote` are starting points, never a contractual offer;
 *   - a price a person has confirmed: a placeholder must never become a booking;
 *   - marked "books itself" in the Control Centre's price list.
 * Everything else is a request the owner confirms.
 */
export function selfBookableService(
  items: ReadonlyArray<{ kind: string; id: string; pricing: string }>,
  services: Service[],
): string | null {
  if (items.length !== 1) return null;
  const [item] = items;
  if (item.kind !== "service" || item.pricing !== "fixed") return null;
  const service = services.find((s) => s.id === item.id);
  if (!service) return null;
  if (service.pricing !== "fixed" || !service.priceConfirmed || !service.selfBookable) return null;
  return service.id;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Wed 10 Dec" from an ISO date, without time zones getting involved. */
export function dayLabel(iso: string, withYear = false): string {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
}

/** "in 3 days", "today", "5 days overdue". */
export function dueLabel(daysLeft: number | null): string {
  if (daysLeft === null) return "Date needed";
  if (daysLeft === 0) return "Due today";
  if (daysLeft === 1) return "Due tomorrow";
  if (daysLeft < 0) return `${-daysLeft} day${daysLeft === -1 ? "" : "s"} overdue`;
  if (daysLeft <= 60) return `Due in ${daysLeft} days`;
  return `Due ${Math.round(daysLeft / 30.4)} months from now`;
}

export function gbp(amount: number): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);
}

/** A key per booking attempt, so a double tap or a retry books once. */
export function newRequestKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
