/**
 * Spam or not, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/naive_bayes.py`, held to it by
 * `simulate.test.ts`: what each word weighs, the sum against the limit, and all 1024 mails of ten words gone through for how
 * often the filter errs.
 *
 * Why here: a tick of a word is answered at once. The counts of words are the page's own invention, as in the engine. A change
 * to the model is made in Python first.
 */

export const WORDS = [
  "prize",
  "free",
  "click",
  "now",
  "account",
  "invoice",
  "regards",
  "photos",
  "meeting",
  "lunch",
] as const;
export type Word = (typeof WORDS)[number];
/** The mails read of either kind. */
const READ = 100;
/** In how many of a hundred mails each word stood: spam, and the good mail of the two mailboxes. Invented. */
export const COUNTS = {
  spam: [40, 45, 50, 55, 35, 21, 30, 6, 4, 1],
  private: [0, 8, 12, 25, 6, 16, 70, 25, 30, 15],
  bank: [2, 4, 10, 25, 65, 40, 85, 3, 44, 10],
} as const;
const MAILBOXES = ["private", "bank"] as const;
const LEARNED = ["own", "other"] as const;
type Mailbox = (typeof MAILBOXES)[number];
type Learned = (typeof LEARNED)[number];
export const LIMITS: readonly number[] = [50, 90, 99];
const MAILS = 2 ** WORDS.length;
/** The bars are one unit of weight wide, from `-REACH` to `REACH`. */
export const REACH = 9;
/** A sum this close to the limit is at it, not above it. */
const HAIR = 1e-9;

/** The engine's `Setup`: the mail (a bit a word), the mailbox, whose mail the filter has learnt from, the limit, %. */
export interface Setup {
  mail: number;
  mailbox: Mailbox;
  learned: Learned;
  limit_pct: number;
}

/** The engine's `FilterFigures`. */
export interface FilterFigures {
  weights: number[];
  total: number;
  limit: number;
  chance: number;
  spam: boolean;
  false_alarms: number;
  missed: number;
  good_bars: number[];
  spam_bars: number[];
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ mail, mailbox, learned, limit_pct }: Setup): void {
  if (!Number.isInteger(mail) || mail < 0 || mail >= MAILS) {
    throw new Error("a mail is a whole number from 0 to 1023, a bit for every word");
  }
  if (!MAILBOXES.includes(mailbox)) throw new Error("the mailbox is private or the bank's");
  if (!LEARNED.includes(learned)) throw new Error("the filter has learnt from its own mailbox or from the other");
  if (!LIMITS.includes(limit_pct)) throw new Error("the limit is 50, 90 or 99 %");
}

/** A word's share after `count` of a hundred mails had it, by the rule of succession. */
const share = (count: number) => (count + 1) / (READ + 2);

/** Whether the word with this number is in the mail. */
export const has = (mail: number, word: number) => ((mail >> word) & 1) === 1;

const sum = (mail: number, weights: readonly number[]) =>
  weights.reduce((total, w, i) => (has(mail, i) ? total + w : total), 0);

/** How often a mail with just these words comes, each word in it or not with its share. */
const howLikely = (mail: number, shares: readonly number[]) =>
  shares.reduce((product, p, i) => product * (has(mail, i) ? p : 1 - p), 1);

/** The page's numbers for a mail and a filter. */
export function figures(setup: Setup): FilterFigures {
  checkSetup(setup);
  const other = setup.mailbox === "private" ? "bank" : "private";
  const teacher = setup.learned === "own" ? setup.mailbox : other;
  const inSpam = COUNTS.spam.map(share);
  const inGood = COUNTS[setup.mailbox].map(share);
  const weights = inSpam.map((s, i) => Math.log(s / share(COUNTS[teacher][i])));
  const limit = Math.log(setup.limit_pct / (100 - setup.limit_pct));
  const good_bars = new Array<number>(2 * REACH).fill(0);
  const spam_bars = new Array<number>(2 * REACH).fill(0);
  let false_alarms = 0;
  let missed = 0;
  for (let mail = 0; mail < MAILS; mail += 1) {
    const total = sum(mail, weights);
    const good = howLikely(mail, inGood);
    const spam = howLikely(mail, inSpam);
    if (total > limit + HAIR) false_alarms += good;
    else missed += spam;
    const bar = Math.min(2 * REACH - 1, Math.max(0, Math.ceil(total) - 1 + REACH));
    good_bars[bar] += good;
    spam_bars[bar] += spam;
  }
  const total = sum(setup.mail, weights);
  return {
    weights,
    total,
    limit,
    chance: 1 / (1 + Math.exp(-total)),
    spam: total > limit + HAIR,
    false_alarms,
    missed,
    good_bars,
    spam_bars,
  };
}
