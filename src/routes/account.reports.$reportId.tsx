import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ReportView } from "@/components/account/report-view";
import { messageOf } from "@/components/account/use-account";
import { fetchReport } from "@/lib/account/client";
import type { CustomerReport } from "@/lib/account/contract";

export const Route = createFileRoute("/account/reports/$reportId")({ component: Report });

function Report() {
  const { reportId } = Route.useParams();
  const [report, setReport] = useState<CustomerReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchReport(reportId)
      .then(setReport)
      .catch((e) => setError(messageOf(e)));
  }, [reportId]);
  if (error)
    return (
      <p className="text-muted-foreground">
        {error}{" "}
        <Link className="underline" to="/account">
          Back
        </Link>
      </p>
    );
  if (!report)
    return (
      <p className="text-muted-foreground" role="status">
        Loading the report…
      </p>
    );
  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap gap-3 print:hidden">
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
        {report.quoteId ? (
          <Button asChild size="sm">
            <Link to="/account/quotes/$quoteId" params={{ quoteId: report.quoteId }}>
              See the quote
            </Link>
          </Button>
        ) : null}
      </div>
      <ReportView report={report} />
    </div>
  );
}
