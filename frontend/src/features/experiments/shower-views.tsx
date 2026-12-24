/**
 * The drawings of the shower's page: `SceneView`, `RunChart`, `TrickView`.
 *
 * The page (`shower-page.tsx`) holds the state and the play,
 * `shower-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/shower.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { heatColour } from "./egg-views";
import { COLD_C, COMFORT_C, delayS, feltC, HOT_C, mixedAt, STEP_S, WANTED_C, type Shower } from "./simulate/shower";
import { STAGE, VIEW_FRAME } from "./stage";

const HEAD_HUE = 0;
const TAP_HUE = 2;
const RIGHT_HUE = 4;

/** The tap's past, how many steps it has run, and the part of a step left over (`shower-page.tsx`). */
export interface Run {
  taps: readonly number[];
  steps: number;
  rest: number;
}

/** The water's colour: the egg's scale, from the coldest the tap mixes to the hottest. */
const waterColour = (c: number) => heatColour(((c - COLD_C) / (HOT_C - COLD_C)) * 100);

/** The scene in its own units, and the pipe's corners from the tap to the head. */
const SCENE = { width: 400, height: 300, floor: 286, tapX: 60, tapY: 226, headX: 330, headY: 84, parts: 80 } as const;
const PIPE: readonly (readonly [number, number])[] = [
  [SCENE.tapX, SCENE.tapY - 14],
  [SCENE.tapX, 140],
  [270, 140],
  [270, 100],
  [100, 100],
  [100, 60],
  [SCENE.headX, 60],
  [SCENE.headX, SCENE.headY],
];
const LEGS = PIPE.slice(1).map(([x, y], k) => Math.abs(x - PIPE[k][0]) + Math.abs(y - PIPE[k][1]));
const LENGTH = LEGS.reduce((sum, leg) => sum + leg, 0);
/** Where the water's pieces meet, as shares of the way: evenly, and at every corner, which a piece would cut. */
const JOINTS = [
  ...Array.from({ length: SCENE.parts + 1 }, (_, k) => k / SCENE.parts),
  ...LEGS.slice(1).map((_, k) => LEGS.slice(0, k + 1).reduce((sum, leg) => sum + leg, 0) / LENGTH),
].sort((a, b) => a - b);

/** The point of the pipe a share of the way from the tap to the head. */
function along(share: number): readonly [number, number] {
  let left = share * LENGTH;
  for (let k = 0; k < LEGS.length; k++) {
    if (left <= LEGS[k]) {
      const [[x0, y0], [x1, y1]] = [PIPE[k], PIPE[k + 1]];
      return [x0 + ((x1 - x0) * left) / LEGS[k], y0 + ((y1 - y0) * left) / LEGS[k]];
    }
    left -= LEGS[k];
  }
  return PIPE[PIPE.length - 1];
}

/** The water in the pipe: a piece as warm as the tap mixed it when it went in. */
function Pipe({ taps, delay }: { taps: readonly number[]; delay: number }) {
  const outline = PIPE.map(([x, y]) => `${x},${y}`).join(" ");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={outline} stroke="currentColor" strokeWidth={17} />
      {JOINTS.slice(1).map((to, k) => {
        const from = JOINTS[k];
        const [x1, y1] = along(from);
        const [x2, y2] = along(to);
        const c = mixedAt(taps, ((from + to) / 2) * delay);
        return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={waterColour(c)} strokeWidth={13} />;
      })}
    </g>
  );
}

/** The tap: its lever from cold on the left to hot on the right. */
function Tap({ c }: { c: number }) {
  const { tapX: x, tapY: y } = SCENE;
  const end = (share: number, r: number) => {
    const turn = ((share - 0.5) * 2 * Math.PI) / 3;
    return [x + r * Math.sin(turn), y + r * Math.cos(turn)] as const;
  };
  const [hx, hy] = end((c - COLD_C) / (HOT_C - COLD_C), 32);
  return (
    <g>
      {[COLD_C, HOT_C].map((stop, k) => {
        const [cx, cy] = end(k, 42);
        return <circle key={stop} cx={cx} cy={cy} r={5} fill={waterColour(stop)} />;
      })}
      <line x1={x} y1={y} x2={hx} y2={hy} stroke="currentColor" strokeWidth={8} strokeLinecap="round" />
      <circle cx={x} cy={y} r={15} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

/** The shower head, its jets as warm as what arrives, and whoever stands under it, content only if it is right. */
function Bather({ c, clock }: { c: number; clock: number }) {
  const { headX: x, headY: y, floor } = SCENE;
  const content = Math.abs(c - WANTED_C) <= COMFORT_C;
  return (
    <g>
      <path d={`M${x - 10},${y} h20 l16,14 h-52 z`} className="fill-current" />
      <g stroke={waterColour(c)} strokeWidth={4} strokeLinecap="round" strokeDasharray="9 13">
        {[-34, -26, 26, 34].map((dx) => (
          <line
            key={dx}
            x1={x + dx * 0.6}
            y1={y + 20}
            x2={x + dx}
            y2={floor - 6}
            strokeDashoffset={-((clock * 90) % 22) + Math.abs(dx)}
          />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
        <circle cx={x} cy={140} r={15} fill="var(--bg-surface-2)" />
        <path d={`M${x},155 V218 M${x},218 L${x - 10},${floor} M${x},218 L${x + 10},${floor}`} />
        <path
          d={content ? `M${x},172 L${x - 14},204 M${x},172 L${x + 14},204` : `M${x},172 L${x - 14},186 L${x + 6},192`}
        />
        <path d={content ? `M${x - 6},145 q6,6 12,0` : `M${x - 6},148 q6,-6 12,0`} strokeWidth={2} />
      </g>
      <circle cx={x - 5} cy={136} r={1.8} className="fill-current" />
      <circle cx={x + 5} cy={136} r={1.8} className="fill-current" />
    </g>
  );
}

/**
 * The tap, the pipe with the water under way in it, each piece coloured by what
 * the tap mixed when it went in, and whoever stands under what arrives. For the
 * visitor's own hand the tap says how far it is turned, not what it mixes.
 */
export function SceneView({ shower, run }: { shower: Shower; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const delay = delayS(shower);
  const head = mixedAt(run.taps, delay);
  const tap = run.taps[run.taps.length - 1];
  const degrees = (c: number) => `${formatNumber(c, 1, locale)} °C`;
  const turned = `${formatNumber((100 * (tap - COLD_C)) / (HOT_C - COLD_C), 0, locale)} %`;
  const word = (key: string, o?: Record<string, string>) => t(`experiments.shower.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shower.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={SCENE.floor} x2={SCENE.width - 10} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      <Pipe taps={run.taps} delay={delay} />
      <Tap c={tap} />
      <Bather c={head} clock={run.steps * STEP_S + run.rest} />
      <g className="fill-current" fontSize={14}>
        <text x={12} y={26}>
          {word("pipe", { m: formatNumber(shower.pipe_m, 1, locale), s: formatNumber(delay, 1, locale) })}
        </text>
        <text x={286} y={178} textAnchor="end">
          {word("head")}
        </text>
        <text x={286} y={197} textAnchor="end" fontSize={17} fontWeight={700}>
          {degrees(head)}
        </text>
        <text x={112} y={226}>
          {word("tap")}
        </text>
        <text x={112} y={245} fontSize={17} fontWeight={700}>
          {shower.hand === "own" ? turned : degrees(tap)}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame, in their own units: seconds across, degrees up. */
const CHART = {
  width: 340,
  height: 196,
  left: 34,
  right: 330,
  top: 26,
  base: 160,
  low: 5,
  high: 65,
  span: 90,
} as const;
const chartX = (s: number) => CHART.left + (s / CHART.span) * (CHART.right - CHART.left);
const chartY = (c: number) => CHART.base - ((c - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
const curve = (cs: readonly number[], every: number) =>
  cs.map((c, k) => `${chartX(k * every).toFixed(1)},${chartY(c).toFixed(1)}`).join(" ");

/** The axes, the band in which the water is right, and the seconds from `from` on. */
function Axes({ from }: { from: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base, span } = CHART;
  const first = Math.ceil(from / 30) * 30;
  const seconds = [0, 1, 2, 3].map((k) => first + 30 * k).filter((s) => s <= from + span + 1e-6);
  return (
    <g fontSize={11} className="fill-current">
      <rect
        x={left}
        y={chartY(WANTED_C + COMFORT_C)}
        width={right - left}
        height={chartY(WANTED_C - COMFORT_C) - chartY(WANTED_C + COMFORT_C)}
        fill={hue(RIGHT_HUE)}
        fillOpacity={0.35}
      />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[COLD_C, WANTED_C, HOT_C].map((c) => (
        <text key={c} x={left - 5} y={chartY(c) + 4} textAnchor="end">
          {c}
        </text>
      ))}
      {seconds.map((s) => (
        <text key={s} x={Math.min(chartX(s - from), right - 6)} y={base + 14} textAnchor="middle">
          {s}
        </text>
      ))}
      <text x={6} y={15}>
        {t("experiments.shower.chart.axis_c")}
      </text>
      <text x={right} y={base + 30} textAnchor="end">
        {t("experiments.shower.chart.axis_s")}
      </text>
    </g>
  );
}

/** The last ninety seconds: what the tap mixed, dashed, and what arrived at the head, a delay later. */
export function RunChart({ shower, run }: { shower: Shower; run: Run }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = run.steps * STEP_S;
  const from = Math.max(0, now - CHART.span);
  const every = 0.5;
  const delay = delayS(shower);
  const samples = Array.from({ length: Math.floor((now - from) / every + 1e-6) + 1 }, (_, k) => now - from - k * every);
  const tap = samples.map((back) => mixedAt(run.taps, back));
  const head = samples.map((back) => mixedAt(run.taps, back + delay));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shower.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes from={from} />
      <g fill="none" strokeWidth={2.2} strokeLinejoin="round">
        <polyline points={curve(tap, every)} stroke={hue(TAP_HUE)} strokeDasharray="5 4" />
        <polyline points={curve(head, every)} stroke={hue(HEAD_HUE)} />
      </g>
    </svg>
  );
}

/** The trick's three hands: which one, how its line is dashed, its hue. */
const HANDS = [
  { key: "hasty", dash: undefined, hue: HEAD_HUE },
  { key: "patient", dash: "7 4", hue: TAP_HUE },
  { key: "remembers", dash: "2 3", hue: RIGHT_HUE },
] as const;
const LEGEND = { row: 17, from: CHART.height + 8 } as const;

/** The same shower from cold with three hands: the page's own eagerness, the patient one, and the one that
 *  remembers what is under way. */
export function TrickView({ shower, patient }: { shower: Shower; patient: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const every = 0.5;
  const hands: Record<(typeof HANDS)[number]["key"], Shower> = {
    hasty: { ...shower, hand: "reacts" },
    patient: { ...shower, hand: "reacts", eager: patient },
    remembers: { ...shower, hand: "remembers" },
  };
  const height = LEGEND.from + LEGEND.row * HANDS.length;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${height}`}
      role="img"
      aria-label={t("experiments.shower.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes from={0} />
      {HANDS.map((hand, k) => {
        const felt = feltC(hands[hand.key], CHART.span).filter((_, n) => n % Math.round(every / STEP_S) === 0);
        const line = { fill: "none", stroke: hue(hand.hue), strokeWidth: 2.4, strokeDasharray: hand.dash };
        const y = LEGEND.from + LEGEND.row * k;
        return (
          <g key={hand.key}>
            <polyline points={curve(felt, every)} {...line} />
            <line x1={CHART.left} y1={y} x2={CHART.left + 34} y2={y} {...line} />
            <text x={CHART.left + 42} y={y + 4} fontSize={12} className="fill-current">
              {t(`experiments.shower.trick.${hand.key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
