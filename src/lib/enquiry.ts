/**
 * The enquiry record (§27) and its submission.
 *
 * This is the object the whole front end exists to produce. §67: "The
 * operating system behind it should make every enquiry structured enough that
 * Drive Precise can quote it → book it → complete it → document it → invoice
 * it." Everything the Control Centre needs to turn this into a customer, a car
 * and a job is captured here, and forwarded there by sync-control-centre.
 *
 * The snapshot is immutable by intent. Prices are resolved from the live
 * catalogue exactly once — at submit — and frozen into the record, so the
 * quote Drive Precise reads a week later is the quote the customer was shown,
 * not what the catalogue happens to say by then.
 */

import { supabase } from "@/integrations/supabase/client";
import { basketTotals, resolveItems, type QuoteDraft, type ServiceLocation } from "./basket";
import { currentAttribution, type ReferralSource } from "./attribution";
import { SERVICES, type Service } from "./services";
import { describeVehicle, normaliseRegistration, parseMileage } from "./vehicle";
import { describeLookup, formatEngine } from "./vehicle-lookup";

/** The lifecycle of an enquiry (§27). */
export type EnquiryStatus =
  | "new"
  | "contacted"
  | "awaiting_information"
  | "quoted"
  | "quote_accepted"
  | "booking_pending"
  | "booked"
  | "lost"
  | "completed";

export const ENQUIRY_STATUS_LABEL: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  awaiting_information: "Awaiting information",
  quoted: "Quoted",
  quote_accepted: "Quote accepted",
  booking_pending: "Booking pending",
  booked: "Booked",
  lost: "Lost",
  completed: "Completed",
};

/** Statuses that still need someone to do something. */
export const OPEN_STATUSES: EnquiryStatus[] = [
  "new",
  "contacted",
  "awaiting_information",
  "quoted",
  "quote_accepted",
  "booking_pending",
];

export const LOCATION_LABEL: Record<ServiceLocation, string> = {
  home: "At my home",
  workplace: "At my workplace",
  collection: "Collection may be required",
  unsure: "Not sure yet",
};

export interface EnquiryLineItem {
  kind: "service" | "package";
  id: string;
  name: string;
  pricing: "fixed" | "from" | "quote";
  priceGbp?: number;
  /** For packages, the service ids inside — so the job card can be built. */
  contains?: string[];
}

/**
 * What was submitted, frozen. Also exactly what the WhatsApp message is built
 * from, so the message and the record can never disagree.
 */
export interface EnquirySnapshot {
  reference: string | null;
  createdAt: string;

  name: string;
  phone: string;
  email: string;

  registration: string;
  mileage: number | null;
  vehicleDescription: string;
  vehicleNotes: string;
  /**
   * What the register said, when a lookup found it (§21).
   *
   * Separate fields rather than a blob because this is what makes an enquiry
   * quotable: knowing a car is a 2018 1995cc diesel is most of what deciding
   * which parts it takes requires. `vehicleModel` is normally null, because
   * DVLA does not return a model and nothing here will invent one.
   */
  vehicleMake: string | null;
  vehicleModel: string | null;
  vehicleYear: number | null;
  vehicleFuel: string | null;
  vehicleEngine: string | null;

  items: EnquiryLineItem[];
  indicativeTotalGbp: number;
  hasFromPricing: boolean;
  quoteOnlyCount: number;

  postcode: string;
  location: ServiceLocation | null;
  locationLabel: string | null;
  preferredDate: string | null;
  preferredWindow: string | null;
  preferredLabel: string | null;

  notes: string;
  referralSource: ReferralSource;
  campaign: string | null;
}

export interface DraftValidation {
  ok: boolean;
  /** Field name → plain-English error. No jargon, no codes (§49). */
  errors: Record<string, string>;
}

/**
 * What the form insists on before it will submit.
 *
 * Deliberately short. §59: "Do not demand everything upfront." A registration,
 * something to work on, a name and a way to reach them is genuinely all Drive
 * Precise needs to start the conversation — everything else is helpful, not
 * required.
 */
/**
 * The limits `create_enquiry` enforces in Postgres.
 *
 * Mirrored here on purpose. The RPC raises on anything outside these, which
 * `submitEnquiry` can only catch and report as "we couldn't save your
 * request" — a dead end offering the customer nothing to correct. Worse, it
 * fires for exactly the wrong people: the ones who wrote a long, careful
 * description of an awkward fault, or who built a large basket. Checking here
 * turns a lost enquiry into a sentence next to the field.
 *
 * If a limit changes in the migration, change it here in the same commit.
 */
export const LIMITS = {
  name: 120,
  phone: 32,
  email: 254,
  registration: 16,
  notes: 4000,
  vehicleNotes: 4000,
  items: 40,
} as const;

export function validateDraft(draft: QuoteDraft): DraftValidation {
  const errors: Record<string, string> = {};

  if (draft.items.length === 0) {
    errors.items = "Choose at least one service so we know what you'd like doing.";
  } else if (draft.items.length > LIMITS.items) {
    errors.items = `That's more than we can take in one request. Please send your first ${LIMITS.items} and we'll sort the rest out when we speak.`;
  }

  const registration = normaliseRegistration(draft.vehicle.registration);
  if (!registration) {
    errors.registration = "We need your registration to identify the right parts for your car.";
  } else if (registration.length > LIMITS.registration) {
    errors.registration = "That's longer than a registration can be. Please check it.";
  }

  const name = draft.contact.name.trim();
  if (!name) {
    errors.name = "Please tell us your name.";
  } else if (name.length > LIMITS.name) {
    errors.name = "That name is too long for our system. Please shorten it.";
  }

  const phone = draft.contact.phone.replace(/[^0-9+]/g, "");
  if (!phone) {
    errors.phone = "Please give us a mobile number so we can confirm your quote.";
  } else if (phone.replace(/\D/g, "").length < 10) {
    errors.phone = "That number looks too short. Please check it.";
  } else if (draft.contact.phone.trim().length > LIMITS.phone) {
    errors.phone = "That number is too long. Please check it.";
  }

  const email = draft.contact.email.trim();
  // Email is optional — a mobile number is enough to run this business on —
  // but a typo in one that was supplied is worth catching.
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "That email address doesn't look right. Please check it.";
  } else if (email.length > LIMITS.email) {
    errors.email = "That email address is too long. Please check it.";
  }

  if (draft.notes.trim().length > LIMITS.notes) {
    errors.notes = `That's a lot of detail, which we'd rather have than not. Please trim it to ${LIMITS.notes} characters and tell us the rest on WhatsApp.`;
  }
  if (draft.vehicle.notes.trim().length > LIMITS.vehicleNotes) {
    errors.vehicleNotes = `Please trim this to ${LIMITS.vehicleNotes} characters and tell us the rest on WhatsApp.`;
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

const WINDOW_LABEL: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  flexible: "Flexible",
};

/**
 * A human-readable preferred appointment, e.g. "Friday 12 September, morning".
 *
 * Never rendered as a confirmation. §22 step 7 is explicit: a preference is not
 * an appointment, and nothing on this site tells a customer they have one.
 */
function preferredLabel(draft: QuoteDraft): string | null {
  const parts: string[] = [];
  if (draft.timing.preferredDate) {
    const date = new Date(`${draft.timing.preferredDate}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      parts.push(
        new Intl.DateTimeFormat("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        }).format(date),
      );
    }
  }
  if (draft.timing.window) parts.push(WINDOW_LABEL[draft.timing.window].toLowerCase());
  return parts.length > 0 ? parts.join(", ") : null;
}

/** Freeze a draft into the record that gets stored and messaged. */
export function buildSnapshot(
  draft: QuoteDraft,
  options: { referralSource?: ReferralSource; services?: Service[] } = {},
): EnquirySnapshot {
  const services = options.services ?? SERVICES;
  const resolved = resolveItems(draft.items, services);
  const totals = basketTotals(resolved);
  const attribution = currentAttribution();
  const lookup = draft.vehicle.lookup;

  return {
    reference: null,
    createdAt: new Date().toISOString(),

    name: draft.contact.name.trim(),
    phone: draft.contact.phone.trim(),
    email: draft.contact.email.trim(),

    registration: normaliseRegistration(draft.vehicle.registration),
    mileage: parseMileage(draft.vehicle.mileage),
    // Whatever the register returned, and nothing more (§21). With no lookup
    // this still falls back to "Model to confirm" rather than a guess.
    vehicleDescription:
      (lookup ? describeLookup(lookup) : null) ??
      describeVehicle({ registration: normaliseRegistration(draft.vehicle.registration) }),
    vehicleNotes: draft.vehicle.notes.trim(),

    vehicleMake: lookup?.make ?? null,
    vehicleModel: lookup?.model ?? null,
    vehicleYear: lookup?.yearOfManufacture ?? null,
    vehicleFuel: lookup?.fuelType ?? null,
    // Stored as the number a human recognises rather than raw cc, because it
    // is read by a person deciding which parts to order.
    vehicleEngine: lookup?.engineCapacityCc ? formatEngine(lookup.engineCapacityCc) : null,

    items: resolved.map((item) => ({
      kind: item.kind,
      id: item.id,
      name: item.name,
      pricing: item.pricing,
      priceGbp: item.priceGbp,
      contains: item.contains?.map((s) => s.id),
    })),
    indicativeTotalGbp: totals.indicativeTotalGbp,
    hasFromPricing: totals.hasFromPricing,
    quoteOnlyCount: totals.quoteOnlyCount,

    postcode: draft.location.postcode.trim().toUpperCase(),
    location: draft.location.kind,
    locationLabel: draft.location.kind ? LOCATION_LABEL[draft.location.kind] : null,
    preferredDate: draft.timing.preferredDate || null,
    preferredWindow: draft.timing.window,
    preferredLabel: preferredLabel(draft),

    notes: draft.notes.trim(),
    referralSource: options.referralSource ?? attribution.inferredSource,
    campaign: attribution.campaign ?? null,
  };
}

export type SubmitResult =
  | { ok: true; snapshot: EnquirySnapshot }
  | { ok: false; snapshot: EnquirySnapshot; message: string };

/**
 * Store the enquiry and take its reference number.
 *
 * On failure the snapshot still comes back, without a reference. That is
 * deliberate: the customer has done the work of building a request, and the
 * right response to a database being unreachable is to hand them a WhatsApp
 * message containing everything they told us — not an apology and an empty
 * screen. Drive Precise creates the record by hand in that case, which is the
 * same manual path the Control Centre's quick-add already provides.
 */
export async function submitEnquiry(snapshot: EnquirySnapshot): Promise<SubmitResult> {
  try {
    // An RPC rather than `.insert().select()`: PostgREST turns the latter into
    // INSERT ... RETURNING, which Postgres only permits with a SELECT policy on
    // the table — and granting anon SELECT on `enquiries` to hand back one
    // reference number would expose every customer's name, number and
    // registration to anyone holding the publishable key.
    const { data, error } = await supabase.rpc("create_enquiry", {
      _customer_name: snapshot.name,
      _customer_phone: snapshot.phone,
      _customer_email: snapshot.email || null,
      _registration: snapshot.registration,
      _mileage: snapshot.mileage,
      _vehicle_notes: snapshot.vehicleNotes || null,
      _items: snapshot.items as never,
      _indicative_total_gbp: snapshot.indicativeTotalGbp,
      _has_from_pricing: snapshot.hasFromPricing,
      _quote_only_count: snapshot.quoteOnlyCount,
      _postcode: snapshot.postcode || null,
      _service_location: snapshot.location,
      _preferred_date: snapshot.preferredDate,
      _preferred_window: snapshot.preferredWindow,
      _customer_notes: snapshot.notes || null,
      _referral_source: snapshot.referralSource,
      _campaign: snapshot.campaign,
      // Null unless a lookup found them. The columns have been waiting for a
      // provider since the schema was written.
      _vehicle_make: snapshot.vehicleMake,
      _vehicle_model: snapshot.vehicleModel,
      _vehicle_variant: null,
      _vehicle_year: snapshot.vehicleYear,
      _vehicle_fuel: snapshot.vehicleFuel,
      _vehicle_engine: snapshot.vehicleEngine,
    });

    if (error || !data) {
      return {
        ok: false,
        snapshot,
        message:
          "We couldn't save your request just now. Your details are below. Send them on WhatsApp and we'll pick it up from there.",
      };
    }

    return { ok: true, snapshot: { ...snapshot, reference: data } };
  } catch {
    return {
      ok: false,
      snapshot,
      message:
        "We couldn't reach our system just now. Your details are below. Send them on WhatsApp and we'll pick it up from there.",
    };
  }
}
