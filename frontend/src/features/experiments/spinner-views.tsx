/**
 * The drawings of the spinner's page: `SceneView`, `SpeedChart`, `TrickView`.
 *
 * Apart from `spinner-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `spinner-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/spinner.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  READ_AIR,
  READ_THIN,
  SEA_KPA,
  START_DISTANCE_MM,
  START_WEIGHT_G,
  THIN_KPA,
  WEIGHT_RADIUS_M,
  figures,
  speed,
  type Setup,
} from "./simulate/spinner";
import { useSpinTime } from "./spinner-time";
import { STAGE, VIEW_FRAME } from "./stage";

const WEIGHT_HUE = 0;
const PUSH_HUE = 4;
const MARK_HUE = 1;
const TAU = 2 * Math.PI;
const toRpm = (radS: number) => (radS * 60) / TAU;

/** The scene in its own units: the axle's place, units a millimetre, and how high the eye stands, rad. */
const SCENE = { width: 560, height: 300, cx: 320, cy: 152, perMm: 2, eye: (35 * Math.PI) / 180 } as const;
/** The hand: where the forearm ends, how high the fingers arch over the spinner and where they press. */
const HAND = { wrist: -175, arch: 44, tip: 12, push: 30, finger: 17 } as const;
/** From this speed on, rad/s, the eye sees a ring and no weights. */
const BLURS = 60;

/** The spinner in its own plane, seen from above: the light body, the three weights, one of them marked, and the
 *  ring they blur into. */
function Spinner({ setup, spin, radS }: { setup: Setup; spin: number; radS: number }) {
  const hue = useChartHue();
  const d = setup.distance_mm * SCENE.perMm;
  const r = WEIGHT_RADIUS_M * 1000 * SCENE.perMm;
  const blur = Math.min(1, radS / BLURS);
  return (
    <g>
      <circle r={d} fill="none" stroke={hue(WEIGHT_HUE)} strokeWidth={2 * r} strokeOpacity={0.25 * blur} />
      <g transform={`rotate(${((-spin * 360) / TAU).toFixed(2)})`} opacity={1 - 0.45 * blur}>
        {[0, 1, 2].map((k) => (
          <g key={k} transform={`rotate(${120 * k})`}>
            <line x2={d} stroke="currentColor" strokeWidth={1.2 * r} strokeOpacity={0.35} />
            <circle cx={d} r={r} fill="var(--bg-surface-2)" />
            <circle
              cx={d}
              r={r - 1}
              fill={hue(k === 0 ? MARK_HUE : WEIGHT_HUE)}
              fillOpacity={0.35 + (0.6 * setup.weight_g) / 40}
              stroke="currentColor"
              strokeWidth={2}
            />
          </g>
        ))}
      </g>
      <circle r={20} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
      <circle r={11} fill="none" stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** A finger from the wrist in an arch to the axle's end; `up` says how high the spinner's upper side is drawn, -1 to 1. */
function Finger({ up }: { up: number }) {
  const { cx, cy } = SCENE;
  const at = (x: number, h: number) => `${cx + x},${(cy - h * up).toFixed(1)}`;
  const path = `M${at(HAND.wrist - 20, 0)} C${at(-140, HAND.arch)} ${at(-60, HAND.arch)} ${at(-2, HAND.tip)}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={path} stroke="currentColor" strokeWidth={HAND.finger + 3} />
      <path d={path} stroke="var(--bg-surface-2)" strokeWidth={HAND.finger} />
      <path d={path} stroke="currentColor" strokeWidth={HAND.finger} strokeOpacity={0.2} />
    </g>
  );
}

/** The spinner's push on the two fingers: one along the arm away from the body, the other back. */
function Pushes({ up, way, grams }: { up: number; way: 1 | -1; grams: number }) {
  const hue = useChartHue();
  const long = 24 + 30 * Math.log10(1 + grams / 10);
  const arrow = (side: 1 | -1) => {
    const y = SCENE.cy - side * HAND.push * up;
    const x = SCENE.cx + side * way * 6;
    const tip = x + side * way * long;
    return (
      <g key={side}>
        <line x1={x} y1={y} x2={tip} y2={y} stroke={hue(PUSH_HUE)} strokeWidth={6} />
        <path d={`M${tip},${y - 9} L${tip + side * way * 15},${y} L${tip},${y + 9} Z`} fill={hue(PUSH_HUE)} />
      </g>
    );
  };
  return (
    <g>
      {arrow(1)}
      {arrow(-1)}
    </g>
  );
}

/**
 * The spinner between finger and thumb, seen from the front and a little above, the arm coming in from the left.
 * `phi` is how far the hand has turned about the arm, `way` which way it is turning (naught: at rest); while it
 * turns, two arrows show the push on the fingers.
 */
export function SceneView({
  setup,
  radS,
  spin,
  phi,
  way,
  grams,
}: {
  setup: Setup;
  radS: number;
  spin: number;
  phi: number;
  way: 1 | -1 | 0;
  grams: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.spinner.scene.${key}`, o);
  const { cx, cy, eye } = SCENE;
  const face = Math.sin(phi + eye);
  const up = Math.cos(phi + eye);
  // Edge on, the spinner would be drawn as nothing at all.
  const flat = Math.abs(face) < 0.05 ? 0.05 : face;
  const upper = <Finger up={up} />;
  const lower = <Finger up={-up} />;
  const pushed = way !== 0 && grams > 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spinner.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {face > 0 ? lower : upper}
      <g transform={`translate(${cx},${cy}) scale(1,${flat.toFixed(3)})`}>
        <Spinner setup={setup} spin={spin} radS={radS} />
      </g>
      {face > 0 ? upper : lower}
      <rect
        x={-30}
        y={cy - 25}
        width={cx + HAND.wrist + 30}
        height={50}
        rx={24}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect
        x={-30}
        y={cy - 25}
        width={cx + HAND.wrist + 30}
        height={50}
        rx={24}
        fill="currentColor"
        fillOpacity={0.2}
      />
      {pushed && <Pushes up={up} way={way} grams={grams} />}
      <text x={12} y={24} fontSize={15} fontWeight={600} className="fill-current">
        {s("rpm", { n: formatNumber(toRpm(radS), 0, locale) })}
      </text>
      {pushed && (
        <text x={12} y={SCENE.height - 14} fontSize={15} fontWeight={600} className="fill-current">
          {s("push", { g: formatNumber(grams, grams < 10 ? 1 : 0, locale) })}
        </text>
      )}
    </svg>
  );
}

/** A chart's frame, in its own units. */
const CHART = { width: 320, height: 186, left: 34, right: 308, base: 152, top: 24 } as const;
const POINTS = 120;

/** The measured curve that belongs to a setup: only the page's own spinner at the measured start, in the measured airs. */
function readingsOf(setup: Setup) {
  const same =
    setup.weight_g === START_WEIGHT_G &&
    setup.distance_mm === START_DISTANCE_MM &&
    setup.bearing === 1 &&
    setup.start_rpm === 1050;
  if (!same) return [];
  if (setup.air_kpa === SEA_KPA) return READ_AIR;
  return setup.air_kpa === THIN_KPA ? READ_THIN : [];
}

/** The axes with their two titles, shared by both charts. */
function Axes({ rpm, foot }: { rpm: number; foot: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.spinner.chart.axis")}
      </text>
      <text x={CHART.left - 8} y={CHART.top + 6} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(rpm, 0, locale)}
      </text>
      <text x={CHART.left - 8} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {foot}
      </text>
    </g>
  );
}

/** A setup's run as a line's points, over `span` seconds and up to `rpm`. */
function curve(setup: Setup, stop: number, span: number, rpm: number): string {
  return Array.from({ length: POINTS + 1 }, (_, k) => {
    const t = (stop * k) / POINTS;
    const x = CHART.left + (t / span) * (CHART.right - CHART.left);
    const y = CHART.base - (toRpm(speed(setup, t)) / rpm) * (CHART.base - CHART.top);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** The speed from the flick to the stop, where the spinner is now, and, for the page's own spinner, the points
 *  read off the measured curves. */
export function SpeedChart({ setup, stop, clock }: { setup: Setup; stop: number; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const time = useSpinTime();
  const rpm = setup.start_rpm;
  const x = (seconds: number) => CHART.left + (seconds / stop) * (CHART.right - CHART.left);
  const y = (radS: number) => CHART.base - (toRpm(radS) / rpm) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spinner.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes rpm={rpm} foot={t("experiments.spinner.chart.foot", { time: time(stop) })} />
      <polyline points={curve(setup, stop, stop, rpm)} fill="none" stroke={hue(WEIGHT_HUE)} strokeWidth={2} />
      {readingsOf(setup).map(([seconds, radS]) => (
        <circle
          key={seconds}
          cx={x(seconds)}
          cy={y(radS)}
          r={2.6}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
        />
      ))}
      <circle cx={x(clock)} cy={y(speed(setup, clock))} r={5} fill={hue(MARK_HUE)} />
    </svg>
  );
}

/** The trick's time axis, s, its marks, and where its words stand. */
const TRICK = { span: 190, marks: [60, 120, 180], words: 118 } as const;

/** Three runs in one chart: the page's start, twice the flick, twice the weights. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const time = useSpinTime();
  const rpm = 2 * start.start_rpm;
  const runs = [
    { key: "start", setup: start, colour: "currentColor" },
    { key: "fast", setup: { ...start, start_rpm: rpm }, colour: hue(PUSH_HUE) },
    { key: "heavy", setup: { ...start, weight_g: 2 * start.weight_g }, colour: hue(WEIGHT_HUE) },
  ].map((run) => ({ ...run, stop: figures(run.setup).stop_s }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spinner.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes rpm={rpm} foot={t("experiments.spinner.trick.foot")} />
      {TRICK.marks.map((mark) => {
        const x = CHART.left + (mark / TRICK.span) * (CHART.right - CHART.left);
        return (
          <g key={mark}>
            <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 4} stroke="currentColor" />
            <text x={x} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
              {formatNumber(mark, 0, locale)}
            </text>
          </g>
        );
      })}
      {runs.map(({ key, setup, colour, stop }, k) => (
        <g key={key}>
          <polyline
            points={curve(setup, stop, TRICK.span, rpm)}
            fill="none"
            stroke={colour}
            strokeWidth={2}
            strokeDasharray={key === "start" ? "5 3" : undefined}
          />
          <line
            x1={TRICK.words - 20}
            y1={32 + 14 * k}
            x2={TRICK.words - 5}
            y2={32 + 14 * k}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={key === "start" ? "5 3" : undefined}
          />
          <text x={TRICK.words} y={35 + 14 * k} fontSize={10} className="fill-current">
            {t(`experiments.spinner.trick.${key}`, { time: time(stop) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
