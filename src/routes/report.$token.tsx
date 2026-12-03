import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Button } from "@/components/ui/button";
import { ReportView } from "@/components/account/report-view";
import { messageOf } from "@/components/account/use-account";
import { fetchSharedReport } from "@/lib/account/client";
import type { CustomerReport } from "@/lib/account/contract";
import { pageMeta } from "@/lib/seo";

/**
 * A report shared by link — for a pre-purchase inspection the buyer usually
 * has no account. The token is 256 random bits; the page is never indexed.
 */
export const Route = createFileRoute("/report/$token")({
  head: () =>
    pageMeta({
      title: "Vehicle report | Drive Precise",
      description: "A Drive Precise inspection or service report.",
      path: "/report",
      noIndex: true,
    }),
  component: SharedReport,
});

function SharedReport() {
  const { token } = Route.useParams();
  const [report, setReport] = useState<CustomerReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchSharedReport(token)
      .then(setReport)
      .catch((e) => setError(messageOf(e)));
  }, [token]);
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1 pb-mobile-bar">
        <div className="shell max-w-4xl py-10 lg:py-14">
          {!report ? <h1 className="mb-4 text-3xl">Vehicle report</h1> : null}
          {error ? (
            <p className="text-muted-foreground">{error}</p>
          ) : !report ? (
            <p className="text-muted-foreground" role="status">
              Loading the report…
            </p>
          ) : (
            <>
              <div className="mb-6 print:hidden">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  Print or save as PDF
                </Button>
              </div>
              <ReportView report={report} />
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
