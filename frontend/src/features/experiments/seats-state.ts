/**
 * What the reader sets on the page of the half seats that do not exist, and what the
 * three rules make of it.
 *
 * Apart from `seats-page.tsx` for the size limits (Marcel, 2026-12-11) and because its
 * tests go through the page alone. No drawing and no words; the sharing out is the
 * port's (`simulate/seats.ts`).
 */

import type { SeatsRequest } from "@/shared/types/experiments";
import { settingNumber, type CheckSetting } from "./check-setting";
import { METHODS, MOST_SEATS, MOST_VOTES, type Method, type Size } from "./simulate/seats";

/** The four lists, invented: fruits, so that nobody finds their own party. */
export const NAMES = ["apple", "pear", "cherry", "plum"] as const;

export interface Setup extends SeatsRequest {
  method: Method;
}

/** The first list keeps a few votes, so that there is always something to share out. */
export const leastVotes = (list: number): number => (list === 0 ? 10 : 0);

const between = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));

export const withVotes = (setup: Setup, list: number, votes: number): Setup => ({
  ...setup,
  votes: setup.votes.map((v, k) => (k === list ? between(votes, leastVotes(list), MOST_VOTES) : v)),
});

export const withSeats = (setup: Setup, seats: number): Setup => ({ ...setup, seats: between(seats, 1, MOST_SEATS) });

/** The next larger council in which a list has lost a seat, if one is drawn. */
export const nextLoss = (all: readonly Size[], seats: number): number | null => {
  const at = all.findIndex((size, k) => k >= seats && size.losers.length > 0);
  return at < 0 ? null : at + 1;
};

/** The votes, the seats and the rule a check case asks for. */
export function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  return {
    votes: NAMES.map((name, k) => settingNumber(setting, name, setup.votes[k])),
    seats: settingNumber(setting, "seats", setup.seats),
    method: METHODS.find((method) => method === setting.method) ?? setup.method,
  };
}
