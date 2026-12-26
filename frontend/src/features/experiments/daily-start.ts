import type { Exhibit } from "./exhibits";

/**
 * Where the experiment of the day starts, and what the site had shown before.
 *
 * Two readers: the browser's own reckoning (`daily.ts`) and the server's plan
 * (`staunlabor/domain/daily_pick.py`, through `exhibits.json`, which
 * `scripts/write-catalogue.mjs` writes). A file of its own with no import but a
 * type, so that the script can load it as it is.
 */

/** The first day with an exhibit of its own: the day of the deploy that brings
 *  the rule. */
export const DAILY_FROM = "2026-12-27";

/** The exhibits of the weeks before it, by their Mondays, as the site showed
 *  them (Marcel, 2026-11-20 to 2026-12-25: one a week). Each counts as shown
 *  once. The day's rule took over on the last day of the sky's week, so no week is
 *  missing here. */
export const SHOWN_WEEKS: readonly (readonly [monday: string, exhibit: Exhibit])[] = [
  ["2026-11-23", "cradle"],
  ["2026-11-30", "waterwheel"],
  ["2026-12-07", "wave"],
  ["2026-12-14", "coriolis"],
  ["2026-12-21", "sky"],
];
