/**
 * The drawings of the stirling exhibit's page: `EngineView`, `LoopView`.
 *
 * Apart from `stirling-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `stirling-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ROOM_C,
  ROOM_PA,
  cycle,
  idealLoop,
  loop,
  pressurePa,
  volumeM3,
  type StirlingEngine,
} from "./simulate/stirling";
import { VIEW_FRAME } from "./stage";

/** The plate slider: ice to hot water, a degree a step. */
export const PLATE_LOW_C = 0;
export const PLATE_HIGH_C = 95;

/** Points of the loop the p–V view draws, and of the trail behind the point:
 *  three quarters of a turn. */
const LOOP_POINTS = 180;
const TRAIL_POINTS = 45;
const TRAIL_RAD = 1.5 * Math.PI;

export const SCHMIDT_HUE = 0;
export const IDEAL_HUE = 3;

/** The drawing, in its own units: the flywheel's axle and radius, the crank's
 *  radius (the displacer and the piston each move twice it), the chamber's
 *  inside, the displacer's thickness, the power cylinder. */
const AXLE = { x: 150, y: 68 } as const;
const WHEEL_R = 48;
const CRANK_R = 11;
const CHAMBER = { left: 40, right: 260, top: 164, bottom: 200 } as const;
const DISPLACER_TALL = 12;
const DISPLACER_ROD_X = 118;
const CYLINDER = { x: 182, half: 10, top: 112 } as const;
const PISTON_TALL = 8;
/** Where the piston's top stands at its lowest, and the displacer's. */
const PISTON_LOW = CHAMBER.top - 12;
const DISPLACER_LOW = CHAMBER.bottom - 1 - DISPLACER_TALL;

/** A temperature as a colour, the same in light and dark: blue at 0 °C,
 *  grey at the room's 20 °C (the engine's `ROOM_C`), red at the slider's
 *  95 °C. */
function warmth(c: number): string {
  const [from, to, f] =
    c <= ROOM_C
      ? [[70, 130, 220], [150, 150, 150], Math.max(0, c) / ROOM_C]
      : [[150, 150, 150], [220, 70, 50], Math.min(1, (c - ROOM_C) / (PLATE_HIGH_C - ROOM_C))];
  const mix = (k: number) => Math.round(from[k] + (to[k] - from[k]) * f);
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

/** The engine from the side, its flywheel face on: the cup below, the two
 *  plates and the displacer between them, the power cylinder, the crank. */
export function EngineView({ engine, angle }: { engine: StirlingEngine; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const phase = (engine.phase_deg * Math.PI) / 180;
  const pin = (a: number) => [AXLE.x - CRANK_R * Math.sin(a), AXLE.y + CRANK_R * Math.cos(a)] as const;
  const [dx, dy] = pin(angle);
  const [px, py] = pin(angle - phase);
  // Each moves as its crank pin does: the displacer up by 1 − cos θ, the piston by 1 − cos(θ − φ).
  const displacerTop = DISPLACER_LOW - CRANK_R * (1 - Math.cos(angle));
  const pistonTop = PISTON_LOW - CRANK_R * (1 - Math.cos(angle - phase));
  const rodTop = displacerTop - 58;
  const below = warmth(engine.plate_c);
  const above = warmth(engine.room_c);
  const iced = engine.plate_c <= 2;
  const spokes = [0, 1, 2].map((k) => angle + (2 * Math.PI * k) / 3);
  const label = t("experiments.stirling.view", { plate: formatNumber(engine.plate_c, 0, locale) });
  return (
    <svg viewBox="0 0 300 250" role="img" aria-label={label} className={VIEW_FRAME}>
      {/* The cup the engine stands on, its water as warm as the plate, or ice. */}
      <path d="M 70 206 L 230 206 L 218 246 L 82 246 Z" fill="currentColor" fillOpacity={0.12} />
      {iced ? (
        [86, 122, 158, 194].map((x) => (
          <rect key={x} x={x} y={212} width={22} height={20} rx={3} fill="#dff3fb" stroke="#7fb8e0" />
        ))
      ) : (
        <path d="M 72 210 L 228 210 L 218 244 L 82 244 Z" fill={below} fillOpacity={0.55} />
      )}
      <text x={236} y={232} fontSize={11} className="fill-current text-primary">
        {`${formatNumber(engine.plate_c, 0, locale)} °C`}
      </text>
      {/* The air below the displacer at the plate's warmth, above it at the room's. */}
      <rect
        x={CHAMBER.left}
        y={displacerTop + DISPLACER_TALL}
        width={CHAMBER.right - CHAMBER.left}
        height={CHAMBER.bottom - displacerTop - DISPLACER_TALL}
        fill={below}
        fillOpacity={0.45}
      />
      <rect
        x={CHAMBER.left}
        y={CHAMBER.top}
        width={CHAMBER.right - CHAMBER.left}
        height={displacerTop - CHAMBER.top}
        fill={above}
        fillOpacity={0.35}
      />
      <rect
        x={CYLINDER.x - CYLINDER.half}
        y={pistonTop + PISTON_TALL}
        width={2 * CYLINDER.half}
        height={CHAMBER.top - pistonTop - PISTON_TALL}
        fill={above}
        fillOpacity={0.35}
      />
      {/* The plates: the lower one on the cup, the upper one in the room's air. */}
      <rect x={CHAMBER.left - 6} y={CHAMBER.bottom} width={CHAMBER.right - CHAMBER.left + 12} height={5} fill={below} />
      <rect
        x={CHAMBER.left - 6}
        y={CHAMBER.top - 5}
        width={CHAMBER.right - CHAMBER.left + 12}
        height={5}
        className="fill-current"
        fillOpacity={0.55}
      />
      <g stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
        <line x1={CHAMBER.left} y1={CHAMBER.top} x2={CHAMBER.left} y2={CHAMBER.bottom} />
        <line x1={CHAMBER.right} y1={CHAMBER.top} x2={CHAMBER.right} y2={CHAMBER.bottom} />
        {/* The power cylinder, open into the space above the displacer. */}
        <line x1={CYLINDER.x - CYLINDER.half} y1={CYLINDER.top} x2={CYLINDER.x - CYLINDER.half} y2={CHAMBER.top - 5} />
        <line x1={CYLINDER.x + CYLINDER.half} y1={CYLINDER.top} x2={CYLINDER.x + CYLINDER.half} y2={CHAMBER.top - 5} />
        {/* The bearing's post. */}
        <line x1={AXLE.x} y1={AXLE.y} x2={AXLE.x} y2={CHAMBER.top - 5} strokeOpacity={0.5} />
      </g>
      {/* The displacer, light foam, and its rod through the upper plate. */}
      <rect
        x={CHAMBER.left + 4}
        y={displacerTop}
        width={CHAMBER.right - CHAMBER.left - 8}
        height={DISPLACER_TALL}
        rx={2}
        fill="#f6f3ea"
        stroke="currentColor"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={DISPLACER_ROD_X}
        y1={displacerTop}
        x2={DISPLACER_ROD_X}
        y2={rodTop}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {/* The piston. */}
      <rect
        x={CYLINDER.x - CYLINDER.half + 1}
        y={pistonTop}
        width={2 * CYLINDER.half - 2}
        height={PISTON_TALL}
        rx={1.5}
        className="fill-current text-primary"
      />
      {/* The flywheel, face on, with its spokes. */}
      <circle
        cx={AXLE.x}
        cy={AXLE.y}
        r={WHEEL_R}
        fill="none"
        stroke={hue(SCHMIDT_HUE)}
        strokeWidth={5}
        strokeOpacity={0.8}
      />
      {spokes.map((a, k) => (
        <line
          key={k}
          x1={AXLE.x}
          y1={AXLE.y}
          x2={AXLE.x - WHEEL_R * Math.sin(a)}
          y2={AXLE.y + WHEEL_R * Math.cos(a)}
          stroke={hue(SCHMIDT_HUE)}
          strokeWidth={2}
          strokeOpacity={0.8}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {/* The connecting rods from the crank pins, a quarter turn apart. */}
      <g stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" className="text-primary">
        <line x1={dx} y1={dy} x2={DISPLACER_ROD_X} y2={rodTop} />
        <line x1={px} y1={py} x2={CYLINDER.x} y2={pistonTop} />
      </g>
      <circle cx={dx} cy={dy} r={2.5} className="fill-current text-primary" />
      <circle cx={px} cy={py} r={2.5} className="fill-current text-primary" />
      <circle cx={AXLE.x} cy={AXLE.y} r={3} className="fill-current" />
    </svg>
  );
}

/** The p–V diagram: the engine's loop, its area filled, the ideal cycle
 *  dashed round it, and the point the air is at, with the last three quarters
 *  of a turn behind it. The axes hold for every plate the slider offers. */
export function LoopView({ engine, angle, speed }: { engine: StirlingEngine; angle: number; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = useMemo(() => loop(engine, LOOP_POINTS), [engine]);
  const ideal = useMemo(() => idealLoop(engine), [engine]);
  // The frame: the ideal cycle on the hottest and the coldest plate the
  // slider offers, in the engine's own geometry, so a plate moved does not
  // move the axes.
  const frame = useMemo(() => {
    const ps = [PLATE_LOW_C, PLATE_HIGH_C].flatMap((plate) =>
      idealLoop({ ...engine, plate_c: plate }).map(([, p]) => p),
    );
    const c = cycle(engine);
    const vSpan = c.max_volume_m3 - c.min_volume_m3;
    const pLow = Math.min(...ps);
    const pHigh = Math.max(...ps);
    return {
      v0: c.min_volume_m3 - 0.15 * vSpan,
      v1: c.max_volume_m3 + 0.15 * vSpan,
      p0: pLow - 0.08 * (pHigh - pLow),
      p1: pHigh + 0.08 * (pHigh - pLow),
    };
  }, [engine]);
  const W = 300;
  const H = 200;
  const pad = { left: 44, right: 10, top: 10, bottom: 30 };
  const x = (v: number) => pad.left + ((v - frame.v0) / (frame.v1 - frame.v0)) * (W - pad.left - pad.right);
  const y = (p: number) => H - pad.bottom - ((p - frame.p0) / (frame.p1 - frame.p0)) * (H - pad.top - pad.bottom);
  const path = (vp: readonly (readonly [number, number])[]) =>
    vp.map(([v, p], k) => `${k ? "L" : "M"} ${x(v).toFixed(2)} ${y(p).toFixed(2)}`).join(" ");
  const sense = speed > 0 ? 1 : speed < 0 ? -1 : 0;
  const trail =
    sense === 0
      ? []
      : Array.from({ length: TRAIL_POINTS + 1 }, (_, k) => {
          const a = angle - sense * TRAIL_RAD * (1 - k / TRAIL_POINTS);
          return [volumeM3(engine, a), pressurePa(engine, a)] as const;
        });
  const now = [volumeM3(engine, angle), pressurePa(engine, angle)] as const;
  const hpa = (p: number) => formatNumber(p / 100, 0, locale);
  const cm3 = (v: number) => formatNumber(v * 1e6, 1, locale);
  const c = cycle(engine);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={t("experiments.stirling.play.loop_view", {
        work: formatNumber(Math.abs(c.work_j) * 1000, 1, locale),
      })}
      className={VIEW_FRAME}
    >
      <g stroke="currentColor" vectorEffect="non-scaling-stroke" strokeOpacity={0.6}>
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={H - pad.bottom} />
        <line x1={pad.left} y1={H - pad.bottom} x2={W - pad.right} y2={H - pad.bottom} />
      </g>
      <g fontSize={9} className="fill-current">
        {[c.min_volume_m3, c.max_volume_m3].map((v) => (
          <text key={v} x={x(v)} y={H - pad.bottom + 11} textAnchor="middle">
            {cm3(v)}
          </text>
        ))}
        <text x={(pad.left + W - pad.right) / 2} y={H - 4} textAnchor="middle">
          {`${t("experiments.stirling.play.volume")} (cm³)`}
        </text>
        {[frame.p0 + 0.08 * (frame.p1 - frame.p0), ROOM_PA, frame.p1 - 0.08 * (frame.p1 - frame.p0)].map((p) => (
          <text key={p} x={pad.left - 4} y={y(p) + 3} textAnchor="end">
            {hpa(p)}
          </text>
        ))}
        <text
          x={10}
          y={(pad.top + H - pad.bottom) / 2}
          textAnchor="middle"
          transform={`rotate(-90 10 ${(pad.top + H - pad.bottom) / 2})`}
        >
          {`${t("experiments.stirling.play.pressure")} (hPa)`}
        </text>
      </g>
      <line
        x1={pad.left}
        y1={y(ROOM_PA)}
        x2={W - pad.right}
        y2={y(ROOM_PA)}
        stroke="currentColor"
        strokeDasharray="2 3"
        strokeOpacity={0.4}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={`${path(ideal)} Z`}
        fill="none"
        stroke={hue(IDEAL_HUE)}
        strokeDasharray="4 3"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={`${path(points.map((q) => [q.volume_m3, q.pressure_pa] as const))} Z`}
        fill={hue(SCHMIDT_HUE)}
        fillOpacity={0.18}
        stroke={hue(SCHMIDT_HUE)}
        strokeOpacity={0.3}
        vectorEffect="non-scaling-stroke"
      />
      {trail.length > 0 && (
        <path
          d={path(trail)}
          fill="none"
          stroke={hue(SCHMIDT_HUE)}
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <circle cx={x(now[0])} cy={y(now[1])} r={4} className="fill-current text-primary" />
    </svg>
  );
}
