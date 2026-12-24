/**
 * Beside the council of the page about half seats: the status, the sliders, the three
 * rules side by side, and how often each rule's own weakness shows.
 *
 * Apart from `seats-page.tsx`, which holds the state and the play, for the size limits
 * (Marcel, 2026-12-11).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { leastVotes, NAMES, type Setup } from "./seats-state";
import { apportion, METHODS, MOST_SEATS, MOST_VOTES, shares, type Size } from "./simulate/seats";

const useSay = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    say: (key: string, values: Record<string, string> = {}) => t(`experiments.seats.play.${key}`, values),
    list: (k: number) => t(`experiments.seats.lists.${NAMES[k]}`),
    whole: (value: number) => formatNumber(value, 0, locale),
    exact: (value: number) => formatNumber(value, 2, locale),
  };
};
type Words = ReturnType<typeof useSay>;

/** What the last seat did, or how the seats lie to the shares. */
function statusOf({ say, list, whole, exact }: Words, setup: Setup, all: readonly Size[]): string {
  const { votes, seats } = setup;
  const size = all[seats - 1];
  const [loser] = size.losers;
  if (loser !== undefined)
    return say("status.loss", {
      list: list(loser),
      before: whole(seats - 1),
      had: whole(all[seats - 2].seats[loser]),
      seats: whole(seats),
      has: whole(size.seats[loser]),
    });
  const share = shares(votes, seats);
  const off = size.outside.findIndex((way) => way !== 0);
  if (off >= 0)
    return say(size.outside[off] > 0 ? "status.above" : "status.below", {
      list: list(off),
      has: whole(size.seats[off]),
      share: exact(share[off]),
    });
  return say(share.every((s, k) => s === size.seats[k]) ? "status.whole" : "status.fine");
}

/** The exact shares and what each rule makes of them, the chosen rule's column in bold. */
function RulesTable({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const { say, list, whole, exact } = useSay();
  const { votes, seats, method } = setup;
  const share = shares(votes, seats);
  const has = METHODS.map((rule) => apportion(rule, votes, seats).seats);
  const cell = (rule: string) => `pl-2 text-right ${rule === method ? "font-semibold text-primary" : ""}`;
  return (
    <figure className="space-y-1">
      <table className="w-full text-sm" lang={useLocale()}>
        <thead>
          <tr className="align-bottom">
            <th scope="col" className="text-left font-normal">
              {say("table.list")}
            </th>
            <th scope="col" className="pl-2 text-right font-normal">
              {say("table.share")}
            </th>
            {METHODS.map((rule) => (
              <th key={rule} scope="col" className={cell(rule)}>
                {t(`experiments.seats.methods.${rule}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {NAMES.map((name, k) => (
            <tr key={name}>
              <th scope="row" className="text-left font-normal">
                {list(k)}
              </th>
              <td className="pl-2 text-right">{exact(share[k])}</td>
              {METHODS.map((rule, m) => (
                <td key={rule} className={cell(rule)}>
                  {whole(has[m][k])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-caption text-muted">{say("table.caption")}</figcaption>
    </figure>
  );
}

export function SeatsColumn({
  setup,
  all,
  onSeats,
  onVotes,
}: {
  setup: Setup;
  all: readonly Size[];
  onSeats: (seats: number) => void;
  onVotes: (list: number, votes: number) => void;
}) {
  const words = useSay();
  const { say, list } = words;
  const count = (key: "losers" | "outside", bad: (size: Size) => boolean) => ({
    key,
    label: say(key),
    value: all.filter(bad).length,
    digits: 0,
    note: say(`${key}_note`),
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(words, setup, all)} {all[setup.seats - 1].lots && say("status.lots")}
      </p>
      <SliderField
        label={say("seats")}
        unit=""
        value={setup.seats}
        min={1}
        max={MOST_SEATS}
        step={1}
        digits={0}
        onChange={onSeats}
      />
      <RulesTable setup={setup} />
      {NAMES.map((name, k) => (
        <SliderField
          key={name}
          label={say("votes", { list: list(k) })}
          unit=""
          value={setup.votes[k]}
          min={leastVotes(k)}
          max={MOST_VOTES}
          step={10}
          digits={0}
          onChange={(votes) => onVotes(k, votes)}
        />
      ))}
      <Figures
        tiles={[
          count("losers", (size) => size.losers.length > 0),
          count("outside", (size) => size.outside.some((way) => way !== 0)),
        ]}
      />
    </>
  );
}
