import { createFileRoute } from "@tanstack/react-router";
import { androidAssetLinks, serverEnv, wellKnownResponse } from "@/lib/account/app-links";

/** Android reads this to trust the Drive Precise app with passkeys and with /account links. */
export const Route = createFileRoute("/.well-known/assetlinks.json")({
  server: {
    handlers: {
      GET: () => wellKnownResponse(androidAssetLinks(serverEnv())),
    },
  },
});
