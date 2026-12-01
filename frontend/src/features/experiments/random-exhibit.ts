/**
 * The way to a random exhibit (`docs/plan.md`, "The fourth series"): every
 * button is a plain link to `RANDOM_PATH`, which draws on arrival and goes on
 * to the exhibit drawn. A link, not a handler that navigates, so "open in a
 * new tab" works, and nothing is drawn while a page merely renders.
 *
 * It never leads to the exhibit the visitor comes from (`?from=`), keeps to a
 * topic when one is asked (`?topic=`, the list's filter), and shows none twice
 * before all have been shown. What has been shown lives in this module, the
 * open tab's memory, and is gone with the tab: nothing is written to the
 * browser's storage, so the privacy page has nothing to add.
 */
import { EXHIBITS, TOPICS, type Exhibit, type ExhibitEntry, type Topic } from "./exhibits";

export const RANDOM_PATH = "/random";

/** The exhibits seen in this tab, by any way in: a page marks its own. */
const seen = new Set<Exhibit>();

export function markSeen(exhibit: Exhibit): void {
  seen.add(exhibit);
}

/** Only for tests: a fresh tab. */
export function forgetSeen(): void {
  seen.clear();
}

/** The address of a draw, from an exhibit and within a topic, either left out. */
export function randomHref(from?: Exhibit, topic?: Topic | null): string {
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (topic) query.set("topic", topic);
  const rest = query.toString();
  return rest ? `${RANDOM_PATH}?${rest}` : RANDOM_PATH;
}

/** What a draw's address asks for; anything it does not know is left out. */
export function readDraw(search: URLSearchParams): { from?: Exhibit; topic?: Topic } {
  const from = EXHIBITS.find((entry) => entry.exhibit === search.get("from"))?.exhibit;
  const topic = TOPICS.find((t) => t === search.get("topic"));
  return { from, topic };
}

/**
 * One exhibit: within the topic if one is asked, never the one the visitor
 * comes from, and one not yet seen while any is left. Once all have been seen
 * the round starts again (still not the one the visitor comes from).
 */
export function drawExhibit(
  { from, topic }: { from?: Exhibit; topic?: Topic },
  random: () => number = Math.random,
): ExhibitEntry {
  const within = EXHIBITS.filter((entry) => !topic || entry.topics.includes(topic));
  const pool = within.length > 0 ? within : EXHIBITS;
  const others = pool.filter((entry) => entry.exhibit !== from);
  // A topic with one exhibit, the one the visitor is on: that one, rather than none.
  const choices = others.length > 0 ? others : pool;
  const fresh = choices.filter((entry) => !seen.has(entry.exhibit));
  if (fresh.length === 0) for (const entry of choices) seen.delete(entry.exhibit);
  const candidates = fresh.length > 0 ? fresh : choices;
  return candidates[Math.floor(random() * candidates.length)];
}
