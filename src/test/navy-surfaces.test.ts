import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Every navy surface also carries `on-deep`.
 *
 * `on-deep` is what turns the focus ring brass and the muted text light on
 * the navy. Without it the ring is the site's dealer blue on navy, about 1.9:1,
 * and a keyboard user loses track of where they are. The redesign shipped
 * exactly that on the header's utility strip — the one navy surface on every
 * page — and an automated review caught it, not the eye. This makes the
 * pairing structural: a class list that paints a navy ground must also say so.
 *
 * Admin pages are excluded; they are a separate, unstyled tool.
 */

const SRC = join(import.meta.dirname, "..");

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return path.endsWith(".tsx") ? [path] : [];
  });
}

/** Class strings that paint the navy ground. */
const NAVY = /(?:^|\s)(?:band-deep|bg-deep(?:-2)?)(?=\s|$)/;

describe("navy surfaces", () => {
  const offenders: string[] = [];

  for (const file of tsxFiles(SRC)) {
    const rel = relative(SRC, file);
    if (rel.startsWith("routes/admin")) continue;
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/"([^"\n]*)"/g)) {
      const classes = match[1];
      if (NAVY.test(classes) && !/(?:^|\s)on-deep(?=\s|$)/.test(classes)) {
        const line = text.slice(0, match.index).split("\n").length;
        offenders.push(`${rel}:${line}  "${classes}"`);
      }
    }
  }

  it("all carry on-deep, so focus and muted text stay readable", () => {
    expect(offenders).toEqual([]);
  });
});
