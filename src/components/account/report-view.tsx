import type { CustomerReport } from "@/lib/account/contract";
import { RegPlate } from "@/components/site/reg-plate";

const DOT: Record<string, string> = {
  ok: "bg-status-good",
  good: "bg-status-good",
  excellent: "bg-status-good",
  advise: "bg-status-monitor",
  fair: "bg-status-monitor",
  urgent: "bg-status-action",
  poor: "bg-status-action",
  not_fitted: "bg-muted-foreground/40",
  not_checked: "bg-muted-foreground/40",
};

/** A service sheet, inspection or health check, as the customer reads it. Prints cleanly. */
export function ReportView({ report }: { report: CustomerReport }) {
  return (
    <article className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="eyebrow">{report.business.tradingName}</p>
          <h1 className="mt-2 text-3xl md:text-4xl">{report.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {report.vehicle.registration ? (
              <RegPlate registration={report.vehicle.registration} size="md" />
            ) : null}
            <span className="text-muted-foreground">{report.vehicle.description}</span>
          </div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {report.mileage ? (
              <>
                <dt className="font-medium">Mileage</dt>
                <dd>{report.mileage.toLocaleString("en-GB")} miles</dd>
              </>
            ) : null}
            <dt className="font-medium">Mechanic</dt>
            <dd>
              {report.mechanic.name}, {report.business.legalName}
            </dd>
            {report.completedAt ? (
              <>
                <dt className="font-medium">Completed</dt>
                <dd>
                  {new Date(report.completedAt).toLocaleString("en-GB", {
                    timeZone: "Europe/London",
                    dateStyle: "long",
                    timeStyle: "short",
                  })}
                </dd>
              </>
            ) : null}
          </dl>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">{report.mechanic.bio}</p>
        </div>
        {report.showScore && report.score !== null ? (
          <div className="text-right">
            <div className="font-display text-6xl font-semibold text-accent">{report.score}</div>
            <div className="text-xs text-muted-foreground">condition score out of 100</div>
          </div>
        ) : null}
      </header>

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-status-action-wash px-3 py-1 font-medium">
          {report.counts.urgent} need attention now
        </span>
        <span className="rounded-full bg-status-monitor-wash px-3 py-1 font-medium">
          {report.counts.advise} worth watching
        </span>
        <span className="rounded-full bg-status-good-wash px-3 py-1 font-medium">
          {report.counts.good} fine
        </span>
        {report.counts.notFitted ? (
          <span className="rounded-full bg-secondary px-3 py-1 font-medium">
            {report.counts.notFitted} not fitted
          </span>
        ) : null}
      </div>

      {report.findings.length ? (
        <section className="rounded-lg border border-border bg-card p-5 shadow-card">
          <h2 className="font-display text-xl font-semibold">What we found</h2>
          <ul className="mt-3 space-y-2">
            {report.findings.map((f, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span
                  className={`mt-1.5 size-2.5 shrink-0 rounded-full ${f.severity === "urgent" ? "bg-status-action" : "bg-status-monitor"}`}
                  aria-hidden="true"
                />
                <span>
                  <strong>
                    {f.severity === "urgent" ? "Needs attention now" : "Worth watching"}:
                  </strong>{" "}
                  {f.label} — {f.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {report.sections.map((section) => (
        <section key={section.section} className="break-inside-avoid">
          <h2 className="font-display text-xl font-semibold text-accent">{section.section}</h2>
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
            {section.items.map((item) => (
              <li
                key={item.id}
                className="grid gap-1 px-4 py-3 text-sm md:grid-cols-[2fr_1fr_3fr] md:gap-4"
              >
                <span className="font-medium">{item.label}</span>
                <span className="flex items-center gap-2">
                  <span
                    className={`size-2.5 rounded-full ${DOT[item.result ?? "not_checked"]}`}
                    aria-hidden="true"
                  />
                  {item.resultLabel}
                  {item.reading !== null ? ` · ${item.reading}${item.unit ?? ""}` : ""}
                </span>
                <span className="text-muted-foreground">
                  {item.note}
                  {item.photos.length ? (
                    <span className="mt-2 flex flex-wrap gap-2">
                      {item.photos.map((p) => (
                        <a key={p.id} href={p.url} target="_blank" rel="noreferrer">
                          <img
                            src={p.url}
                            alt={p.caption ?? item.label}
                            className="size-20 rounded-md object-cover"
                            loading="lazy"
                          />
                        </a>
                      ))}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {report.photos.length ? (
        <section>
          <h2 className="font-display text-xl font-semibold text-accent">Photos</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-3">
            {report.photos.map((p, i) => (
              <figure key={p.id}>
                <img
                  src={p.url}
                  alt={p.caption ?? `Photo ${i + 1}`}
                  className="aspect-[3/4] w-full rounded-lg object-cover"
                  loading="lazy"
                />
                <figcaption className="mt-1 text-xs">
                  <strong>Photo {i + 1}.</strong> {p.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {report.summary ? (
        <section>
          <h2 className="font-display text-xl font-semibold text-accent">Other notes</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {report.summary
              .split("\n")
              .filter(Boolean)
              .map((line, i) => (
                <li key={i}>{line}</li>
              ))}
          </ul>
        </section>
      ) : null}

      <footer className="space-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
        <p>
          <strong>What the ratings mean.</strong>{" "}
          {report.definitions
            .map(
              (d) =>
                `${d.result === "ok" ? "Checked" : d.result.charAt(0).toUpperCase() + d.result.slice(1)}: ${d.meaning}`,
            )
            .join(" · ")}
          {report.showScore
            ? ". The score averages every rated item: Excellent 100, Good 75, Fair 40, Poor 0."
            : ""}
        </p>
        <p>
          <strong>Disclaimer.</strong> {report.disclaimer}
        </p>
        <p>
          {report.business.legalName} · {report.business.phoneDisplay}
        </p>
      </footer>
    </article>
  );
}
