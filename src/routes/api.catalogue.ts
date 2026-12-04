import { createFileRoute } from "@tanstack/react-router";
import { CATEGORY_ORDER, SERVICES, toPublicService } from "@/lib/services";

/**
 * The shipped catalogue, public fields only, for the Control Centre's
 * "Import from the website". §60 holds: `toPublicService()` strips every
 * internal cost, and nothing here reads the database.
 */
export const Route = createFileRoute("/api/catalogue")({
  server: {
    handlers: {
      GET: () => {
        const services = SERVICES.map((service, index) => {
          const pub = toPublicService(service);
          return {
            id: pub.id,
            name: pub.name,
            category: pub.category,
            shortDescription: pub.shortDescription,
            pricing: pub.pricing,
            priceGbp: pub.pricing === "quote" ? undefined : pub.priceGbp,
            priceSuffix: pub.priceSuffix,
            priceConfirmed: service.priceConfirmed,
            durationMinutes: pub.durationMinutes,
            // §46: a category off the menu is off here too.
            active: service.active && CATEGORY_ORDER.includes(service.category),
            order: index * 10,
          };
        });
        return Response.json({ services }, { headers: { "cache-control": "public, max-age=300" } });
      },
    },
  },
});
