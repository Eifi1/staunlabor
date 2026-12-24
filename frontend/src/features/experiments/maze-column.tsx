/**
 * What stands beside the maze (`experiments.maze`): the sliders and the maze's sort, the figures
 * of this maze, and the five ways through fifty others of its sort (`CompareTable`).
 *
 * Apart from `maze-page.tsx`, which holds the state (the size limits, Marcel, 2026-12-11).
 * Every number is the port's (`simulate/maze.ts`).
 */

import { useTranslation } from "react-i18next";
import { SectionLabel, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import {
  COMPARED,
  ENDLESS_DEAD_ENDS,
  KINDS,
  LEAST_SIDE,
  mazesOf,
  METHODS,
  mostIslands,
  MOST_SIDE,
  type Facts,
  type Kind,
  type Method,
  type Plan,
  type Tally,
} from "./simulate/maze";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

/** The maze's side, its islands and how it is grown. */
export function MazeControls({ plan, change }: { plan: Plan; change: (next: Partial<Plan>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.maze.play.${key}`);
  const most = mostIslands(plan.side);
  return (
    <>
      <SliderField
        label={p("islands")}
        unit=""
        value={plan.islands}
        min={0}
        max={most}
        step={1}
        digits={0}
        hint={p("islands_hint")}
        onChange={(v) => change({ islands: clamp(v, 0, most) })}
      />
      <SliderField
        label={p("side")}
        unit=""
        value={plan.side}
        min={LEAST_SIDE}
        max={MOST_SIDE}
        step={1}
        digits={0}
        hint={p("side_hint")}
        onChange={(v) => {
          const side = clamp(v, LEAST_SIDE, MOST_SIDE);
          change({ side, islands: Math.min(plan.islands, mostIslands(side)) });
        }}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={plan.kind}
        onChange={(kind: Kind) => change({ kind })}
        options={KINDS.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
      />
      <p className="text-caption text-muted">{p(`grown.${plan.kind}`)}</p>
    </>
  );
}

/** The figures of the maze on the screen, and the share of dead ends in fifty of its sort. */
export function MazeFigures({ plan, facts, deadEnds }: { plan: Plan; facts: Facts; deadEnds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.maze.play.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const count = mazesOf(plan.side);
  return (
    <Figures
      title={p("this_maze")}
      tiles={[
        { key: "shortest", label: p("shortest"), value: facts.shortest, digits: 0 },
        {
          key: "lap",
          label: p("lap"),
          value: facts.lap_steps,
          digits: 0,
          note: p("lap_note", { turns: signed(facts.lap_turns, locale) }),
        },
        {
          key: "dead_ends",
          label: p("dead_ends"),
          value: facts.dead_ends,
          digits: 0,
          note: p("dead_ends_note", { share: n(100 * deadEnds, 1), endless: n(100 * ENDLESS_DEAD_ENDS, 1) }),
        },
        {
          key: "mean",
          label: p("mean"),
          value: facts.drunk_mean,
          digits: 0,
          note: facts.drunk_back === null ? p("mean_none") : p("mean_note", { back: n(facts.drunk_back) }),
        },
        {
          key: "count",
          label: p("count"),
          value: count ?? Math.floor(facts.log10_mazes) + 1,
          digits: 0,
          unit: count === null ? p("digits") : undefined,
          note: p("count_note"),
        },
      ]}
    />
  );
}

/** A counter as it is read: with its sign, naught without one. */
export function signed(turns: number, locale: string): string {
  return `${turns > 0 ? "+" : ""}${formatNumber(turns, 0, locale)}`;
}

/** The five ways through the same fifty mazes: how many got there, and the middle one's steps. */
export function CompareTable({ tallies, method }: { tallies: Record<Method, Tally>; method: Method | "self" }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.maze.play.${key}`, o);
  // The middle of an even number of walks can lie between two whole ones.
  const n = (v: number) => formatNumber(v, Number.isInteger(v) ? 0 : 1, locale);
  return (
    <div>
      <SectionLabel as="h4" className="mb-1">
        {p("compared", { count: n(COMPARED) })}
      </SectionLabel>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-caption text-muted">
          <tr>
            <th className="py-1 pr-2 font-normal">{p("method")}</th>
            <th className="py-1 pr-2 text-right font-normal">{p("arrived")}</th>
            <th className="py-1 text-right font-normal">{p("median")}</th>
          </tr>
        </thead>
        <tbody>
          {METHODS.map((name) => {
            const { arrived, median } = tallies[name];
            return (
              <tr key={name} className={`border-t border-subtle ${name === method ? "font-semibold" : ""}`}>
                <td className="py-1 pr-2">{p(`methods.${name}`)}</td>
                <td className="py-1 pr-2 text-right">{n(arrived)}</td>
                <td className="py-1 text-right">{median === null ? "–" : n(median)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-caption text-muted">{p("compared_note")}</p>
    </div>
  );
}
