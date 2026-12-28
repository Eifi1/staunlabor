/**
 * The drawings of rock, paper, scissors: `GameView` (the last round and the computer's notebook), `LeadChart`, `HabitChart`.
 *
 * Apart from `rockpaper-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rockpaper-sections.tsx` the text below it. Every number drawn is the port's (`simulate/rockpaper.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, ITEMS, leads, luck, notebook, result, RESULTS, ROUNDS, STEPS, type Game } from "./simulate/rockpaper";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { you: 0, computer: 2 } as const;

/** What was thrown, drawn about (0, 0), some 40 across; a question mark before the first round. */
function Item({ item }: { item: number | undefined }) {
  if (item === undefined) {
    return (
      <text y={9} fontSize={26} textAnchor="middle" className="fill-current">
        ?
      </text>
    );
  }
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinejoin: "round" } as const;
  if (ITEMS[item] === "rock") {
    return (
      <g {...line}>
        <path d="M-20,8 L-16,-7 L-4,-16 L11,-13 L20,-1 L17,11 L4,16 L-12,15 Z" fill="currentColor" fillOpacity={0.25} />
        <path d="M-4,-16 L-1,-4 L-12,15 M-1,-4 L20,-1" strokeWidth={1.2} />
      </g>
    );
  }
  if (ITEMS[item] === "paper") {
    return (
      <g {...line}>
        <path d="M-14,-19 H7 L14,-12 V19 H-14 Z" fill="var(--bg-surface-2)" />
        <path d="M7,-19 V-12 H14 M-8,-5 H8 M-8,2 H8 M-8,9 H4" strokeWidth={1.2} />
      </g>
    );
  }
  return (
    <g {...line} strokeLinecap="round">
      <path d="M-9,-19 L7,8 M9,-19 L-7,8" strokeWidth={3} />
      <circle cx={-10} cy={13} r={5.5} />
      <circle cx={10} cy={13} r={5.5} />
    </g>
  );
}

/** The view: the last round above, the notebook below. */
const VIEW = { width: 340, height: 238 };
const ROUND = { y: 54, box: 27, you: 62, middle: 134, computer: 206, next: 300 };
const BOOK = { left: 4, title: 104, head: 122, top: 143, row: 32, label: 10, columns: [156, 226, 296], most: 13 };

/** One side's throw in its box, the winner's outlined in its colour. */
function Side({ x, name, item, hue, won }: { x: number; name: string; item?: number; hue: string; won: boolean }) {
  return (
    <g>
      <text x={x} y={18} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-current">
        {name}
      </text>
      <rect
        x={x - ROUND.box}
        y={ROUND.y - ROUND.box}
        width={2 * ROUND.box}
        height={2 * ROUND.box}
        rx={6}
        fill={hue}
        fillOpacity={won ? 0.25 : 0}
        stroke={won ? hue : "currentColor"}
        strokeOpacity={won ? 1 : 0.35}
        strokeWidth={won ? 2.4 : 1}
      />
      <g transform={`translate(${x},${ROUND.y})`}>
        <Item item={item} />
      </g>
    </g>
  );
}

/** The nine counts: a row for how the round before ended for the reader, a column for what came next. */
function Notebook({ game }: { game: Game }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.rockpaper.view.${key}`);
  const last = game.you.length - 1;
  const applies = last < 0 ? -1 : result(game.you[last], game.computer[last]);
  return (
    <g fontSize={10.5} className="fill-current">
      <text x={BOOK.label} y={BOOK.title} fontSize={11.5} fontWeight={600}>
        {v("notebook")}
      </text>
      {STEPS.map((step, i) => (
        <text key={step} x={BOOK.columns[i]} y={BOOK.head} textAnchor="middle">
          {v(`steps.${step}`)}
        </text>
      ))}
      {notebook(game.you, game.computer).map((row, r) => {
        const y = BOOK.top + r * BOOK.row;
        const all = row.reduce((sum, count) => sum + count, 0);
        return (
          <g key={RESULTS[r]}>
            {r === applies && (
              <rect
                x={BOOK.left}
                y={y - 15}
                width={VIEW.width - 2 * BOOK.left}
                height={30}
                rx={5}
                fill="none"
                stroke={hue(HUE.computer)}
                strokeWidth={1.8}
              />
            )}
            <text x={BOOK.label} y={y + 4}>
              {v(`after.${RESULTS[r]}`)}
            </text>
            {row.map((count, i) => (
              <g key={STEPS[i]}>
                <circle
                  cx={BOOK.columns[i] - 8}
                  cy={y}
                  r={all ? BOOK.most * Math.sqrt(count / all) : 0}
                  fill={hue(HUE.computer)}
                  fillOpacity={0.6}
                />
                <text x={BOOK.columns[i] + 10} y={y + 4}>
                  {formatNumber(count, 0, locale)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** The last round, what the computer has noted, and, where the reader looks into its cards, its next throw. */
export function GameView({ game, next }: { game: Game; next?: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.rockpaper.view.${key}`, o);
  const rounds = game.you.length;
  const [you, computer] = [game.you[rounds - 1], game.computer[rounds - 1]];
  const ended = rounds > 0 ? RESULTS[result(you, computer)] : null;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.rockpaper.view_game")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Side x={ROUND.you} name={v("you")} item={you} hue={hue(HUE.you)} won={ended === "win"} />
      <Side x={ROUND.computer} name={v("computer")} item={computer} hue={hue(HUE.computer)} won={ended === "loss"} />
      {ended && (
        <g fontSize={10.5} textAnchor="middle" className="fill-current">
          <text x={ROUND.middle} y={ROUND.y - 5}>
            {v("round", { round: formatNumber(rounds, 0, locale) })}
          </text>
          <text x={ROUND.middle} y={ROUND.y + 11} fontWeight={600}>
            {v(ended)}
          </text>
        </g>
      )}
      {next !== undefined && (
        <g data-testid="next">
          <text x={ROUND.next} y={18} fontSize={10.5} textAnchor="middle" className="fill-current">
            {v("next")}
          </text>
          <g transform={`translate(${ROUND.next},${ROUND.y})`} opacity={0.75}>
            <Item item={next} />
          </g>
        </g>
      )}
      <Notebook game={game} />
    </svg>
  );
}

const LEAD = { width: 340, height: 186, left: 34, right: 326, top: 12, foot: 146, points: 40 };

/** The computer's lead round by round, and how far pure chance mostly carries it. */
export function LeadChart({ game }: { game: Game }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rockpaper.lead.${key}`);
  const course = leads(game);
  // The axis grows by tens, so that it stays put for some rounds.
  const rounds = Math.max(ROUNDS, 10 * Math.ceil(game.you.length / 10));
  const reach = 5 * Math.ceil((1.15 * Math.max(luck(rounds), ...course.map(Math.abs))) / 5);
  const middle = (LEAD.top + LEAD.foot) / 2;
  const x = (n: number) => LEAD.left + (n / rounds) * (LEAD.right - LEAD.left);
  const y = (lead: number) => middle - (lead / reach) * (middle - LEAD.top);
  const at = (n: number, lead: number) => `${x(n).toFixed(1)},${y(lead).toFixed(1)}`;
  const steps = Array.from({ length: LEAD.points + 1 }, (_, i) => (i * rounds) / LEAD.points);
  const band = [...steps.map((n) => at(n, luck(n))), ...[...steps].reverse().map((n) => at(n, -luck(n)))];
  const end = course.length - 1;
  return (
    <svg
      viewBox={`0 0 ${LEAD.width} ${LEAD.height}`}
      role="img"
      aria-label={t("experiments.rockpaper.view_lead")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={band.join(" ")} fill="currentColor" fillOpacity={0.15} />
      <line x1={LEAD.left} x2={LEAD.right} y1={middle} y2={middle} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={LEAD.left} x2={LEAD.left} y1={LEAD.top} y2={LEAD.foot} stroke="currentColor" strokeOpacity={0.5} />
      <polyline
        points={course.map((lead, n) => at(n, lead)).join(" ")}
        fill="none"
        stroke={hue(HUE.computer)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={x(end)} cy={y(course[end])} r={3.5} fill={hue(HUE.computer)} />
      <g fontSize={10.5} className="fill-current">
        <text x={LEAD.left + 6} y={LEAD.top + 8}>
          {c("computer")}
        </text>
        <text x={LEAD.left + 6} y={LEAD.foot - 2}>
          {c("you")}
        </text>
        {[reach, 0, -reach].map((lead) => (
          <text key={lead} x={LEAD.left - 5} y={y(lead) + 4} textAnchor="end">
            {formatNumber(Math.abs(lead), 0, locale)}
          </text>
        ))}
        {[0, rounds / 2, rounds].map((n) => (
          <text key={n} x={x(n)} y={LEAD.foot + 16} textAnchor="middle">
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        <text x={(LEAD.left + LEAD.right) / 2} y={LEAD.foot + 33} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}

const HABITS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
const CHART = { width: 340, height: 206, left: 34, right: 324, top: 14, foot: 166 };

/** The mean lead after thirty rounds against the stand-in's habit: learnt on the way, and known from the start. */
export function HabitChart({ seed }: { seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rockpaper.habit.${key}`);
  const learnt = useMemo(() => HABITS.map((habit_pct) => figures({ habit_pct, seed }).lead), [seed]);
  const x = (habit: number) => CHART.left + (habit / 100) * (CHART.right - CHART.left);
  const y = (lead: number) => CHART.foot - (lead / ROUNDS) * (CHART.foot - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rockpaper.view_habit")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={y(luck(ROUNDS))}
        width={CHART.right - CHART.left}
        height={CHART.foot - y(luck(ROUNDS))}
        fill="currentColor"
        fillOpacity={0.12}
      />
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(100)}
        y2={y(ROUNDS)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline
        points={HABITS.map((habit, i) => `${x(habit)},${y(learnt[i])}`).join(" ")}
        fill="none"
        stroke={hue(HUE.computer)}
        strokeWidth={2}
      />
      {HABITS.map((habit, i) => (
        <circle key={habit} cx={x(habit)} cy={y(learnt[i])} r={3} fill={hue(HUE.computer)} />
      ))}
      <g fontSize={10.5} className="fill-current">
        <text x={x(66)} y={y(23.5)} textAnchor="end">
          {c("known")}
        </text>
        <text x={x(100)} y={y(10.2)} textAnchor="end">
          {c("learnt")}
        </text>
        <text x={x(100) - 5} y={y(0) - 6} textAnchor="end">
          {c("luck")}
        </text>
        {[0, 10, 20, 30].map((lead) => (
          <text key={lead} x={CHART.left - 5} y={y(lead) + 4} textAnchor="end">
            {formatNumber(lead, 0, locale)}
          </text>
        ))}
        {[0, 50, 100].map((habit) => (
          <text key={habit} x={x(habit)} y={CHART.foot + 16} textAnchor="middle">
            {formatNumber(habit, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.foot + 33} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}
