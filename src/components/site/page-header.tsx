import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The band at the top of every interior page.
 *
 * `h1` lives here, so each page has exactly one and it is always the page's
 * actual subject. Making it a component rather than a convention is what stops
 * a page shipping with two h1s or none — the most common heading bug on a site
 * with twenty-six pages.
 *
 * `tone="deep"` puts the header on the dark band. Reserved for the pages that
 * are selling rather than informing — trade, and the two modification pages —
 * so the weight means something instead of being applied everywhere until it
 * stops registering.
 */
export function PageHeader({
  eyebrow,
  title,
  intro,
  breadcrumbs,
  tone = "light",
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  breadcrumbs?: ReactNode;
  tone?: "light" | "deep";
  children?: ReactNode;
}) {
  const deep = tone === "deep";

  return (
    <div className={cn(deep ? "band-deep on-deep" : "border-b border-border bg-secondary")}>
      <div className="shell pt-8 pb-12 lg:pt-10 lg:pb-20">
        {breadcrumbs && <div className="mb-10 lg:mb-14">{breadcrumbs}</div>}
        {!breadcrumbs && <div className="h-4 lg:h-8" aria-hidden="true" />}
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1
          className={cn(
            "max-w-4xl text-[2.375rem] md:text-5xl lg:text-[3.5rem]",
            eyebrow && "mt-4",
          )}
        >
          {title}
        </h1>
        {intro && <p className="lede mt-6 text-lg">{intro}</p>}
        {children && <div className="mt-9">{children}</div>}
      </div>
    </div>
  );
}
