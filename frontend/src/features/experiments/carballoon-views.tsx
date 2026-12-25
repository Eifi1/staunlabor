/**
 * The drawings of the page on the balloon in the car: `CarView`, `SlopeView`, `SwingChart`.
 *
 * Apart from `carballoon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `carballoon-sections.tsx` the text below it, and this file the drawings. The strings' leans and the slant
 * of the lines of equal pressure are the port's (`simulate/carballoon.ts`); the car is a sketch of ours.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AFTER_S,
  BALL_M,
  CABIN_M,
  STEP_S,
  type CarballoonFigures,
  type Drive,
  type Track,
} from "./simulate/carballoon";
import { STAGE, VIEW_FRAME } from "./stage";

const BALLOON_HUE = 0;
const BALL_HUE = 2;
const AIR_HUE = 4;

/** A number rounded first, so that a last bit under naught does not read "−0". */
const written = (value: number, digits: number, locale: string) =>
  formatNumber(Number(value.toFixed(digits)) + 0, digits, locale);

const radians = (deg: number) => (deg * Math.PI) / 180;

/** Both strings' leans at one moment, degrees, and whether the push is on. */
interface Moment {
  balloon: number;
  ball: number;
  pushing: boolean;
}

/** The leans `t` seconds after the push set in, between two steps of the track. */
function momentAt(drive: Drive, swung: Track, t: number): Moment {
  const last = swung.balloon_deg.length - 1;
  const at = Math.min(last, Math.max(0, t / STEP_S));
  const [low, share] = [Math.floor(at), at % 1];
  const read = (leans: number[]) => leans[low] + share * (leans[Math.min(last, low + 1)] - leans[low]);
  return { balloon: read(swung.balloon_deg), ball: read(swung.ball_deg), pushing: t > 0 && t < drive.push_s };
}

/** The cabin in the drawing: `px` to a metre, its rear end at `x`, its floor at `floor`; the two knots, metres. */
const CABIN = { px: 150, x: 20, floor: 226, height_m: 1.2, balloon_m: 1.6, ball_m: 0.9 } as const;
const CEILING = CABIN.floor - CABIN.height_m * CABIN.px;
const FRONT = CABIN.x + CABIN_M * CABIN.px;
/** From one line of equal pressure to the next up an upright line, m: 2 Pa of air at rest, 2/(1.2041 · 9.80665). */
const LINE_M = 0.1694;

/** A body on its string: the knot, and which way along the slanted line it is held. */
function Tied({
  x,
  y,
  up,
  lean,
  line,
  string,
  size,
  colour,
}: {
  x: number;
  y: number;
  /** 1 for the balloon, which pulls up; −1 for the ball. */
  up: 1 | -1;
  lean: number;
  /** The line it swings about, degrees. */
  line: number;
  string: number;
  size: number;
  colour: string;
}) {
  const end = (deg: number, metres: number): [number, number] => [
    x + up * metres * CABIN.px * Math.sin(radians(deg)),
    y - up * metres * CABIN.px * Math.cos(radians(deg)),
  ];
  const [cx, cy] = end(lean, string);
  const [kx, ky] = end(lean, string - size / 2);
  const [lx, ly] = end(line, string + size / 2 + 0.1);
  return (
    <g>
      <line x1={x} y1={y} x2={lx} y2={ly} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <line x1={x} y1={y} x2={kx} y2={ky} stroke={colour} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={(size / 2) * CABIN.px} fill={colour} />
      <circle cx={x} cy={y} r={3} fill="currentColor" />
    </g>
  );
}

/** The car from the side, its front to the right, with what hangs and floats in it. */
function Car({ drive, lean, now }: { drive: Drive; lean: number; now: Moment }) {
  const hue = useChartHue();
  const clip = useId();
  // The slant of the lines of equal pressure: across the line both strings swing about.
  const slant = now.pushing ? Math.tan(radians(lean)) : 0;
  const width = CABIN_M * CABIN.px;
  const lines = Array.from({ length: 41 }, (_, i) => CABIN.floor + (20 - i) * LINE_M * CABIN.px);
  return (
    <g>
      <path
        d={`M${FRONT},130 L${FRONT + 12},162 L${FRONT + 40},172 L${FRONT + 42},${CABIN.floor} L${FRONT},${CABIN.floor} Z`}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={CABIN.x} y={CEILING} width={width} height={CABIN.floor - CEILING} rx={8} className="fill-surface" />
      <clipPath id={clip}>
        <rect x={CABIN.x} y={CEILING} width={width} height={CABIN.floor - CEILING} rx={8} />
      </clipPath>
      <g clipPath={`url(#${clip})`} stroke={hue(AIR_HUE)} strokeOpacity={0.55}>
        {lines.map((y, i) => (
          <line key={i} x1={CABIN.x} y1={y} x2={FRONT} y2={y + slant * width} />
        ))}
      </g>
      <rect
        x={CABIN.x}
        y={CEILING}
        width={width}
        height={CABIN.floor - CEILING}
        rx={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      {[CABIN.x + 65, FRONT - 40].map((x) => (
        <g key={x}>
          <circle cx={x} cy={CABIN.floor + 10} r={22} className="fill-surface" stroke="currentColor" strokeWidth={6} />
          <circle cx={x} cy={CABIN.floor + 10} r={5} fill="currentColor" />
        </g>
      ))}
      <Tied
        x={CABIN.x + CABIN.ball_m * CABIN.px}
        y={CEILING}
        up={-1}
        lean={now.ball}
        line={now.pushing ? lean : 0}
        string={drive.string_m}
        size={BALL_M}
        colour={hue(BALL_HUE)}
      />
      <Tied
        x={CABIN.x + CABIN.balloon_m * CABIN.px}
        y={CABIN.floor}
        up={1}
        lean={now.balloon}
        line={now.pushing ? lean : 0}
        string={drive.string_m}
        size={drive.diameter_m}
        colour={hue(BALLOON_HUE)}
      />
    </g>
  );
}

/** The car on the road; `clock` is null for the picture of where both come to rest while the push lasts. */
export function CarView({
  drive,
  shown,
  swung,
  clock,
}: {
  drive: Drive;
  shown: CarballoonFigures;
  swung: Track;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.carballoon.scene.${key}`);
  const now: Moment =
    clock === null ? { balloon: shown.lean_deg, ball: shown.lean_deg, pushing: true } : momentAt(drive, swung, clock);
  const a = now.pushing ? drive.accel_ms2 : 0;
  const [middle, reach] = [225, 12 * a];
  const tip = middle + reach;
  const side = Math.sign(a);
  return (
    <svg
      viewBox="0 0 450 304"
      role="img"
      aria-label={t("experiments.carballoon.view_car")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={14}>
        <text x={CABIN.x} y={26}>
          {w("rear")}
        </text>
        <text x={middle} y={26} textAnchor="middle" fontWeight={600}>
          {clock === null ? w("settled") : `${formatNumber(clock, 1, locale)} s`}
        </text>
        <text x={FRONT} y={26} textAnchor="end">
          {w("front")}
        </text>
      </g>
      <Car drive={drive} lean={shown.lean_deg} now={now} />
      <line x1={0} y1={261} x2={450} y2={261} stroke="currentColor" strokeWidth={2} />
      {a !== 0 && (
        <g fill={hue(BALLOON_HUE)} stroke={hue(BALLOON_HUE)}>
          <line x1={middle - reach} y1={276} x2={tip} y2={276} strokeWidth={4} />
          <polygon points={`${tip + side * 9},276 ${tip},269 ${tip},283`} stroke="none" />
        </g>
      )}
      <text x={middle} y={298} fontSize={13} textAnchor="middle" className="fill-current">
        {`${written(a, 1, locale)} m/s²`}
      </text>
    </svg>
  );
}

/** The same car at rest on the slope that gives the same picture: down is down again, and both strings hang plumb. */
export function SlopeView({ drive, shown }: { drive: Drive; shown: CarballoonFigures }) {
  const { t } = useTranslation();
  const lean = shown.lean_deg;
  return (
    <svg
      viewBox="0 0 450 310"
      role="img"
      aria-label={t("experiments.carballoon.view_slope")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(225 150) scale(0.9) rotate(${(-lean).toFixed(3)}) translate(-228 -152)`}>
        <line x1={-60} y1={261} x2={520} y2={261} stroke="currentColor" strokeWidth={2} />
        <Car drive={drive} lean={lean} now={{ balloon: lean, ball: lean, pushing: true }} />
      </g>
    </svg>
  );
}

const PLOT = { width: 340, height: 200, left: 38, right: 330, top: 34, bottom: 164 } as const;

const ticks = (low: number, high: number, step: number) =>
  Array.from(
    { length: Math.floor(high / step) - Math.ceil(low / step) + 1 },
    (_, i) => (Math.ceil(low / step) + i) * step,
  );

/** Both strings' leans over the time, and the line they swing about. */
export function SwingChart({
  drive,
  shown,
  swung,
  clock,
}: {
  drive: Drive;
  shown: CarballoonFigures;
  swung: Track;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.carballoon.chart.${key}`);
  const end = drive.push_s + AFTER_S;
  const all = [...swung.balloon_deg, ...swung.ball_deg];
  // At least twelve degrees, or a steady drive would fill the chart with nothing.
  const low = Math.min(-6, ...all) - 2;
  const high = Math.max(6, ...all) + 2;
  const step = high - low > 90 ? 30 : high - low > 45 ? 20 : high - low > 22 ? 10 : 5;
  const x = (s: number) => PLOT.left + (s / end) * (PLOT.right - PLOT.left);
  const y = (deg: number) => PLOT.bottom - ((deg - low) / (high - low)) * (PLOT.bottom - PLOT.top);
  const curve = (leans: number[]) =>
    leans
      .map((lean, i) => [i, lean] as const)
      .filter(([i]) => i % 5 === 0)
      .map(([i, lean]) => `${x(i * STEP_S).toFixed(1)},${y(lean).toFixed(1)}`)
      .join(" ");
  const line = [
    [0, shown.lean_deg],
    [drive.push_s, shown.lean_deg],
    [drive.push_s, 0],
    [end, 0],
  ];
  const now = clock === null ? null : momentAt(drive, swung, clock);
  const curves = [
    { key: "balloon", leans: swung.balloon_deg, colour: hue(BALLOON_HUE), at: now?.balloon, name: 8 },
    { key: "ball", leans: swung.ball_deg, colour: hue(BALL_HUE), at: now?.ball, name: 98 },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.carballoon.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        {ticks(low, high, step).map((v) => (
          <g key={v}>
            <line
              x1={PLOT.left}
              y1={y(v)}
              x2={PLOT.right}
              y2={y(v)}
              stroke="currentColor"
              strokeOpacity={v === 0 ? 0.6 : 0.2}
            />
            <text x={PLOT.left - 5} y={y(v) + 3} textAnchor="end">
              {`${written(v, 0, locale)}°`}
            </text>
          </g>
        ))}
        {ticks(0, end, end > 12 ? 5 : 2).map((v) => (
          <text key={v} x={x(v)} y={PLOT.bottom + 14} textAnchor="middle">
            {written(v, 0, locale)}
          </text>
        ))}
        <text x={PLOT.right} y={PLOT.bottom + 29} textAnchor="end">
          {w("axis_time")}
        </text>
      </g>
      {[...curves].reverse().map(({ key, leans, colour, at }) => (
        <g key={key}>
          <polyline points={curve(leans)} fill="none" stroke={colour} strokeWidth={2.5} />
          {clock !== null && at !== undefined && (
            <circle cx={x(Math.min(clock, end))} cy={y(at)} r={4.5} fill={colour} />
          )}
        </g>
      ))}
      <polyline
        points={line.map(([s, deg]) => `${x(s).toFixed(1)},${y(deg).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <g fontSize={10} className="fill-current">
        {curves.map(({ key, colour, name }) => (
          <g key={key}>
            <line x1={name} y1={14} x2={name + 18} y2={14} stroke={colour} strokeWidth={2.5} />
            <text x={name + 22} y={17}>
              {w(key)}
            </text>
          </g>
        ))}
        <line x1={178} y1={14} x2={196} y2={14} stroke="currentColor" strokeWidth={2.5} strokeDasharray="6 3" />
        <text x={200} y={17}>
          {w("line")}
        </text>
      </g>
    </svg>
  );
}
