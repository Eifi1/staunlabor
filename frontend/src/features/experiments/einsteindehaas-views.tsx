/**
 * The drawings of the magnet that turns: `SceneView`, `TraceChart`, `BeatChart`, `TrickView`.
 *
 * Apart from `einsteindehaas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `einsteindehaas-sections.tsx` the text below it, and this file the drawings. Every angle is the
 * port's (`simulate/einsteindehaas.ts`); the scene draws it far larger than it is, the marked scale tells how far.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G_OF, SPIN_G, reachRad, settledRad, type Rod, type Swing } from "./simulate/einsteindehaas";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 1;
const COIL_HUE = 3;
const IRON_HUE = 0;
const ORBIT_HUE = 4;

/** Below this many seconds a swing the eye sees a band, as in 1915, not a spot on its way. */
const BLUR_S = 0.4;
export const blurred = (rod: Rod) => rod.swing_s < BLUR_S;

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A length in the unit it reads best in. */
export function measure(metres: number): { value: number; digits: number; unit: string } {
  if (metres >= 1) return { value: metres, digits: 1, unit: "m" };
  if (metres >= 0.01) return { value: metres * 100, digits: 1, unit: "cm" };
  if (metres >= 0.0001) return { value: metres * 1000, digits: metres >= 0.001 ? 1 : 2, unit: "mm" };
  return { value: metres * 1e6, digits: metres >= 1e-6 ? 1 : 3, unit: "µm" };
}

export function lengthText(metres: number, locale: string): string {
  const { value, digits, unit } = measure(metres);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

/** The scale from its middle to its mark, metres: a round length no swing of this rod gets past, whatever carries its
 *  magnetism and whenever it is reversed, so the scale stays put when the reader changes either. */
export function scaleHalf(rod: Rod): number {
  // In time each reversal finds the whole swing left from the last: nothing drives the rod further.
  const most = 2.1 * settledRad({ ...rod, bearer: "orbit", beat: 1 }) * rod.scale_m;
  const power = 10 ** Math.floor(Math.log10(most));
  const step = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((s) => s * power >= most) ?? 10;
  return step * power;
}

/** The scene in its own units: the rod from the side on the left, the light from above on the right. */
const SCENE = { width: 480, height: 300 } as const;
const ROD = { x: 98, top: 74, bottom: 214, half: 13, coil: 42 } as const;
const LIGHT = { x: 335, y: 256, radius: 196, mark: 33, lamp: 62, lampAt: 148 } as const;
const WINDINGS = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10];

const RAD = Math.PI / 180;
/** A place on the light's side, `deg` against the clock from straight ahead, `far` from the mirror. */
const place = (deg: number, far: number): [number, number] => [
  LIGHT.x - far * Math.sin(deg * RAD),
  LIGHT.y - far * Math.cos(deg * RAD),
];

/** The rod on its thread in the coil's two halves, the light mirror at its middle; `turn` in degrees, as drawn. */
function FromTheSide({ turn, up, fast }: { turn: number; up: boolean; fast: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, top, bottom, half, coil } = ROD;
  const middle = (top + bottom) / 2;
  const heads = fast ? [-1, 1] : [up ? -1 : 1];
  const pole = (key: string) => t(`experiments.einsteindehaas.scene.${key}`);
  return (
    <g>
      <line x1={x - 24} y1={34} x2={x + 24} y2={34} stroke="currentColor" strokeWidth={4} />
      <line x1={x} y1={34} x2={x} y2={top} stroke="currentColor" strokeWidth={1.2} />
      {[-coil, coil].map((side) =>
        WINDINGS.map((k) => (
          <circle
            key={`${side} ${k}`}
            cx={x + side}
            cy={top + 6 + k * 12.8}
            r={5}
            fill={hue(COIL_HUE)}
            stroke="currentColor"
            strokeWidth={0.8}
          />
        )),
      )}
      <rect
        x={x - half}
        y={top}
        width={2 * half}
        height={bottom - top}
        rx={3}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      {/* A line scratched along the rod's front: it wanders as the rod turns. */}
      <line
        x1={x + (half - 2) * Math.sin(turn * RAD)}
        y1={top + 2}
        x2={x + (half - 2) * Math.sin(turn * RAD)}
        y2={bottom - 2}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={2}
      />
      <line x1={x} y1={top + 26} x2={x} y2={bottom - 26} stroke={hue(IRON_HUE)} strokeWidth={5} />
      {heads.map((head) => {
        const tip = head < 0 ? top + 16 : bottom - 16;
        return (
          <path
            key={head}
            d={`M${x - 8},${tip - head * 14} L${x},${tip} L${x + 8},${tip - head * 14} Z`}
            fill={hue(IRON_HUE)}
          />
        );
      })}
      <rect
        x={x - 9 * Math.cos(turn * RAD)}
        y={middle - 9}
        width={18 * Math.cos(turn * RAD)}
        height={18}
        fill={hue(LIGHT_HUE)}
        stroke="currentColor"
      />
      {!fast && (
        <g fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
          <text x={x + 24} y={top - 6}>
            {up ? pole("north") : pole("south")}
          </text>
          <text x={x + 24} y={bottom + 18}>
            {up ? pole("south") : pole("north")}
          </text>
        </g>
      )}
    </g>
  );
}

/** From above: the lamp's ray to the mirror and on to the scale, a spot on its way or, when fast, the band. */
function FromAbove({ spot, band, half }: { spot: number; band: number | null; half: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, radius, mark, lamp, lampAt } = LIGHT;
  const arc = (from: number, to: number, far: number) => {
    const [a, b] = [place(from, far), place(to, far)];
    return `M${points([a])} A${far},${far} 0 0 1 ${points([b])}`;
  };
  const [lx, ly] = place(lamp, lampAt);
  const lit = band === null ? place(spot, radius) : null;
  // Half the lamp's angle is the mirror's rest; the light turns twice as far as the mirror.
  const facing = lamp / 2 + (band === null ? spot / 2 : 0);
  const { value, unit } = measure(half);
  return (
    <g>
      <path d={arc(mark + 5, -mark - 5, radius)} fill="none" stroke="currentColor" strokeWidth={2} />
      {[-1, -0.5, 0, 0.5, 1].map((share) => {
        const [a, b, c] = [radius, radius + 7, radius + 17].map((far) => place(share * mark, far));
        return (
          <g key={share}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="currentColor" strokeWidth={1.5} />
            <text x={c[0]} y={c[1] + 3} fontSize={11} textAnchor="middle" className="fill-current">
              {share === 0 ? "0" : `${formatSig(value * Math.abs(share), locale)}\u00a0${unit}`}
            </text>
          </g>
        );
      })}
      <line x1={lx} y1={ly} x2={x} y2={y} stroke={hue(LIGHT_HUE)} strokeWidth={2} />
      {lit ? (
        <>
          <line x1={x} y1={y} x2={lit[0]} y2={lit[1]} stroke={hue(LIGHT_HUE)} strokeWidth={2} />
          <circle cx={lit[0]} cy={lit[1]} r={6} fill={hue(LIGHT_HUE)} stroke="currentColor" />
        </>
      ) : (
        <>
          <path
            d={`${arc(band ?? 0, -(band ?? 0), radius)} L${x},${y} Z`}
            fill={hue(LIGHT_HUE)}
            fillOpacity={0.3}
            stroke={hue(LIGHT_HUE)}
          />
          <path d={arc(band ?? 0, -(band ?? 0), radius)} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={8} />
        </>
      )}
      <circle cx={lx} cy={ly} r={9} fill={hue(LIGHT_HUE)} stroke="currentColor" strokeWidth={1.4} />
      <g transform={`rotate(${(-facing).toFixed(2)} ${x} ${y})`}>
        <circle cx={x} cy={y + 9} r={8} className="fill-surface" stroke="currentColor" strokeWidth={1.4} />
        <line x1={x - 13} y1={y} x2={x + 13} y2={y} stroke="currentColor" strokeWidth={4} />
      </g>
    </g>
  );
}

/** The band the spot has covered over the last swing, metres; when fast, the one it covers now. */
export function bandNow(rod: Rod, track: readonly Moment[], now: Swing): number {
  if (blurred(rod)) return 4 * reachRad(rod, now) * rod.scale_m;
  const last = track.filter((m) => m.t >= now.t - rod.swing_s).map((m) => m.angle);
  return 2 * (Math.max(now.angle, ...last) - Math.min(now.angle, ...last)) * rod.scale_m;
}

/** The rod in its coil from the side, and from above the light its mirror throws on the scale. */
export function SceneView({ rod, now, band }: { rod: Rod; now: Swing; band: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const half = scaleHalf(rod);
  const fast = blurred(rod);
  const degrees = (angle: number) => {
    const drawn = ((2 * angle * rod.scale_m) / half) * LIGHT.mark;
    return Math.max(-LIGHT.mark - 4, Math.min(LIGHT.mark + 4, drawn));
  };
  const spot = degrees(now.angle);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.einsteindehaas.scene.${key}`, o);
  const resting = now.count === 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.einsteindehaas.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FromTheSide turn={fast ? 0 : spot} up={now.up} fast={fast && !resting} />
      <FromAbove spot={spot} band={fast && !resting ? degrees(reachRad(rod, now)) : null} half={half} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={ROD.x} y={18}>
          {w("side")}
        </text>
        <text x={LIGHT.x} y={18}>
          {w("above")}
        </text>
      </g>
      <text x={LIGHT.x} y={292} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {resting ? w("rest") : w("band", { band: lengthText(band, locale) })}
      </text>
    </svg>
  );
}

/** One moment of the swing, as the chart keeps it. */
export interface Moment {
  t: number;
  angle: number;
  reach: number;
  up: boolean;
}

/** The seconds the chart shows and the page keeps: ten swings, and at least five seconds. */
export const trackS = (rod: Rod) => Math.max(10 * rod.swing_s, 5);
const TRACE = { width: 340, height: 196, left: 52, right: 330, middle: 84, half: 58, strip: 156 } as const;

/** The stretches in which the north pole stayed up or down. */
function stretches(track: readonly Moment[]): { from: number; to: number; up: boolean }[] {
  const out: { from: number; to: number; up: boolean }[] = [];
  for (const { t, up } of track) {
    const last = out[out.length - 1];
    if (last?.up === up) last.to = t;
    else {
      if (last) last.to = t;
      out.push({ from: t, to: t, up });
    }
  }
  return out;
}

/** Where the spot was over the last swings; when fast, the band it filled. Under it when the north pole was up. */
export function TraceChart({ rod, track }: { rod: Rod; track: readonly Moment[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, middle, half: tall, strip } = TRACE;
  const span = trackS(rod);
  const from = Math.max(0, track[track.length - 1].t - span);
  const half = scaleHalf(rod);
  const x = (s: number) => left + ((s - from) / span) * (right - left);
  const y = (angle: number) => middle - Math.max(-1.1, Math.min(1.1, (2 * angle * rod.scale_m) / half)) * tall;
  const fast = blurred(rod);
  const w = (key: string) => t(`experiments.einsteindehaas.trace.${key}`);
  const tick = [1, 2, 5, 10, 20].find((s) => span / s <= 6) ?? 20;
  const seconds = Array.from({ length: 8 }, (_, k) => (Math.ceil(from / tick) + k) * tick).filter(
    (s) => s <= from + span,
  );
  const upper = track.map((m): [number, number] => [x(m.t), y(m.reach)]);
  const lower = track.map((m): [number, number] => [x(m.t), y(-m.reach)]).reverse();
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.einsteindehaas.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={14} fontSize={10} className="fill-current">
        {w("spot")}
      </text>
      {[-1, 0, 1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            y1={middle - share * tall}
            x2={right}
            y2={middle - share * tall}
            stroke="currentColor"
            strokeOpacity={share ? 0.2 : 0.6}
          />
          <text x={left - 5} y={middle - share * tall + 3} fontSize={10} textAnchor="end" className="fill-current">
            {share ? lengthText(half, locale) : "0"}
          </text>
        </g>
      ))}
      {fast ? (
        <polygon points={points([...upper, ...lower])} fill={hue(LIGHT_HUE)} fillOpacity={0.6} />
      ) : (
        <>
          <polyline
            points={points(track.map((m) => [x(m.t), y(m.angle)]))}
            fill="none"
            stroke={hue(LIGHT_HUE)}
            strokeWidth={2}
          />
          {stretches(track).map((s, k) => (
            <rect
              key={k}
              x={x(s.from)}
              y={s.up ? strip : strip + 8}
              width={Math.max(0.5, x(s.to) - x(s.from))}
              height={6}
              fill={hue(IRON_HUE)}
            />
          ))}
          <text x={left - 5} y={strip + 10} fontSize={10} textAnchor="end" className="fill-current">
            {w("pole")}
          </text>
        </>
      )}
      {seconds.map((s) => (
        <text key={s} x={x(s)} y={182} fontSize={10} textAnchor="middle" className="fill-current">
          {s}
        </text>
      ))}
      <text x={right} y={193} fontSize={10} textAnchor="end" className="fill-current">
        {w("axis_time")}
      </text>
    </svg>
  );
}

const BEAT = { width: 340, height: 200, left: 52, right: 328, top: 44, base: 164 } as const;

/** Where the swing settles over the beat of the reversals: iron as measured, and with orbits alone. */
export function BeatChart({ rod }: { rod: Rod }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = BEAT;
  // Twelve half widths of the resonance to either side, or as far as the page's slider goes.
  const span = Math.min(0.5, (12 * rod.swing_s) / (2 * Math.PI * rod.fade_s));
  const band = (bearer: Rod["bearer"], beat: number) => 4 * settledRad({ ...rod, bearer, beat }) * rod.scale_m;
  const beats = Array.from({ length: 161 }, (_, k) => 1 + span * (k / 80 - 1));
  const highest = Math.max(...beats.map((beat) => band("orbit", beat))) * 1.05;
  const x = (beat: number) => left + ((beat - 1 + span) / (2 * span)) * (right - left);
  const y = (metres: number) => base - (metres / highest) * (base - top);
  const shown = Math.abs(rod.beat - 1) <= span * (1 + 1e-9);
  const w = (key: string) => t(`experiments.einsteindehaas.beat.${key}`);
  const percent = (beat: number) => `${formatNumber(100 * beat, span < 0.02 ? 1 : 0, locale)}\u00a0%`;
  const curves = [
    { bearer: "orbit" as const, hue: ORBIT_HUE, y: 14 },
    { bearer: "iron" as const, hue: IRON_HUE, y: 29 },
  ];
  return (
    <svg
      viewBox={`0 0 ${BEAT.width} ${BEAT.height}`}
      role="img"
      aria-label={t("experiments.einsteindehaas.view_beat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {curves.map((curve) => (
        <g key={curve.bearer}>
          <line x1={left} y1={curve.y - 4} x2={left + 18} y2={curve.y - 4} stroke={hue(curve.hue)} strokeWidth={3} />
          <text x={left + 24} y={curve.y} fontSize={10} className="fill-current">
            {w(curve.bearer)}
          </text>
          <polyline
            points={points(beats.map((beat) => [x(beat), y(band(curve.bearer, beat))]))}
            fill="none"
            stroke={hue(curve.hue)}
            strokeWidth={2}
          />
        </g>
      ))}
      {shown && (
        <>
          <line
            x1={x(rod.beat)}
            y1={y(band(rod.bearer, rod.beat))}
            x2={x(rod.beat)}
            y2={base}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <circle
            cx={x(rod.beat)}
            cy={y(band(rod.bearer, rod.beat))}
            r={4.5}
            className="fill-surface"
            stroke="currentColor"
            strokeWidth={2}
          />
        </>
      )}
      <text x={left - 5} y={top + 4} fontSize={10} textAnchor="end" className="fill-current">
        {lengthText(highest, locale)}
      </text>
      <text x={left - 5} y={base + 3} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      {[1 - span, 1, 1 + span].map((beat, k) => (
        <text
          key={beat}
          x={x(beat)}
          y={base + 14}
          fontSize={10}
          textAnchor={k === 0 ? "start" : k === 1 ? "middle" : "end"}
          className="fill-current"
        >
          {percent(beat)}
        </text>
      ))}
      <text x={right} y={base + 29} fontSize={10} textAnchor="end" className="fill-current">
        {w("axis")}
      </text>
    </svg>
  );
}

const TRICK = { width: 340, height: 196, y: 62, foot: 88, arrow: 72, left: 88, right: 252 } as const;

/** An arrow of the trick's drawing, from `y` straight down or up. */
function Arrow({ x, y, long, hue }: { x: number; y: number; long: number; hue: string }) {
  const way = Math.sign(long);
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + long - way * 8} stroke={hue} strokeWidth={4} />
      <path d={`M${x - 6},${y + long - way * 10} L${x},${y + long} L${x + 6},${y + long - way * 10} Z`} fill={hue} />
    </g>
  );
}

/** The same magnetism twice, from an electron that circles and from one that spins: half the angular momentum. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { y, foot, arrow, left, right } = TRICK;
  const w = (key: string) => t(`experiments.einsteindehaas.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.einsteindehaas.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse cx={left} cy={y - 16} rx={36} ry={11} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <circle cx={left} cy={y - 16} r={3} fill="currentColor" />
      <circle cx={left + 34} cy={y - 12} r={6} fill={hue(COIL_HUE)} stroke="currentColor" />
      <circle cx={right} cy={y - 16} r={13} fill={hue(COIL_HUE)} stroke="currentColor" />
      <path
        d={`M${right - 20},${y - 14} A20,7 0 0 0 ${right + 18},${y - 11}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {[
        { x: left, name: "orbit", g: G_OF.orbit },
        { x: right, name: "spin", g: SPIN_G },
      ].map(({ x, name, g }) => (
        <g key={name}>
          <text x={x} y={18} fontSize={12} textAnchor="middle" className="fill-current">
            {w(name)}
          </text>
          <Arrow x={x - 26} y={foot + arrow} long={-arrow} hue={hue(IRON_HUE)} />
          <Arrow x={x + 26} y={foot} long={arrow / g} hue={hue(ORBIT_HUE)} />
        </g>
      ))}
      {[
        { x: 14, hue: IRON_HUE, name: "magnetism" },
        { x: 176, hue: ORBIT_HUE, name: "momentum" },
      ].map((key) => (
        <g key={key.name}>
          <rect x={key.x} y={177} width={10} height={10} fill={hue(key.hue)} />
          <text x={key.x + 15} y={186} fontSize={10.5} className="fill-current">
            {w(key.name)}
          </text>
        </g>
      ))}
    </svg>
  );
}
