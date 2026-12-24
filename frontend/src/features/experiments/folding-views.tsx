/**
 * The drawings of the page of the thread that folds itself: `FoldView`, `FunnelChart`, `YearsChart`, `WarmthChart`, and
 * how a number too long to write is written (`power`).
 *
 * Apart from `folding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `folding-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/folding.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLDEST,
  FEWEST,
  HOTTEST,
  MOST,
  THREADS,
  UNIVERSE_YEARS,
  contactPairs,
  levinthal,
  share,
  type Beads,
  type Cells,
} from "./simulate/folding";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the beads that shun water, their contacts, the bead in the reader's hand. */
const SHUNS_HUE = 0;
const CONTACT_HUE = 3;
const CHOSEN_HUE = 2;

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const raised = (n: number) => String(n).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]);

/** Ten to the power `log` as a reader would write it: "0.39", "2,500", "2.7 · 10⁹⁵". */
export function power(log: number, locale: string): string {
  if (log < 5) return formatSig(10 ** log, locale, 2);
  let exponent = Math.floor(log);
  let front = 10 ** (log - exponent);
  if (front >= 9.95) [front, exponent] = [1, exponent + 1];
  return `${formatNumber(front, 1, locale)} · 10${raised(exponent)}`;
}

/** The thread's drawing in its own units: the room it keeps clear round it, and the widest and narrowest grid. */
const SCENE = { width: 440, height: 300, side: 32, top: 40, foot: 24, widest: 40 } as const;

/** From the grid to the drawing, the thread in its middle and as large as it fits. */
function projection(cells: Cells) {
  const [xs, ys] = [cells.map((c) => c[0]), cells.map((c) => c[1])];
  const [west, east] = [Math.min(...xs), Math.max(...xs)];
  const [south, north] = [Math.min(...ys), Math.max(...ys)];
  const room = [SCENE.width - 2 * SCENE.side, SCENE.height - SCENE.top - SCENE.foot];
  const step = Math.min(SCENE.widest, room[0] / Math.max(1, east - west), room[1] / Math.max(1, north - south));
  const middle = [SCENE.width / 2, SCENE.top + room[1] / 2];
  const at = ([x, y]: readonly [number, number]) =>
    [middle[0] + step * (x - (east + west) / 2), middle[1] - step * (y - (north + south) / 2)] as const;
  return { at, step };
}

/** The grid behind the thread, faint, its lines through the beads. */
function Grid({ origin, step }: { origin: readonly [number, number]; step: number }) {
  const lines = (from: number, to: number) => {
    const first = from - Math.floor(from / step) * step;
    return Array.from({ length: Math.floor((to - first) / step) + 1 }, (_, k) => first + k * step);
  };
  const across = lines(origin[0], SCENE.width).map((x) => `M${x.toFixed(1)},0 V${SCENE.height}`);
  const down = lines(origin[1], SCENE.height).map((y) => `M0,${y.toFixed(1)} H${SCENE.width}`);
  return <path d={[...across, ...down].join(" ")} stroke="currentColor" strokeOpacity={0.12} fill="none" />;
}

/**
 * The thread on its grid: full beads shun water, open ones do not, a dashed bar for every contact, a ring round the bead
 * in the reader's hand and a 1 in the first. `onPress` takes a bead into the hand.
 */
export function FoldView({
  beads,
  cells,
  goal,
  chosen = null,
  onPress,
}: {
  beads: Beads;
  cells: Cells;
  goal: number;
  chosen?: number | null;
  onPress?: (bead: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { at, step } = projection(cells);
  const places = cells.map(at);
  const pairs = contactPairs(beads, cells);
  const size = 0.29 * step;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.folding.view_fold")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Grid origin={places[0]} step={step} />
      <rect x={0} y={0} width={SCENE.width} height={26} fill="var(--bg-surface-2)" />
      <text x={12} y={18} fontSize={13} fontWeight={700} className="fill-current">
        {t("experiments.folding.scene.contacts", {
          now: formatNumber(pairs.length, 0, locale),
          goal: formatNumber(goal, 0, locale),
        })}
      </text>
      <polyline
        points={places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={Math.max(2.5, 0.13 * step)}
        strokeLinejoin="round"
      />
      {pairs.map(([i, j]) => (
        <line
          key={`${i}-${j}`}
          x1={places[i][0]}
          y1={places[i][1]}
          x2={places[j][0]}
          y2={places[j][1]}
          stroke={hue(CONTACT_HUE)}
          strokeWidth={Math.max(2.5, 0.12 * step)}
          strokeDasharray={`${(0.1 * step).toFixed(1)} ${(0.07 * step).toFixed(1)}`}
        />
      ))}
      {places.map(([x, y], i) => (
        <g key={i} onClick={onPress && (() => onPress(i))} className={onPress ? "cursor-pointer" : undefined}>
          {onPress && <circle cx={x} cy={y} r={step / 2} fill="transparent" />}
          <circle
            cx={x}
            cy={y}
            r={size}
            fill={THREADS[beads][i] === "H" ? hue(SHUNS_HUE) : "var(--bg-surface)"}
            stroke={THREADS[beads][i] === "H" ? "var(--bg-surface)" : "currentColor"}
            strokeWidth={THREADS[beads][i] === "H" ? 1 : 2}
          />
          {i === chosen && (
            <circle cx={x} cy={y} r={size + 3.5} fill="none" stroke={hue(CHOSEN_HUE)} strokeWidth={2.6} />
          )}
        </g>
      ))}
      <text
        x={places[0][0]}
        y={places[0][1] + 0.12 * step}
        fontSize={0.36 * step}
        fontWeight={700}
        textAnchor="middle"
        fill="var(--bg-surface)"
        pointerEvents="none"
      >
        1
      </text>
    </svg>
  );
}

/** The funnel in its own units: its rows, its middle and half its greatest width. */
const FUNNEL = { width: 360, height: 214, top: 28, rows: 178, tallest: 26, middle: 180, half: 104 } as const;
/** What a single shape's bar is wide, in powers of ten, so that it is seen. */
const ONE = 0.35;

/**
 * All shapes of the thread, sorted by their contacts, the fewest on top: each bar as wide as the power of ten of how many
 * there are, the number at its right. Coloured where the thread is now.
 */
export function FunnelChart({ counts, now }: { counts: readonly number[]; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = (key: string) => t(`experiments.folding.funnel.${key}`);
  const tall = Math.min(FUNNEL.tallest, FUNNEL.rows / counts.length);
  const most = Math.log10(Math.max(...counts)) + ONE;
  return (
    <svg
      viewBox={`0 0 ${FUNNEL.width} ${FUNNEL.height}`}
      role="img"
      aria-label={t("experiments.folding.view_funnel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={10} className="fill-current">
        <text x={8} y={15}>
          {f("contacts")}
        </text>
        <text x={352} y={15} textAnchor="end">
          {f("shapes")}
        </text>
      </g>
      {counts.map((count, k) => {
        const half = (FUNNEL.half * (Math.log10(count) + ONE)) / most;
        const y = FUNNEL.top + k * tall;
        const bold = k === now ? 700 : 400;
        return (
          <g key={k} fontSize={10}>
            <rect
              x={FUNNEL.middle - half}
              y={y}
              width={2 * half}
              height={tall - 2}
              rx={2}
              fill={k === now ? hue(CONTACT_HUE) : "currentColor"}
              fillOpacity={k === now ? 1 : 0.35}
            />
            <text x={60} y={y + tall / 2 + 2.5} textAnchor="end" fontWeight={bold} className="fill-current">
              {formatNumber(k, 0, locale)}
            </text>
            <text x={352} y={y + tall / 2 + 2.5} textAnchor="end" fontWeight={bold} className="fill-current">
              {formatNumber(count, 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Both line charts in their own units. */
const CHART = { width: 360, height: 210, left: 48, right: 346, top: 24, base: 172 } as const;

/** The axes, their ticks and their names. */
function Axes({
  across,
  up,
  names,
}: {
  across: readonly (readonly [number, string])[];
  up: readonly (readonly [number, string])[];
  names: readonly [string, string];
}) {
  return (
    <g fontSize={10} className="fill-current">
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {up.map(([y, word]) => (
        <text key={word} x={CHART.left - 5} y={y + 3.5} textAnchor="end">
          {word}
        </text>
      ))}
      {across.map(([x, word]) => (
        <text key={word} x={x} y={CHART.base + 13} textAnchor="middle">
          {word}
        </text>
      ))}
      <text x={8} y={13}>
        {names[0]}
      </text>
      <text x={CHART.right} y={CHART.base + 29} textAnchor="end">
        {names[1]}
      </text>
    </g>
  );
}

/** The years' axis, in powers of ten. */
const YEARS = { low: -1, high: 125 } as const;

/** How many years it takes to try every shape, over the protein's length, the years in powers of ten; dashed the age of
 *  the universe; the dot is the reader's protein. */
export function YearsChart({ residues }: { residues: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y9 = (key: string) => t(`experiments.folding.years.${key}`);
  const x = (n: number) => CHART.left + ((n - FEWEST) / (MOST - FEWEST)) * (CHART.right - CHART.left);
  const y = (log: number) => CHART.base - ((log - YEARS.low) / (YEARS.high - YEARS.low)) * (CHART.base - CHART.top);
  const age = y(Math.log10(UNIVERSE_YEARS));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.folding.view_years")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        across={[20, 50, 100, 150].map((n) => [x(n), formatNumber(n, 0, locale)])}
        up={[
          [y(0), "1"],
          [y(50), `10${raised(50)}`],
          [y(100), `10${raised(100)}`],
        ]}
        names={[y9("up"), y9("across")]}
      />
      <line x1={CHART.left} y1={age} x2={CHART.right} y2={age} stroke="currentColor" strokeDasharray="5 3" />
      <text x={CHART.right} y={age - 5} fontSize={10} textAnchor="end" className="fill-current">
        {y9("universe")}
      </text>
      <line
        x1={x(FEWEST)}
        y1={y(levinthal(FEWEST)[1])}
        x2={x(MOST)}
        y2={y(levinthal(MOST)[1])}
        stroke={hue(SHUNS_HUE)}
        strokeWidth={2.6}
      />
      <circle
        cx={x(residues)}
        cy={y(levinthal(residues)[1])}
        r={6}
        fill={hue(CONTACT_HUE)}
        stroke="var(--bg-surface)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The threads in the chart of the warmth, their hues and strokes. */
const CURVES: readonly { beads: Beads; hue: number; dash?: string }[] = [
  { beads: 8, hue: 2, dash: "2 3" },
  { beads: 13, hue: 3, dash: "7 3" },
  { beads: 20, hue: 0 },
];

/** The share of the time a thread spends in a best shape in the long run, over the temperature, for three threads; the
 *  upright line is the reader's temperature. */
export function WarmthChart({ temperature }: { temperature: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.folding.warmth.${key}`, o);
  const x = (warm: number) => CHART.left + (warm / HOTTEST) * (CHART.right - CHART.left);
  const y = (part: number) => CHART.base - part * (CHART.base - CHART.top);
  const steps = Array.from({ length: 96 }, (_, k) => COLDEST + (k * (HOTTEST - COLDEST)) / 95);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.folding.view_warmth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={[0, 0.5, 1, 1.5, 2].map((v) => [x(v), formatNumber(v, 1, locale)])}
        up={[0, 0.5, 1].map((v) => [y(v), `${formatNumber(100 * v, 0, locale)} %`])}
        names={[w("up"), w("across")]}
      />
      <line
        x1={x(temperature)}
        y1={CHART.top}
        x2={x(temperature)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {CURVES.map(({ beads, hue: own, dash }, row) => (
        <g key={beads} fontSize={10}>
          <polyline
            points={steps.map((v) => `${x(v).toFixed(1)},${y(share(beads, v)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(own)}
            strokeWidth={2.4}
            strokeDasharray={dash}
          />
          <rect x={222} y={36 + row * 18} width={122} height={16} fill="var(--bg-surface-2)" />
          <line
            x1={226}
            y1={44 + row * 18}
            x2={256}
            y2={44 + row * 18}
            stroke={hue(own)}
            strokeWidth={2.4}
            strokeDasharray={dash}
          />
          <text x={262} y={47.5 + row * 18} className="fill-current">
            {w("beads", { n: formatNumber(beads, 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
