/**
 * The drawings of the echo that chirps: `SceneView`, `EchoChart`, `TrickView`.
 *
 * Apart from `stairs-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `stairs-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/stairs.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { elevationDeg, farPitchHz, glide, pathM, SOUND_M_S, type Stairs, type StairsFigures } from "./simulate/stairs";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: its size and the room kept free round the stairs and the clapper. */
const SCENE = { width: 560, height: 300, pad: 14, top: 30, bottom: 34 };
/** Room for the clapper behind the ear and above it, m. */
const BEHIND_M = 1.2;
const ABOVE_M = 0.6;
const WAVE_HUE = 1;
const ECHO_HUE = 2;
const TONE_HUE = 4;

/** The scene's scale and where the foot of the stairs stands, in the scene's units. */
function layoutOf(s: Stairs) {
  const wide = s.distance_m + BEHIND_M + s.steps * s.tread_m + 0.6;
  const high = Math.max(s.steps * s.riser_m, s.ear_m + ABOVE_M);
  const scale = Math.min((SCENE.width - 2 * SCENE.pad) / wide, (SCENE.height - SCENE.top - SCENE.bottom) / high);
  const footX = SCENE.pad + (s.distance_m + BEHIND_M) * scale;
  const ground = SCENE.height - SCENE.bottom;
  return {
    scale,
    ground,
    x: (m: number) => footX + m * scale,
    y: (m: number) => ground - m * scale,
  };
}

/** The stairs' outline: up riser by riser, along each tread, down the back to the ground. */
function stairsPath(s: Stairs, x: (m: number) => number, y: (m: number) => number): string {
  let d = `M${x(0).toFixed(1)},${y(0).toFixed(1)}`;
  for (let k = 1; k <= s.steps; k++) {
    d += ` V${y(k * s.riser_m).toFixed(1)} H${x(k * s.tread_m).toFixed(1)}`;
  }
  return `${d} V${y(0).toFixed(1)} Z`;
}

/** The clapper from the side: the head at the ear's height, a body down to the ground, the hands in front. */
function Clapper({ x, y, ear, scale }: { x: number; y: (m: number) => number; ear: number; scale: number }) {
  const head = Math.max(4, 0.12 * scale);
  const hip = y(ear * 0.5);
  return (
    <g stroke="currentColor" strokeWidth={2} strokeLinecap="round" fill="none" aria-hidden>
      <circle cx={x} cy={y(ear)} r={head} className="fill-current" stroke="none" />
      {ear > 0.4 && (
        <>
          <line x1={x} y1={y(ear) + head} x2={x} y2={hip} />
          <line x1={x} y1={hip} x2={x - 0.15 * scale} y2={y(0)} />
          <line x1={x} y1={hip} x2={x + 0.15 * scale} y2={y(0)} />
          <line x1={x} y1={y(ear * 0.8)} x2={x + 0.35 * scale} y2={y(ear * 0.72)} />
        </>
      )}
    </g>
  );
}

/** The clap's front on its way out and each step's echo on its way back, at `t` after the clap:
 *  each step a point, as Bilsen takes it, its echo a circle round it. */
function Waves({
  s,
  t,
  x,
  y,
  scale,
}: {
  s: Stairs;
  t: number;
  x: (m: number) => number;
  y: (m: number) => number;
  scale: number;
}) {
  const hue = useChartHue();
  const run = SOUND_M_S * t;
  const echoes = Array.from({ length: s.steps }, (_, k) => k).filter((k) => {
    const r = pathM(s, k);
    return run > r && run < 2 * r;
  });
  return (
    <g fill="none" clipPath="url(#stairs-air)">
      <circle cx={x(-s.distance_m)} cy={y(s.ear_m)} r={run * scale} stroke={hue(WAVE_HUE)} strokeWidth={1.6} />
      {echoes.map((k) => (
        <circle
          key={k}
          cx={x(k * s.tread_m)}
          cy={y(k * s.riser_m)}
          r={(run - pathM(s, k)) * scale}
          stroke={hue(ECHO_HUE)}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

/**
 * The staircase from the side, to scale: the clapper in front of its foot, the
 * steps, each step's point (`k` treads back and `k` risers up from the foot) as
 * a dot, coloured once its echo is back at the ear; after a clap the clap's front
 * going out (a circle round the ear) and each step's echo coming back (a circle
 * round its point), in the air in front of the stairs' back only.
 */
export function SceneView({
  stairs,
  arrivals,
  clock,
}: {
  stairs: Stairs;
  arrivals: readonly number[];
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { scale, ground, x, y } = layoutOf(stairs);
  const outline = stairsPath(stairs, x, y);
  // The air in front of the stairs' back: behind them the clap is in their shadow.
  const air = `M0,0 H${x(stairs.steps * stairs.tread_m).toFixed(1)} V${ground} H0 Z ${outline}`;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.stairs.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="stairs-air">
          <path d={air} clipRule="evenodd" />
        </clipPath>
      </defs>
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} stroke="currentColor" />
      <path d={outline} className="fill-current" fillOpacity={0.14} stroke="currentColor" strokeWidth={1.2} />
      {arrivals.map((a, k) => (
        <circle
          key={k}
          cx={x(k * stairs.tread_m)}
          cy={y(k * stairs.riser_m)}
          r={1.6}
          fill={clock !== null && a <= clock ? hue(ECHO_HUE) : "currentColor"}
          fillOpacity={clock !== null && a <= clock ? 1 : 0.35}
        />
      ))}
      {clock !== null && <Waves s={stairs} t={clock} x={x} y={y} scale={scale} />}
      <Clapper x={x(-stairs.distance_m)} y={y} ear={stairs.ear_m} scale={scale} />
      <line
        x1={x(-stairs.distance_m)}
        y1={ground + 10}
        x2={x(0)}
        y2={ground + 10}
        stroke="currentColor"
        strokeWidth={1}
      />
      <text
        x={(x(-stairs.distance_m) + x(0)) / 2}
        y={ground + 26}
        fontSize={15}
        textAnchor="middle"
        className="fill-current"
      >
        {`${n(stairs.distance_m, 1)} m`}
      </text>
      <text x={SCENE.pad} y={22} fontSize={15} className="fill-current">
        {t("experiments.stairs.scene.steps", {
          steps: String(stairs.steps),
          tread: n(100 * stairs.tread_m, 1),
          riser: n(100 * stairs.riser_m, 1),
        })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units: the echoes' band above, the tones' below. */
const CHART = { width: 320, height: 196, left: 36, right: 308, pulseTop: 18, pulseBase: 50, top: 62, base: 166 };

/** The tones' scale: up to twice the first tone, but not past twice the level tone's second harmonic,
 *  rounded up to a hundred hertz. */
function toneTopOf(f: StairsFigures): number {
  return Math.ceil((1.05 * 2 * Math.min(f.first_hz, 2 * f.level_hz)) / 100) * 100;
}

/**
 * The echo over the time after the clap: above, the clap and every step's
 * echo as a stroke (all as strong, as the model takes them); below, the tone of
 * every two neighbouring echoes at the moment between them (dots), its second
 * harmonic lighter, and the two limits dashed: steps seen at the ear's height,
 * and along the stairs. A line marks the moment now.
 */
export function EchoChart({
  stairs,
  arrivals,
  shown,
  clock,
}: {
  stairs: Stairs;
  arrivals: readonly number[];
  shown: StairsFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = shown.last_s * 1.06;
  const top = toneTopOf(shown);
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (hz: number) => CHART.base - (Math.min(hz, top) / top) * (CHART.base - CHART.top);
  const pairs = glide(stairs).map(([at, hz]) => ({ at, hz }));
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const c = (key: string) => t(`experiments.stairs.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stairs.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.pulseBase} x2={CHART.right} y2={CHART.pulseBase} stroke="currentColor" />
      <line x1={x(0)} y1={CHART.pulseBase} x2={x(0)} y2={CHART.pulseTop} stroke="currentColor" strokeWidth={2} />
      {arrivals.map((a, k) => (
        <line key={k} x1={x(a)} y1={CHART.pulseBase} x2={x(a)} y2={CHART.pulseTop + 12} stroke={hue(ECHO_HUE)} />
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[shown.level_hz, shown.slope_hz].map((hz) => (
        <line
          key={hz}
          x1={CHART.left}
          y1={y(hz)}
          x2={CHART.right}
          y2={y(hz)}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="4 3"
        />
      ))}
      {pairs.map(({ at, hz }) => (
        <g key={at}>
          <circle cx={x(at)} cy={y(2 * hz)} r={1.4} fill={hue(TONE_HUE)} fillOpacity={0.35} />
          <circle cx={x(at)} cy={y(hz)} r={1.8} fill={hue(TONE_HUE)} />
        </g>
      ))}
      {clock !== null && clock <= span && (
        <line
          x1={x(clock)}
          y1={CHART.pulseTop - 6}
          x2={x(clock)}
          y2={CHART.base}
          stroke={hue(WAVE_HUE)}
          strokeWidth={1.5}
        />
      )}
      <text x={CHART.right} y={y(shown.level_hz) - 3} fontSize={9} textAnchor="end" className="fill-current">
        {`${c("level_line")} ${n(shown.level_hz, 0)} Hz`}
      </text>
      <text x={CHART.right} y={y(shown.slope_hz) + 10} fontSize={9} textAnchor="end" className="fill-current">
        {`${c("slope_line")} ${n(shown.slope_hz, 0)} Hz`}
      </text>
      <text x={x(0) + 4} y={CHART.pulseTop + 4} fontSize={9} className="fill-current">
        {c("clap")}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {n(top, 0)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${c("axis_time")} ${n(1000 * span, 0)} ms`}
      </text>
      <text x={CHART.left + 4} y={CHART.top + 6} fontSize={9} className="fill-current">
        {c("axis_hz")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units, and the step drawn large in its corner. */
const TRICK = { width: 320, height: 196, left: 36, right: 308, top: 16, base: 166, step: 34, stepX: 246, stepY: 74 };
/** The angle the step in the corner is seen at, degrees. */
const SEEN_DEG = 30;

/** One step drawn large: its tread and riser, the line of sight at `SEEN_DEG`, and
 *  the step laid on it, the way the farther step's sound goes further. */
function StepOnSight({ stairs }: { stairs: Stairs }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const unit = TRICK.step / Math.max(stairs.tread_m, stairs.riser_m);
  const [tx, ty] = [stairs.tread_m * unit, stairs.riser_m * unit];
  const [ox, oy] = [TRICK.stepX, TRICK.stepY];
  const a = (SEEN_DEG * Math.PI) / 180;
  const along = tx * Math.cos(a) + ty * Math.sin(a);
  const [ex, ey] = [ox + along * Math.cos(a), oy - along * Math.sin(a)];
  return (
    <g aria-hidden>
      <path d={`M${ox - 14},${oy} H${ox} V${oy - ty} H${ox + tx}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <line
        x1={ox - 40 * Math.cos(a)}
        y1={oy + 40 * Math.sin(a)}
        x2={ex + 10 * Math.cos(a)}
        y2={ey - 10 * Math.sin(a)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <line x1={ox} y1={oy} x2={ex} y2={ey} stroke={hue(TONE_HUE)} strokeWidth={3} />
      <line x1={ox + tx} y1={oy - ty} x2={ex} y2={ey} stroke="currentColor" strokeOpacity={0.5} />
      <text x={ox + tx / 2} y={oy - ty - 4} fontSize={9} textAnchor="middle" className="fill-current">
        T
      </text>
      <text x={ox - 4} y={oy - ty / 2} fontSize={9} textAnchor="end" className="fill-current">
        H
      </text>
      <text x={TRICK.right} y={TRICK.top + 10} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.stairs.trick.projected")}
      </text>
    </g>
  );
}

/**
 * Why the tone falls: the tone of two steps over the angle they are seen at
 * above the ear's level, the far rule (the step laid on the line of sight) as
 * a curve and every pair of the stairs on the page as a dot; dashed, the ear's
 * level and the tones of steps seen level and along the stairs. In the corner
 * one step drawn large with the line of sight and the step laid on it.
 */
export function TrickView({ stairs, shown }: { stairs: Stairs; shown: StairsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = elevationDeg(stairs, 0.5);
  const to = shown.slope_deg;
  const high = Math.max(shown.level_hz, Math.min(shown.first_hz, 2 * shown.level_hz)) * 1.05;
  // A tenth of the band under the slope's tone, for its words under its line.
  const low = shown.slope_hz - (high - shown.slope_hz) / 10;
  const x = (deg: number) => TRICK.left + ((deg - from) / (to - from)) * (TRICK.right - TRICK.left);
  const y = (hz: number) => TRICK.base - ((Math.min(hz, high) - low) / (high - low)) * (TRICK.base - TRICK.top);
  const curve = Array.from({ length: 61 }, (_, i) => from + ((to - from) * i) / 60)
    .map((deg) => `${x(deg).toFixed(1)},${y(farPitchHz(stairs, deg)).toFixed(1)}`)
    .join(" ");
  const dots = glide(stairs).map(([, hz], k) => ({ deg: elevationDeg(stairs, k + 0.5), hz }));
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const k = (key: string) => t(`experiments.stairs.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.stairs.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {from < 0 && (
        <line
          x1={x(0)}
          y1={TRICK.top}
          x2={x(0)}
          y2={TRICK.base}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="4 3"
        />
      )}
      <line
        x1={TRICK.left}
        y1={y(shown.slope_hz)}
        x2={TRICK.right}
        y2={y(shown.slope_hz)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <polyline points={curve} fill="none" stroke={hue(TONE_HUE)} strokeWidth={2} strokeOpacity={0.6} />
      {dots.map(({ deg, hz }) => (
        <circle key={deg} cx={x(deg)} cy={y(hz)} r={1.8} fill={hue(TONE_HUE)} />
      ))}
      <StepOnSight stairs={stairs} />
      {from < 0 && (
        <text x={x(0) + 3} y={TRICK.top + 10} fontSize={9} className="fill-current">
          {`${k("level")} ${n(shown.level_hz, 0)} Hz`}
        </text>
      )}
      <text x={TRICK.right} y={y(shown.slope_hz) + 10} fontSize={9} textAnchor="end" className="fill-current">
        {`${k("slope")} ${n(shown.slope_hz, 0)} Hz`}
      </text>
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {n(high, 0)}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        {n(low, 0)}
      </text>
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${k("axis_angle")} ${n(from, 0)}° … ${n(to, 0)}°`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {k("axis_hz")}
      </text>
    </svg>
  );
}
