/**
 * The drawings of the page "The best schools are small, and the worst too": `LeagueView`, a year's hundred schools by size and share
 * passed with the funnel of chance; `FifthsView`, from which sizes the best and the worst came; `ChanceView`, how likely a share far
 * off is by luck alone.
 *
 * Apart from `smallvillages-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `smallvillages-sections.tsx` the text below it.
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { SmallvillagesRequest } from "@/shared/types/experiments";
import {
  GROUP,
  LIMIT,
  PICKED,
  SCHOOLS,
  extremes,
  spread,
  type School,
  type Tally,
  type Year,
} from "./simulate/smallvillages";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the best and the worst, on every drawing of the page. */
const HUE = { best: 0, worst: 1 } as const;

const WIDTH = 410;
const HEIGHT = 334;
/** The league's field: the first school's place, the pitch from one to the next, and where 100 % and 0 % lie. */
const FIELD = { left: 44, pitch: 3.4, top: 28, foot: 288 } as const;
const RIGHT = FIELD.left + FIELD.pitch * SCHOOLS;
/** The schools whose size stands under the axis. */
const TICKS = [0, 24, 49, 74, 99] as const;

const across = (school: number) => FIELD.left + FIELD.pitch * (school + 0.5);
const upTo = (share: number) => FIELD.foot - (FIELD.foot - FIELD.top) * Math.min(1, Math.max(0, share));

/** One year of the league. */
export interface Scene {
  setup: SmallvillagesRequest;
  schools: readonly School[];
  now: Year;
  chosen: number;
}

export function LeagueView({ scene, onPick }: { scene: Scene; onPick?: (school: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { setup, schools, now, chosen } = scene;
  const places = schools.map(({ size }, i) => ({ x: across(i), y: upTo(now.passed[i] / size) }));
  const best = new Set(now.ranking.slice(0, PICKED));
  const worst = new Set(now.ranking.slice(-PICKED));
  const limit = (side: 1 | -1) =>
    schools.map(({ size }, i) => `${across(i)} ${upTo(setup.chance + side * LIMIT * spread(size, setup.chance))}`);
  const [above, below] = [limit(1), limit(-1)];
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The picture keeps its shape in the middle of its box (`xMidYMid meet`).
    const scale = Math.min(box.width / WIDTH, box.height / HEIGHT);
    if (!(scale > 0)) return;
    const x = (event.clientX - box.left - box.width / 2) / scale + WIDTH / 2;
    const y = (event.clientY - box.top - box.height / 2) / scale + HEIGHT / 2;
    const far = places.map((place) => Math.hypot(place.x - x, place.y - y));
    const nearest = far.indexOf(Math.min(...far));
    if (far[nearest] < 24) onPick?.(nearest);
  };
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.smallvillages.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-pointer" : ""}`}
      onClick={onPick && pick}
    >
      <path d={`M${above.join("L")}L${[...below].reverse().join("L")}Z`} fill="currentColor" fillOpacity={0.1} />
      <path
        d={`M${above.join("L")}M${below.join("L")}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray="5 4"
      />
      <line x1={FIELD.left} x2={RIGHT} y1={upTo(setup.chance)} y2={upTo(setup.chance)} stroke="currentColor" />
      <path d={`M${FIELD.left} ${FIELD.top}V${FIELD.foot}H${RIGHT}`} fill="none" stroke="currentColor" />
      {places.map((place, i) => (
        <Mark key={i} {...place} kind={best.has(i) ? "best" : worst.has(i) ? "worst" : "middle"} />
      ))}
      <circle
        cx={places[chosen].x}
        cy={places[chosen].y}
        r={10}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2.5}
      />
      <g fontSize={12} className="fill-current">
        <text x={6} y={16}>
          {t("experiments.smallvillages.axes.passed")}
        </text>
        {[0, 25, 50, 75, 100].map((percent) => (
          <text key={percent} x={FIELD.left - 6} y={upTo(percent / 100) + 4} textAnchor="end">
            {percent}
          </text>
        ))}
        {TICKS.map((school) => (
          <text key={school} x={across(school)} y={FIELD.foot + 17} textAnchor="middle">
            {formatNumber(schools[school].size, 0, locale)}
          </text>
        ))}
        <text x={(FIELD.left + RIGHT) / 2} y={FIELD.foot + 36} textAnchor="middle">
          {t("experiments.smallvillages.axes.size")}
        </text>
      </g>
    </svg>
  );
}

/** A school: a triangle pointing up for one of the ten best, down for one of the ten worst, a dot for the rest. */
function Mark({ x, y, kind }: { x: number; y: number; kind: "best" | "worst" | "middle" }) {
  const hue = useChartHue();
  if (kind === "middle") return <circle cx={x} cy={y} r={3} fill="currentColor" fillOpacity={0.6} />;
  const tip = kind === "best" ? -7 : 7;
  return (
    <path
      d={`M${x} ${y + tip}L${x + 6.5} ${y - tip * 0.6}H${x - 6.5}Z`}
      fill={hue(HUE[kind])}
      stroke="var(--bg-surface-2)"
      strokeWidth={0.8}
    />
  );
}

const BARS = { width: 360, height: 226, foot: 184, left: 12, right: 348, high: 154 } as const;

/** Two bars for every group, the best's and the worst's, in per cent, each with its number; and, if asked, a broken line at a value. */
function PairBars({
  label,
  axis,
  groups,
  most,
  even,
  digits,
}: {
  label: string;
  axis: string;
  groups: readonly { name: string; best: number; worst: number }[];
  /** The value that fills the height. */
  most: number;
  even?: number;
  digits: (percent: number) => number;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const pitch = (BARS.right - BARS.left) / groups.length;
  const wide = pitch * 0.42;
  const high = (percent: number) => (BARS.high * percent) / most;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={label}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {groups.map((bars, i) => {
        const middle = BARS.left + pitch * (i + 0.5);
        return (["best", "worst"] as const).map((kind) => (
          <rect
            key={`${i}-${kind}`}
            x={kind === "best" ? middle - wide : middle + 1}
            y={BARS.foot - high(bars[kind])}
            width={wide - 1}
            height={high(bars[kind])}
            fill={hue(HUE[kind])}
          />
        ));
      })}
      {even !== undefined && (
        <line
          x1={BARS.left}
          x2={BARS.right}
          y1={BARS.foot - high(even)}
          y2={BARS.foot - high(even)}
          stroke="var(--text-primary)"
          strokeDasharray="5 4"
        />
      )}
      <line x1={BARS.left} x2={BARS.right} y1={BARS.foot} y2={BARS.foot} stroke="currentColor" />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {groups.map(({ name, ...bars }, i) => {
          const middle = BARS.left + pitch * (i + 0.5);
          return (
            <g key={i}>
              {(["best", "worst"] as const).map((kind) => (
                <text
                  key={kind}
                  x={middle + (kind === "best" ? -wide / 2 : wide / 2)}
                  y={BARS.foot - high(bars[kind]) - 5}
                  fill="var(--text-primary)"
                  // A ground, so that the broken line does not run through the number.
                  stroke="var(--bg-surface-2)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  className="tabular-nums"
                >
                  {formatNumber(bars[kind], digits(bars[kind]), locale)}
                </text>
              ))}
              <text x={middle} y={BARS.foot + 16}>
                {name}
              </text>
            </g>
          );
        })}
        <text x={BARS.width / 2} y={BARS.foot + 34}>
          {axis}
        </text>
      </g>
    </svg>
  );
}

/** What the two colours of `PairBars` stand for. */
function BarsLegend({ words }: { words: "fifths" | "chance" }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (kind: "best" | "worst") => ({
    key: kind,
    label: t(`experiments.smallvillages.${words}.${kind}`),
    color: hue(HUE[kind]),
  });
  return <StaticLegend entries={seriesLegendEntries([entry("best"), entry("worst")])} />;
}

/** From which fifth of the sizes the ten best and the ten worst came, in per cent of their places over all years so far. */
export function FifthsView({ schools, tally, years }: { schools: readonly School[]; tally: Tally; years: number }) {
  const { t } = useTranslation();
  const percent = (places: number) => (100 * places) / (PICKED * years);
  const groups = tally.best.map((places, i) => {
    const [from, to] = [schools[GROUP * i].size, schools[GROUP * (i + 1) - 1].size];
    return { name: from < to ? `${from}–${to}` : String(from), best: percent(places), worst: percent(tally.worst[i]) };
  });
  return (
    <figure className="space-y-1">
      <PairBars
        label={t("experiments.smallvillages.fifths.view")}
        axis={t("experiments.smallvillages.fifths.axis")}
        groups={groups}
        most={100}
        even={(100 * GROUP) / SCHOOLS}
        digits={() => 0}
      />
      <BarsLegend words="fifths" />
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.smallvillages.fifths.caption")}
      </figcaption>
    </figure>
  );
}

/** The sizes of `ChanceView`, and the chance to pass it is drawn for. */
const SIZES = [10, 20, 50, 100, 200, 500, 1000] as const;
const EXAMPLE = 0.6;

/** How likely a share ten points or more above or below the true chance is by luck alone, for schools of seven sizes. */
export function ChanceView() {
  const { t } = useTranslation();
  const groups = SIZES.map((size) => {
    const [worst, best] = extremes(size, EXAMPLE);
    return { name: String(size), best: 100 * best, worst: 100 * worst };
  });
  return (
    <figure className="mx-auto w-full max-w-md space-y-1">
      <PairBars
        label={t("experiments.smallvillages.chance.view")}
        axis={t("experiments.smallvillages.chance.axis")}
        groups={groups}
        most={40}
        digits={(percent) => (percent < 10 ? 1 : 0)}
      />
      <BarsLegend words="chance" />
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.smallvillages.chance.caption")}
      </figcaption>
    </figure>
  );
}
