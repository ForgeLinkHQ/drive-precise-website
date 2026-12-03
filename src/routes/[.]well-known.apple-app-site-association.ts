import { createFileRoute } from "@tanstack/react-router";
import { appleAppSiteAssociation, serverEnv, wellKnownResponse } from "@/lib/account/app-links";

/** iOS reads this to trust the Drive Precise app with passkeys and with /account links. */
export const Route = createFileRoute("/.well-known/apple-app-site-association")({
  server: {
    handlers: {
      GET: () => wellKnownResponse(appleAppSiteAssociation(serverEnv())),
    },
  },
});
