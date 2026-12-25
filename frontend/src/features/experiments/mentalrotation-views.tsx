/**
 * The drawings of the page on turning in the head: `PairView` (the run's two drawings), `TurnView` (the model turning
 * the right one back) and the three charts of time over angle, `RunChart`, `ModelChart` and `MeasuredChart`.
 *
 * Apart from `mentalrotation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every corner drawn and
 * every time is the port's (`simulate/mentalrotation.ts`), or the visitor's own answer.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLES_2015,
  HALF_TURN_1971_S,
  SPREAD_2015_S,
  START_1971_S,
  TIMES_2015_S,
  faces,
  figures,
  line,
  turnedBack,
  type Answer,
  type Face,
  type Line,
  type Pair,
  type Trial,
} from "./simulate/mentalrotation";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two discs are light and the things on them blue in both appearances, as their shading needs one ground. */
const PAPER = "#f4f1ea";
const INK = "#22262e";
const CUBE = [176, 196, 222] as const;
/** The cubes of a mirrored thing that cannot be made to fit. */
const ODD = [240, 138, 56] as const;

const SCENE = { width: 400, height: 228, y: 100, left: 101, right: 299, radius: 94 } as const;
/** A cube's edge in the run, each thing on its own middle, and in the model, where a mirrored one reaches further out. */
const EDGE = { run: 23, model: 16 } as const;
/** The left thing's turn about the upright axis in the model's drawing, degrees. */
const VIEW_YAW = 45;

/** A cube's colour in this light, never quite dark. */
const shaded = (colour: readonly number[], light: number) =>
  `rgb(${colour.map((part) => Math.round(part * (0.35 + 0.65 * light))).join(" ")})`;

/** One disc and the thing on it; its cubes from number `odd` on in the other colour. */
function Disc({ x, edge, drawn, odd }: { x: number; edge: number; drawn: readonly Face[]; odd: number }) {
  return (
    <g>
      <circle cx={x} cy={SCENE.y} r={SCENE.radius} fill={PAPER} />
      <g stroke={INK} strokeWidth={1} strokeLinejoin="round">
        {drawn.map(({ corners, light, cube }, k) => (
          <polygon
            key={k}
            points={corners
              .map(([a, b]) => `${(x + edge * a).toFixed(1)},${(SCENE.y - edge * b).toFixed(1)}`)
              .join(" ")}
            fill={shaded(cube >= odd ? ODD : CUBE, light)}
          />
        ))}
      </g>
    </g>
  );
}

function Scene({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {children}
    </svg>
  );
}

/** The run's pair, or between two pairs a cross, a tick or a "✗" for the last answer; how far it is underneath. */
export function PairView({
  trial,
  inDepth,
  mark,
  progress,
}: {
  trial: Trial | null;
  inDepth: boolean;
  mark: "right" | "wrong" | null;
  progress: string;
}) {
  const { t } = useTranslation();
  const [yaw, roll] = trial === null ? [0, 0] : inDepth ? [trial.angle_deg, 0] : [0, trial.angle_deg];
  return (
    <Scene label={t("experiments.mentalrotation.view_run")}>
      {trial ? (
        <>
          <Disc x={SCENE.left} edge={EDGE.run} odd={10} drawn={faces(trial.shape, false, trial.yaw_deg, 0, true)} />
          <Disc
            x={SCENE.right}
            edge={EDGE.run}
            odd={10}
            drawn={faces(trial.shape, trial.mirrored, trial.yaw_deg + yaw, roll, true)}
          />
        </>
      ) : (
        <>
          <Disc x={SCENE.left} edge={EDGE.run} odd={10} drawn={[]} />
          <Disc x={SCENE.right} edge={EDGE.run} odd={10} drawn={[]} />
          <text x={200} y={SCENE.y + 10} fontSize={26} textAnchor="middle" className="fill-current">
            {mark === "right" ? "✓" : mark === "wrong" ? "✗" : "+"}
          </text>
        </>
      )}
      <text x={200} y={216} fontSize={13} textAnchor="middle" className="fill-current">
        {progress}
      </text>
    </Scene>
  );
}

/** The model `seconds` after the pair appeared: the right thing turned back so far, and at the end the cubes that do
 *  not fit in another colour on both. */
export function TurnView({ pair, seconds }: { pair: Pair; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.mentalrotation.scene.${key}`, values);
  const left = pair.angle_deg - turnedBack(pair, seconds);
  const { answer_s, fitting } = figures(pair);
  const odd = seconds >= answer_s ? fitting : 10;
  return (
    <Scene label={t("experiments.mentalrotation.view_turn")}>
      <Disc x={SCENE.left} edge={EDGE.model} odd={odd} drawn={faces(pair.shape, false, VIEW_YAW, 0, false)} />
      <Disc
        x={SCENE.right}
        edge={EDGE.model}
        odd={odd}
        drawn={faces(pair.shape, pair.mirrored, VIEW_YAW + (pair.in_depth ? left : 0), pair.in_depth ? 0 : left, false)}
      />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={SCENE.left} y={216}>
          {v("still")}
        </text>
        <text x={SCENE.right} y={216}>
          {left > 0 ? v("left", { deg: formatNumber(left, 0, locale) }) : v("back")}
        </text>
      </g>
    </Scene>
  );
}

const CHART = { width: 400, height: 226, left: 34, right: 386, top: 28, foot: 178 } as const;
const xOf = (angle: number) => CHART.left + 8 + (angle / 180) * (CHART.right - CHART.left - 16);

/** The axes of a chart up to `top` seconds, and what is drawn into it. */
function Chart({
  label,
  top,
  children,
}: {
  label: string;
  top: number;
  children: (yOf: (seconds: number) => number) => ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const yOf = (seconds: number) => CHART.foot - (seconds / top) * (CHART.foot - CHART.top);
  const step = top > 12 ? 5 : top > 6 ? 2 : 1;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step).map((s) => (
        <g key={s}>
          <line x1={CHART.left} y1={yOf(s)} x2={CHART.right} y2={yOf(s)} stroke="currentColor" opacity={s ? 0.18 : 1} />
          <text x={CHART.left - 6} y={yOf(s) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(s, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 60, 120, 180].map((angle) => (
        <g key={angle}>
          <line x1={xOf(angle)} y1={CHART.foot} x2={xOf(angle)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={xOf(angle)} y={CHART.foot + 18} fontSize={11} textAnchor="middle" className="fill-current">
            {`${angle}°`}
          </text>
        </g>
      ))}
      <g fontSize={11} className="fill-current">
        <text x={8} y={15}>
          {t("experiments.mentalrotation.chart.time")}
        </text>
        <text x={CHART.right} y={CHART.foot + 36} textAnchor="end">
          {t("experiments.mentalrotation.chart.angle")}
        </text>
      </g>
      {children(yOf)}
    </svg>
  );
}

/** The straight line `start + slope·θ`, as far as it lies in the chart. */
function Straight({
  start,
  slope,
  top,
  yOf,
  dashed = false,
}: {
  start: number;
  /** Seconds a degree. */
  slope: number;
  top: number;
  yOf: (seconds: number) => number;
  dashed?: boolean;
}) {
  const shown = Array.from({ length: 181 }, (_, angle) => [angle, start + slope * angle] as const).filter(
    ([, seconds]) => seconds >= 0 && seconds <= top,
  );
  return (
    <polyline
      points={shown.map(([angle, seconds]) => `${xOf(angle).toFixed(1)},${yOf(seconds).toFixed(1)}`).join(" ")}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeDasharray={dashed ? "6 4" : undefined}
    />
  );
}

/** Where the lines of Shepard and Metzler's eight people lie, by the two ends they give. */
function Wedge({ yOf, colour }: { yOf: (seconds: number) => number; colour: string }) {
  const [quick, slow] = HALF_TURN_1971_S;
  const ends = [`${xOf(0)},${yOf(START_1971_S)}`, `${xOf(180)},${yOf(quick)}`, `${xOf(180)},${yOf(slow)}`];
  return <polygon data-testid="wedge" points={ends.join(" ")} fill={colour} fillOpacity={0.3} />;
}

const SAME_HUE = 2;
const MIRRORED_HUE = 4;
/** The visitor's axis, s: no shorter and no longer than this; what took longer stands at the top. */
const RUN_TOP_S = { least: 4, most: 20 } as const;

/** The visitor's right answers, full for the same pairs and hollow for the mirrored ones, and the line through the
 *  full ones. */
export function RunChart({ answers, found }: { answers: readonly Answer[]; found: Line | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const right = answers.filter((answer) => answer.right);
  const longest = Math.ceil(Math.max(0, ...right.map((answer) => answer.seconds)));
  const top = Math.min(RUN_TOP_S.most, Math.max(RUN_TOP_S.least, longest));
  return (
    <Chart label={t("experiments.mentalrotation.view_times")} top={top}>
      {(yOf) => (
        <>
          {right.map(({ angle_deg, mirrored, seconds }, k) => (
            <circle
              key={k}
              data-testid={mirrored ? "mirrored" : "same"}
              cx={xOf(angle_deg) + (mirrored ? 5 : -5)}
              cy={yOf(Math.min(top, seconds))}
              r={3.5}
              fill={mirrored ? "none" : hue(SAME_HUE)}
              stroke={hue(mirrored ? MIRRORED_HUE : SAME_HUE)}
              strokeWidth={1.5}
            />
          ))}
          {found && <Straight start={found.start_s} slope={found.ms_a_degree / 1000} top={top} yOf={yOf} />}
        </>
      )}
    </Chart>
  );
}

/** The model's line for the same thing, this pair's answer as a dot, and the measured span behind them. */
export function ModelChart({ pair }: { pair: Pair }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { answer_s, half_turn_s } = figures(pair);
  const top = Math.max(HALF_TURN_1971_S[1], Math.ceil(half_turn_s), Math.ceil(answer_s));
  return (
    <Chart label={t("experiments.mentalrotation.view_chart")} top={top}>
      {(yOf) => (
        <>
          <Wedge yOf={yOf} colour={hue(SAME_HUE)} />
          <Straight start={pair.start_s} slope={1 / pair.rate_deg_s} top={top} yOf={yOf} />
          <circle
            cx={xOf(pair.angle_deg)}
            cy={yOf(answer_s)}
            r={5}
            fill={hue(pair.mirrored ? MIRRORED_HUE : SAME_HUE)}
            stroke="currentColor"
          />
        </>
      )}
    </Chart>
  );
}

/** The two measurements: the span of 1971, and the four means of 2015 with their standard errors and the line through them. */
export function MeasuredChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const top = HALF_TURN_1971_S[1];
  const later = line(ANGLES_2015.map((angle, k) => [angle, TIMES_2015_S[k]] as const));
  return (
    <Chart label={t("experiments.mentalrotation.view_trick")} top={top}>
      {(yOf) => (
        <>
          <Wedge yOf={yOf} colour={hue(SAME_HUE)} />
          <Straight start={later.start_s} slope={later.ms_a_degree / 1000} top={top} yOf={yOf} dashed />
          {ANGLES_2015.map((angle, k) => (
            <g key={angle} stroke={hue(MIRRORED_HUE)} strokeWidth={2}>
              <line
                x1={xOf(angle)}
                y1={yOf(TIMES_2015_S[k] - SPREAD_2015_S[k])}
                x2={xOf(angle)}
                y2={yOf(TIMES_2015_S[k] + SPREAD_2015_S[k])}
              />
              <circle cx={xOf(angle)} cy={yOf(TIMES_2015_S[k])} r={4} fill={hue(MIRRORED_HUE)} />
            </g>
          ))}
        </>
      )}
    </Chart>
  );
}
