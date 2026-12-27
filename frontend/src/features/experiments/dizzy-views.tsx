/**
 * The drawings of the page on dizziness: `RideView`, `FeelingChart`, `AfterChart`. The page holds the state and the
 * play, `dizzy-sections.tsx` the text below it. Every number drawn is the port's (`simulate/dizzy.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FADED_DEG_S, figures, state, UNTRAINED_S, type DizzyFigures, type Spin, type State } from "./simulate/dizzy";
import { STAGE, VIEW_FRAME } from "./stage";

const TRUE_HUE = 0;
const FELT_HUE = 3;
const LIQUID_HUE = 1;

const rad = (deg: number) => (deg * Math.PI) / 180;
/** A place on a circle, the angle from the top, clockwise. */
const around = (r: number, deg: number) =>
  `${(r * Math.sin(rad(deg))).toFixed(1)},${(-r * Math.cos(rad(deg))).toFixed(1)}`;

/** The scene in its own units: the two people from above, the ring of liquid under them. */
const SCENE = { width: 360, height: 300, people: 86, left: 92, right: 268, canalX: 96, canalY: 240 };
const SEAT = 34;
/** The arrow round a person: its distance, and how far round it goes at the chair's full speed, degrees. */
const ARROW = { r: 50, sweep: 120 };

/** Somebody on a swivel chair from above, the nose at the top when the angle is naught. */
function Sitter({ angle, dashed = false }: { angle: number; dashed?: boolean }) {
  return (
    <g
      transform={`rotate(${(angle % 360).toFixed(1)})`}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeDasharray={dashed ? "4 3" : undefined}
    >
      <circle r={SEAT} fill="none" />
      <path d="M-13,-4 V-27 M13,-4 V-27" strokeWidth={7} strokeLinecap="round" strokeDasharray="none" opacity={0.35} />
      <ellipse rx={24} ry={9} fill="var(--bg-surface-2)" />
      <path d="M-4,-10 L0,-18 L4,-10" fill="none" />
      <circle r={11} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** An arrow round the person, as long as the turning is fast; none where nothing turns or nothing is felt. */
function TurnArrow({ share, colour }: { share: number; colour: string }) {
  const end = ARROW.sweep * Math.max(-1, Math.min(1, share));
  if (Math.abs(end) < 2) return null;
  const way = Math.sign(end);
  return (
    <g fill="none" stroke={colour} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${around(ARROW.r, 0)} A${ARROW.r},${ARROW.r} 0 0 ${way > 0 ? 1 : 0} ${around(ARROW.r, end)}`} />
      <path
        d={`M${around(ARROW.r - 6, end - way * 9)} L${around(ARROW.r, end)} L${around(ARROW.r + 6, end - way * 9)}`}
      />
    </g>
  );
}

/** The ring of liquid: its middle line, half its width, and the bulge the cupula closes, at the top. */
const CANAL = { r: 42, half: 6, bulge: 13 };
/** How far the liquid and the cupula are drawn shifted at the most: far more than they are. */
const SHOWN = { deg: 13, bow: 13 };
/** The dots in the liquid, degrees from the cupula, clear of the bulge however far they are shifted. */
const DOTS = Array.from({ length: 14 }, (_, i) => 35 + (290 * i) / 13);

/** The canal, as somebody riding with the head would see it: `share` is the liquid's shift, of the ride's largest. */
function Canal({ share, colour }: { share: number; colour: string }) {
  const { r, half, bulge } = CANAL;
  return (
    <g>
      <circle r={r + half} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle r={r - half} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cy={-r} r={bulge} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      {DOTS.map((deg) => {
        const at = rad(deg + SHOWN.deg * share);
        return <circle key={deg} cx={r * Math.sin(at)} cy={-r * Math.cos(at)} r={2.6} fill={colour} />;
      })}
      <path
        d={`M0,${-r - bulge} Q${(SHOWN.bow * share).toFixed(1)},${-r} 0,${-r + bulge}`}
        fill="none"
        stroke={colour}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Left the chair as it turns, right as the person on it feels it, both from above; below them the ring of liquid in the
 * inner ear, its shift drawn far larger than it is.
 */
export function RideView({ spin, shown, now, clock }: { spin: Spin; shown: DizzyFigures; now: State; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.dizzy.drawing.${key}`, o);
  /** A turning in words: at rest, on, or back. */
  const words = (speed: number, least: number) =>
    Math.abs(speed) < least
      ? v("rest")
      : v(speed > 0 ? "on" : "back", { speed: formatNumber(Math.abs(speed), 0, locale) });
  const felt = Math.abs(now.felt_deg_s) < FADED_DEG_S ? 0 : now.felt_deg_s;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dizzy.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={SCENE.left} y={18}>
          {v("true")}
        </text>
        <text x={SCENE.right} y={18}>
          {v("felt")}
        </text>
        <text x={SCENE.left} y={160}>
          {words(now.speed_deg_s, 0.05)}
        </text>
        <text x={SCENE.right} y={160}>
          {words(now.felt_deg_s, FADED_DEG_S)}
        </text>
      </g>
      <g transform={`translate(${SCENE.left},${SCENE.people})`}>
        <Sitter angle={now.angle_deg} />
        <TurnArrow share={now.speed_deg_s / spin.speed_deg_s} colour={hue(TRUE_HUE)} />
      </g>
      <g transform={`translate(${SCENE.right},${SCENE.people})`}>
        <Sitter angle={now.felt_angle_deg} dashed />
        <TurnArrow share={felt / spin.speed_deg_s} colour={hue(FELT_HUE)} />
      </g>
      <g transform={`translate(${SCENE.canalX},${SCENE.canalY})`}>
        <Canal share={now.shift_deg / shown.shift_deg} colour={hue(LIQUID_HUE)} />
      </g>
      <line x1={SCENE.canalX + 18} y1={198} x2={166} y2={198} stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        <text x={170} y={202}>
          {v("cupula")}
        </text>
        <text x={170} y={232}>
          {v("canal")}
        </text>
        <text x={170} y={250}>
          {v("shift", { angle: formatNumber(Math.abs(now.shift_deg), 2, locale) })}
        </text>
        <text x={SCENE.width - 10} y={288} textAnchor="end">
          {`${formatNumber(clock, 1, locale)}\u00a0s`}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 360, height: 220, left: 44, right: 346, top: 32, base: 182 };
const SAMPLES = 240;
/** The time axis' marks stand this far apart, s: the first that gives at most six. */
const STEPS = [2, 5, 10, 20, 50, 100];

const joined = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The time axis' marks and its words. */
function TimeAxis({ end, y, at, words }: { end: number; y: number; at: (s: number) => number; words: string }) {
  const locale = useLocale();
  const step = STEPS.find((s) => end / s <= 6) ?? STEPS[STEPS.length - 1];
  const marks = Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);
  return (
    <g fontSize={11} className="fill-current">
      {marks.map((s) => (
        <g key={s}>
          <line x1={at(s)} y1={y} x2={at(s)} y2={y + 4} stroke="currentColor" />
          <text x={at(s)} y={y + 16} textAnchor="middle">
            {formatNumber(s, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
        {words}
      </text>
    </g>
  );
}

/** The chair's speed and the felt one over the ride, back downwards; the band in which nothing is felt, and the time now. */
export function FeelingChart({ spin, end, clock }: { spin: Spin; end: number; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dizzy.chart.${key}`);
  const { left, right, top, base, width, height } = CHART;
  const middle = (top + base) / 2;
  const high = (base - top) / 2;
  const x = (s: number) => left + (s / end) * (right - left);
  const y = (speed: number) => middle - (speed / spin.speed_deg_s) * high;
  const { chair, felt } = useMemo(() => {
    const stands = spin.turn_s + spin.brake_s;
    // The corners are drawn where they are, whatever the even marks miss.
    const times = [...Array.from({ length: SAMPLES + 1 }, (_, i) => (end * i) / SAMPLES), 0.5, spin.turn_s, stands];
    const states = times.sort((a, b) => a - b).map((s) => [s, state(spin, s)] as const);
    const across = (s: number) => left + (s / end) * (right - left);
    const up = (speed: number) => middle - (speed / spin.speed_deg_s) * high;
    return {
      chair: joined(states.map(([s, now]) => [across(s), up(now.speed_deg_s)])),
      felt: joined(states.map(([s, now]) => [across(s), up(now.felt_deg_s)])),
    };
  }, [spin, end, left, right, middle, high]);
  const band = y(-FADED_DEG_S) - y(FADED_DEG_S);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.dizzy.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={y(FADED_DEG_S)} width={right - left} height={band} fill="currentColor" opacity={0.18} />
      <path d={`M${left},${top} V${base} M${left},${middle} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} textAnchor="end" className="fill-current">
        {[1, 0, -1].map((share) => (
          <text key={share} x={left - 5} y={y(share * spin.speed_deg_s) + 4}>
            {formatNumber(share * spin.speed_deg_s, 0, locale)}
          </text>
        ))}
      </g>
      <TimeAxis end={end} y={base} at={x} words={c("time")} />
      <text x={6} y={16} fontSize={11} className="fill-current">
        °/s
      </text>
      <line x1={44} y1={12} x2={62} y2={12} stroke={hue(TRUE_HUE)} strokeWidth={2.5} />
      <line x1={200} y1={12} x2={218} y2={12} stroke={hue(FELT_HUE)} strokeWidth={2.5} strokeDasharray="6 3" />
      <g fontSize={11} className="fill-current">
        <text x={67} y={16}>
          {c("true")}
        </text>
        <text x={223} y={16}>
          {c("felt")}
        </text>
      </g>
      <polyline points={chair} fill="none" stroke={hue(TRUE_HUE)} strokeWidth={2} />
      <polyline points={felt} fill="none" stroke={hue(FELT_HUE)} strokeWidth={2.5} strokeDasharray="6 3" />
      <line x1={x(clock)} y1={top} x2={x(clock)} y2={base} stroke="currentColor" strokeDasharray="2 3" />
    </svg>
  );
}

/** The trick's rides: 90° a second, stopped in half a second, somebody untrained; the times named on the curve, s. */
const RIDE: Spin = { speed_deg_s: 90, turn_s: 60, brake_s: 0.5, tau_s: UNTRAINED_S };
const LONGEST_S = 60;
const NAMED = [4, 10, 30];
const AFTER_MARKS = [0, 45, 90];

/** The turning felt back as the chair stands, over how long it turned. */
export function AfterChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, width, height } = CHART;
  const x = (s: number) => left + (s / LONGEST_S) * (right - left);
  const y = (speed: number) => base - (speed / 90) * (base - top);
  const after = (s: number) => Math.abs(figures({ ...RIDE, turn_s: s }).after_deg_s);
  const curve = Array.from({ length: LONGEST_S }, (_, i): [number, number] => [x(i + 1), y(after(i + 1))]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.dizzy.view_after")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <TimeAxis end={LONGEST_S} y={base} at={x} words={t("experiments.dizzy.chart.turned")} />
      <g fontSize={11} className="fill-current">
        <text x={6} y={16}>
          {t("experiments.dizzy.chart.after")}
        </text>
        {AFTER_MARKS.map((speed) => (
          <text key={speed} x={left - 5} y={y(speed) + 4} textAnchor="end">
            {speed}
          </text>
        ))}
      </g>
      <polyline points={joined(curve)} fill="none" stroke={hue(FELT_HUE)} strokeWidth={2.5} />
      {NAMED.map((s) => (
        <g key={s}>
          <circle cx={x(s)} cy={y(after(s))} r={4.5} fill={hue(LIQUID_HUE)} />
          <text x={x(s) + 9} y={y(after(s)) + 13} fontSize={11} className="fill-current">
            {`${s}\u00a0s: ${formatNumber(after(s), 0, locale)}\u00a0°/s`}
          </text>
        </g>
      ))}
    </svg>
  );
}
