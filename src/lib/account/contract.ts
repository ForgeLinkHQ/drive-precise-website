/**
 * The Control Centre's customer API contract — a copy of
 * budget-accounting-forgelink/src/lib/customer/contract.ts. The Control Centre
 * is the system of record for accounts, cars, bookings, quotes, reports and the
 * Car Club; this site and the app are two windows onto it.
 *
 * CUSTOMER_API_VERSION must match. `src/test/account.test.ts` pins it.
 */
export const CUSTOMER_API_VERSION = 1;

export type DueKind = "mot" | "tax" | "insurance" | "service" | "custom";
export type DueStatus = "overdue" | "soon" | "ok" | "unknown";
export interface DueItem {
  key: string;
  vehicleId: string;
  kind: DueKind;
  title: string;
  dueDate: string | null;
  daysLeft: number | null;
  status: DueStatus;
  basis: string;
  action: "book" | "renew" | "set" | "none";
  bookServices: string[];
}

export interface PublicBusiness {
  tradingName: string;
  legalName: string;
  companyNumber: string | null;
  descriptor: string;
  mechanicName: string;
  mechanicBio: string;
  phoneE164: string;
  phoneDisplay: string;
  contactEmail: string;
  websiteUrl: string;
  appStoreUrl: string | null;
  playStoreUrl: string | null;
  coverage: string[];
  club: {
    enabled: boolean;
    pointsPerVisit: number;
    referrerPoints: number;
    refereePoints: number;
    silverAt: number;
    goldAt: number;
  };
}

export interface CoreService {
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  pricingType: "fixed" | "from" | "quote";
  priceGbp: number | null;
  priceSuffix: string | null;
  priceConfirmed: boolean;
  durationMinutes: number | null;
  selfBookable: boolean;
}

export interface DayAvailability {
  date: string;
  slots: Array<{ time: string; available: boolean }>;
}

export interface PublicSnapshot {
  version: number;
  today: string;
  business: PublicBusiness;
  services: CoreService[];
  availability: DayAvailability[];
}

export interface MotTest {
  date: string;
  odometer: number | null;
  result: string;
  expiry: string | null;
  advisories: string[];
  failures: string[];
}

export interface CustomerVehicle {
  id: string;
  registration: string;
  make: string | null;
  model: string | null;
  colour: string | null;
  fuel: string | null;
  year: number | null;
  nickname: string | null;
  driverName: string | null;
  firstRegistered: string | null;
  motDue: string | null;
  taxDue: string | null;
  taxStatus: string | null;
  insuranceDue: string | null;
  insurer: string | null;
  serviceIntervalMonths: number | null;
  serviceIntervalMiles: number | null;
  lastServiceDate: string | null;
  lastServiceMileage: number | null;
  mileage: number | null;
  mileageRecordedOn: string | null;
  annualMileage: number | null;
  estimatedMileage: number | null;
  milesPerYear: number;
  milesPerYearBasis: "customer" | "mot" | "default";
  recallStatus: string | null;
  lookupAt: string | null;
  motHistory: MotTest[];
  reminders: Array<{
    id: string;
    title: string;
    dueDate: string;
    repeatMonths: number | null;
    notes: string | null;
  }>;
  due: DueItem[];
  advisories: Array<{
    id: string;
    description: string;
    priority: string;
    status: string;
    foundOn: string;
  }>;
}

export type BookingStatus =
  | "requested"
  | "awaiting_date"
  | "confirmed"
  | "on_the_way"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface CustomerBooking {
  id: string;
  reference: string | null;
  vehicleId: string | null;
  status: BookingStatus;
  statusLabel: string;
  date: string | null;
  slot: string | null;
  requestedDate: string | null;
  requestedSlot: string | null;
  services: string[];
  work: string;
  address: string | null;
  postcode: string | null;
  notes: string | null;
  etaMinutes: number | null;
  cancellationReason: string | null;
  canCancel: boolean;
  createdAt: string;
  quoteIds: string[];
  reportIds: string[];
}

export type QuoteStatus =
  "draft" | "sent" | "approved" | "part_approved" | "declined" | "expired" | "withdrawn";
export type LineDecision = "pending" | "approved" | "declined";

export interface CustomerQuote {
  id: string;
  reference: string;
  status: QuoteStatus;
  vehicleId: string | null;
  jobId: string | null;
  reportId: string | null;
  message: string | null;
  validUntil: string | null;
  sentAt: string | null;
  decidedAt: string | null;
  canDecide: boolean;
  lines: Array<{
    id: string;
    description: string;
    detail: string | null;
    priority: "urgent" | "advised" | "optional";
    priorityLabel: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    decision: LineDecision;
  }>;
  total: number;
  approvedTotal: number;
  requestedDate: string | null;
  requestedSlot: string | null;
}

export type ItemResult =
  | "ok"
  | "advise"
  | "urgent"
  | "excellent"
  | "good"
  | "fair"
  | "poor"
  | "not_fitted"
  | "not_checked";
export interface ReportPhoto {
  id: string;
  url: string;
  caption: string | null;
}

export interface CustomerReport {
  id: string;
  title: string;
  kind: "service" | "inspection" | "check";
  ratingScale: "tick" | "condition";
  showScore: boolean;
  score: number | null;
  mileage: number | null;
  vehicle: { id: string | null; registration: string | null; description: string | null };
  completedAt: string | null;
  mechanic: { name: string; bio: string };
  business: { tradingName: string; legalName: string; phoneDisplay: string; websiteUrl: string };
  disclaimer: string;
  summary: string | null;
  sections: Array<{
    section: string;
    items: Array<{
      id: string;
      label: string;
      result: ItemResult | null;
      resultLabel: string;
      reading: number | null;
      unit: string | null;
      note: string | null;
      severity: "urgent" | "advise" | null;
      photos: ReportPhoto[];
    }>;
  }>;
  photos: ReportPhoto[];
  findings: Array<{ label: string; section: string; severity: "urgent" | "advise"; text: string }>;
  counts: {
    total: number;
    good: number;
    advise: number;
    urgent: number;
    notFitted: number;
    notChecked: number;
  };
  definitions: Array<{ result: ItemResult; meaning: string }>;
  quoteId: string | null;
}

export interface CustomerReportSummary {
  id: string;
  title: string;
  kind: "service" | "inspection" | "check";
  vehicleId: string | null;
  completedAt: string | null;
  score: number | null;
  urgent: number;
  advise: number;
}

export type Tier = "member" | "silver" | "gold";
export interface ClubState {
  enabled: boolean;
  member: boolean;
  referralCode: string | null;
  balance: number;
  lifetime: number;
  tier: Tier;
  tierLabel: string;
  nextTier: { tier: Tier; pointsToGo: number } | null;
  ledger: Array<{
    points: number;
    reason: string;
    label: string;
    note: string | null;
    createdAt: string;
  }>;
  offers: Array<{
    id: string;
    title: string;
    body: string;
    terms: string | null;
    pointsCost: number | null;
    minTier: Tier;
    endsOn: string | null;
    canRedeem: boolean;
    reason: string | null;
  }>;
  redemptions: Array<{
    id: string;
    offerTitle: string;
    code: string;
    status: "issued" | "used" | "cancelled";
    createdAt: string;
  }>;
  referrals: { joined: number; rewarded: number };
}

export interface CustomerPreferences {
  pushEnabled: boolean;
  emailEnabled: boolean;
  marketingOptIn: boolean;
  reminderLeadDays: number[];
}

export interface CustomerSnapshot {
  version: number;
  today: string;
  account: {
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    postcode: string | null;
    needsName: boolean;
  };
  business: PublicBusiness;
  vehicles: CustomerVehicle[];
  bookings: CustomerBooking[];
  quotes: CustomerQuote[];
  reports: CustomerReportSummary[];
  club: ClubState;
  preferences: CustomerPreferences;
}

export interface RegistryVehicle {
  registration: string;
  make: string | null;
  model: string | null;
  colour: string | null;
  fuel: string | null;
  year: number | null;
  firstRegistered: string | null;
  motDue: string | null;
  taxDue: string | null;
  taxStatus: string | null;
  recallStatus: string | null;
  motHistory: MotTest[];
}

export type CustomerAction =
  | {
      action: "profile.update";
      name?: string;
      phone?: string | null;
      address?: string | null;
      postcode?: string | null;
    }
  | { action: "vehicle.lookup"; registration: string }
  | {
      action: "vehicle.add";
      registration: string;
      manual?: { make?: string; model?: string; colour?: string; fuel?: string; year?: number };
    }
  | {
      action: "vehicle.update";
      id: string;
      patch: Partial<
        Pick<
          CustomerVehicle,
          | "nickname"
          | "driverName"
          | "model"
          | "motDue"
          | "taxDue"
          | "insuranceDue"
          | "insurer"
          | "serviceIntervalMonths"
          | "serviceIntervalMiles"
          | "lastServiceDate"
          | "lastServiceMileage"
          | "mileage"
          | "annualMileage"
        >
      >;
    }
  | { action: "vehicle.refresh"; id: string }
  | { action: "vehicle.remove"; id: string }
  | {
      action: "reminder.add";
      vehicleId: string;
      title: string;
      dueDate: string;
      repeatMonths?: number | null;
      notes?: string | null;
    }
  | { action: "reminder.done"; id: string }
  | { action: "reminder.delete"; id: string }
  | {
      action: "booking.request";
      vehicleId: string;
      services: string[];
      work?: string;
      date: string;
      slot: string;
      address: string;
      postcode: string;
      idempotencyKey: string;
      enquiryReference?: string | null;
    }
  | { action: "booking.cancel"; id: string; reason?: string }
  | { action: "quote.view"; id: string }
  | {
      action: "quote.decide";
      id: string;
      decisions: Record<string, "approved" | "declined">;
      date?: string | null;
      slot?: string | null;
    }
  | { action: "club.join"; referralCode?: string | null }
  | { action: "club.redeem"; offerId: string }
  | { action: "preferences.update"; patch: Partial<CustomerPreferences> }
  | { action: "account.delete" };
