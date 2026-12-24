/**
 * The drawings of the moth that turned black: `BarkView` (a hundred moths on a
 * trunk, black with soot or clean), `CourseView` (the share of dark ones over the
 * years, with the counts at Caldy Common) and `RaceView` (the trick: a dominant dark
 * gene against a recessive one).
 *
 * Apart from `moth-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `moth-sections.tsx` the text
 * below it. Every share drawn is the port's (`simulate/moth.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CALDY,
  CALDY_FIRST_YEAR,
  FIRST_YEAR,
  hidden,
  LAST_YEAR,
  race,
  RACE_YEARS,
  seen,
  type Place,
} from "./simulate/moth";
import { STAGE, VIEW_FRAME } from "./stage";

const DARK_HUE = 0;
const COUNT_HUE = 1;
const RECESSIVE_HUE = 2;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** The bark and the moths have the colours of the thing, the same in the light and the dark theme. */
const BARK = {
  sooty: { ground: "#39332e", crack: "#241f1c", patch: null },
  clean: { ground: "#c6c1b1", crack: "#8f8877", patch: "#e2dfd0" },
} as const;
const WINGS = {
  dark: { fill: "#1f1a18", edge: "#574d46", mark: "#443b36" },
  pale: { fill: "#e9e6d9", edge: "#8d8674", mark: "#3b352f" },
} as const;
const HIDDEN_DOT = "#ffd95e";

const SCENE = { width: 560, height: 300, top: 28 };
const COLUMNS = 10;
/** So many moths are drawn: one for each per cent. */
const MOTHS = 100;

/** A fixed scatter from -1 to 1: the same moth sits in the same place at every render. */
const scatter = (i: number, salt: number) => {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return 2 * (s - Math.floor(s)) - 1;
};

/** Each moth's place on the bark, and its rank: the lowest ranks are the dark ones. */
const PLACES = Array.from({ length: MOTHS }, (_, i) => {
  const cell = { w: SCENE.width / COLUMNS, h: (SCENE.height - SCENE.top) / (MOTHS / COLUMNS) };
  const row = Math.floor(i / COLUMNS);
  const shift = row % 2 ? 0.14 : -0.14;
  return {
    // Wings are 20 to a side, and none is cut off at the trunk's edge.
    x: Math.min(SCENE.width - 21, Math.max(21, ((i % COLUMNS) + 0.5 + shift + 0.12 * scatter(i, 1)) * cell.w)),
    y: SCENE.top + (row + 0.5 + 0.08 * scatter(i, 2)) * cell.h,
    turn: 26 * scatter(i, 3),
    // 37 and 100 have no common divisor, so every rank comes once, far from its neighbours.
    rank: (i * 37 + 11) % MOTHS,
  };
});

/** Cracks and lichen: where they lie on the trunk. */
const CRACKS = Array.from({ length: 26 }, (_, i) => {
  const [x, y] = [(0.5 + 0.5 * scatter(i, 4)) * SCENE.width, SCENE.top + (0.5 + 0.5 * scatter(i, 5)) * 262];
  return `M${x.toFixed(0)},${y.toFixed(0)}q${(6 * scatter(i, 6)).toFixed(0)},14 ${(9 * scatter(i, 7)).toFixed(0)},${(34 + 16 * scatter(i, 8)).toFixed(0)}`;
}).join("");
const PATCHES = Array.from({ length: 30 }, (_, i) => ({
  cx: (0.5 + 0.5 * scatter(i, 9)) * SCENE.width,
  cy: SCENE.top + (0.5 + 0.5 * scatter(i, 10)) * (SCENE.height - SCENE.top),
  rx: 17 + 9 * scatter(i, 11),
  ry: 9 + 4 * scatter(i, 12),
}));

/** How many of the hundred are dark, and how many of those carry a pale gene. */
function countOf(darkGenes: number) {
  const dark = Math.round(MOTHS * seen(darkGenes));
  return { dark, carriers: Math.min(dark, Math.round(MOTHS * seen(darkGenes) * hidden(darkGenes))) };
}

/** One moth at rest, its wings spread flat on the bark. */
function Moth({ x, y, turn, dark, carrier }: { x: number; y: number; turn: number; dark: boolean; carrier: boolean }) {
  const { fill, edge, mark } = WINGS[dark ? "dark" : "pale"];
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`}>
      <path
        d="M0,-6C-7,-7 -16,-5 -20,1C-17,4 -13,5 -10,5C-8,9 -3,9 0,6C3,9 8,9 10,5C13,5 17,4 20,1C16,-5 7,-7 0,-6Z"
        fill={fill}
        stroke={edge}
        strokeWidth={0.8}
      />
      <path d="M-14,-2l2,3l-2,2M-8,-4l2,4l-2,4M14,-2l-2,3l2,2M8,-4l-2,4l2,4" fill="none" stroke={mark} />
      {!dark && (
        <g fill={mark}>
          <circle cx={-11} cy={-2.5} r={0.9} />
          <circle cx={-4} cy={3.5} r={0.9} />
          <circle cx={11} cy={-2.5} r={0.9} />
          <circle cx={4} cy={3.5} r={0.9} />
        </g>
      )}
      <ellipse cx={0} cy={0.5} rx={2} ry={6} fill={dark ? fill : mark} fillOpacity={dark ? 1 : 0.55} />
      {carrier && (
        <circle data-hidden cx={0} cy={0} r={3.4} fill={HIDDEN_DOT} stroke={WINGS.dark.fill} strokeWidth={0.8} />
      )}
    </g>
  );
}

/** The trunk: its cracks, and lichen where the air is clean. */
function Bark({ clean }: { clean: boolean }) {
  const { ground, crack, patch } = BARK[clean ? "clean" : "sooty"];
  return (
    <g clipPath="url(#moth-bark)">
      <rect x={0} y={SCENE.top} width={SCENE.width} height={SCENE.height - SCENE.top} fill={ground} />
      {patch && PATCHES.map((at, k) => <ellipse key={k} {...at} fill={patch} />)}
      <path d={CRACKS} fill="none" stroke={crack} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/**
 * A hundred moths on a trunk in `year`, as many dark ones as there are per cent. The
 * well hidden ones are hard to see on purpose: so they are for the birds. `reveal`
 * puts a dot on each dark one that carries a pale gene.
 */
export function BarkView({
  genes,
  year,
  place,
  reveal,
}: {
  genes: number;
  year: number;
  place: Place;
  reveal: boolean;
}) {
  const { t } = useTranslation();
  const { dark, carriers } = countOf(genes);
  const clean = year >= place.clears;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.moth.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.moth.view_bark")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="moth-bark">
          <rect x={0} y={SCENE.top} width={SCENE.width} height={SCENE.height - SCENE.top} rx={6} />
        </clipPath>
      </defs>
      <Bark clean={clean} />
      {PLACES.map(({ x, y, turn, rank }) => (
        <Moth
          key={rank}
          {...{ x, y, turn }}
          dark={rank < dark}
          carrier={reveal && rank < dark && rank >= dark - carriers}
        />
      ))}
      <text x={10} y={19} fontSize={15} className="fill-current">
        {s(clean ? "clean" : "sooty", { year: String(year) })}
      </text>
      <text x={SCENE.width - 10} y={19} fontSize={15} textAnchor="end" className="fill-current">
        {s("dark", { n: String(dark) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 30, right: 310, base: 160, top: 24 };
const yOf = (share: number) => CHART.base - share * (CHART.base - CHART.top);
const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two axes with their words; the shares are per cent. */
function Axes({ along, ticks }: { along: string; ticks: readonly { x: number; text: string }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={CHART.left - 4} y={yOf(share) + 3} textAnchor="end">
          {formatNumber(100 * share, 0, locale)}
        </text>
      ))}
      {ticks.map(({ x, text }) => (
        <text key={text} x={x} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={11}>
        {t("experiments.moth.chart.axis_dark")}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const yearX = (year: number) =>
  CHART.left + ((year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)) * (CHART.right - CHART.left);
/** A stretch of air narrower than this has no room for its words. */
const ROOM = 66;

/**
 * The share of dark moths over the years, thick up to now and thin beyond; behind it
 * the sooty years, and as dots what was counted at Caldy Common.
 */
export function CourseView({ course, year, place }: { course: readonly number[]; year: number; place: Place }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moth.chart.${key}`);
  const line = course.map((genes, i) => [yearX(FIRST_YEAR + i), yOf(seen(genes))] as const);
  const now = year - FIRST_YEAR;
  const clears = yearX(place.clears);
  const words = [
    { key: "sooty", from: CHART.left, to: clears },
    { key: "clean", from: clears, to: CHART.right },
  ].filter(({ from, to }) => to - from >= ROOM);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.moth.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={clears - CHART.left}
        height={CHART.base - CHART.top}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <Axes along={c("axis_year")} ticks={[1850, 1900, 1950, 2000].map((y) => ({ x: yearX(y), text: String(y) }))} />
      {CALDY.map(([dark, pale], i) => (
        <circle
          key={i}
          cx={yearX(CALDY_FIRST_YEAR + i)}
          cy={yOf(dark / (dark + pale))}
          r={1.9}
          fill={hue(COUNT_HUE)}
          fillOpacity={0.9}
        />
      ))}
      <polyline points={points(line)} fill="none" stroke={hue(DARK_HUE)} strokeWidth={1.1} strokeOpacity={0.7} />
      <polyline points={points(line.slice(0, now + 1))} fill="none" stroke={hue(DARK_HUE)} strokeWidth={2.4} />
      <circle cx={line[now][0]} cy={line[now][1]} r={4.2} fill={hue(DARK_HUE)} />
      {words.map(({ key, from, to }) => (
        <text
          key={key}
          x={(from + to) / 2}
          y={yOf(0.42)}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
          {...HALO}
        >
          {c(key)}
        </text>
      ))}
    </svg>
  );
}

/** The race's axis: from the first year on, every step ten times as long. */
const raceX = (year: number) => CHART.left + (Math.log(year) / Math.log(RACE_YEARS)) * (CHART.right - CHART.left);

/**
 * One dark gene among a thousand, twice: dominant, as it is, and recessive, as it
 * might have been. The same advantage; what differs is whether the birds see it.
 */
export function RaceView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.moth.race.${key}`, o);
  const runs = useMemo(
    () =>
      ([false, true] as const).map((recessive) => {
        const shares = race(recessive);
        return { recessive, shares, half: shares.findIndex((share) => share >= 0.5) };
      }),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.moth.view_race")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        along={c("axis_years")}
        ticks={[1, 10, 100, 1000].map((year) => ({ x: raceX(year), text: String(year) }))}
      />
      {runs.map(({ recessive, shares, half }) => {
        const stroke = hue(recessive ? RECESSIVE_HUE : DARK_HUE);
        // One under the other: side by side the two would meet in the middle.
        const y = yOf(recessive ? 0.24 : 0.62);
        const at = { x: raceX(half) + (recessive ? -8 : 8), textAnchor: recessive ? "end" : "start" } as const;
        return (
          <g key={String(recessive)}>
            <polyline
              points={points(shares.slice(1).map((share, i) => [raceX(i + 1), yOf(share)] as const))}
              fill="none"
              stroke={stroke}
              strokeWidth={2.2}
            />
            <circle cx={raceX(half)} cy={yOf(shares[half])} r={3.4} fill={stroke} />
            <g fontSize={9.5} className="fill-current">
              <text {...at} y={y}>
                {c(recessive ? "recessive" : "dominant")}
              </text>
              <text {...at} y={y + 12}>
                {c("half", { years: String(half) })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
