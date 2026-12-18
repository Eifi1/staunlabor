/**
 * The drawings of power from the legs: `SceneView`, `PowerChart`, `BoilChart`, and
 * `durationText`, the way a time is written on the page.
 *
 * Apart from `pedal-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pedal-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/pedal.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOIL_C,
  BULB_W,
  LED_W,
  MOST_RPM,
  RIDERS,
  point,
  type Cup,
  type Loads,
  type PedalFigures,
  type PedalPoint,
  type Rider,
} from "./simulate/pedal";
import { STAGE, VIEW_FRAME } from "./stage";

type Translate = (key: string, values?: Record<string, string>) => string;

/** A time as the page writes it: seconds, minutes and seconds, or hours and minutes. */
export function durationText(t: Translate, seconds: number): string {
  const k = (key: string, values: Record<string, string>) => t(`experiments.pedal.play.time.${key}`, values);
  const s = Math.round(seconds);
  if (s < 60) return k("s", { s: String(s) });
  if (s < 3600) return k("ms", { min: String(Math.floor(s / 60)), s: String(s % 60) });
  const m = Math.round(seconds / 60);
  return k("hm", { h: String(Math.floor(m / 60)), min: String(m % 60) });
}

/** The scene in its own units: the wheels, the bottom bracket, the hip, the crank and a leg's two halves. */
const SCENE = { width: 560, height: 300, ground: 290 };
const REAR = { x: 120, y: 200, r: 52 };
const FRONT = { x: 310, y: 200, r: 52 };
const BB = { x: 195, y: 212 };
const HIP = { x: 178, y: 118 };
const CRANK = 24;
const LEG = 62;
/** Where the loads hang on the generator's two wires, and each load's height. */
const BUS_X = 372;
const ROWS = { heater: 75, bulb: 160, led: 238 } as const;
const GLOW_HUE = 4;
const HOT_HUE = 1;
const COLD_HUE = 0;

/** The knee of a leg from the hip to the pedal, bent forwards. */
function knee(px: number, py: number): [number, number] {
  const dx = px - HIP.x;
  const dy = py - HIP.y;
  const d = Math.hypot(dx, dy);
  const h = Math.sqrt(Math.max(0, LEG * LEG - (d / 2) ** 2));
  return [HIP.x + dx / 2 + (h * dy) / d, HIP.y + dy / 2 - (h * dx) / d];
}

/** One leg, hip to knee to pedal, and its foot. */
function Leg({ angle, far }: { angle: number; far: boolean }) {
  const px = BB.x + CRANK * Math.cos(angle);
  const py = BB.y + CRANK * Math.sin(angle);
  const [kx, ky] = knee(px, py);
  return (
    <g stroke="currentColor" strokeWidth={far ? 4 : 5} strokeLinecap="round" strokeOpacity={far ? 0.35 : 0.85}>
      <polyline
        points={`${HIP.x},${HIP.y} ${kx.toFixed(1)},${ky.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}`}
        fill="none"
      />
      <line x1={px - 4} y1={py} x2={px + 9} y2={py} strokeWidth={3} />
    </g>
  );
}

/** A wheel with six spokes, turned by `turn`. */
function Wheel({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  return (
    <g stroke="currentColor" fill="none">
      <circle cx={x} cy={y} r={r} strokeWidth={4} strokeOpacity={0.7} />
      {[0, 1, 2].map((k) => {
        const a = turn + (k * Math.PI) / 3;
        const [c, s] = [r * Math.cos(a), r * Math.sin(a)];
        return <line key={k} x1={x - c} y1={y - s} x2={x + c} y2={y + s} strokeOpacity={0.35} />;
      })}
    </g>
  );
}

/** The bicycle on its stand, its rider, the chain and the generator at the back wheel's tyre. */
function Bicycle({ angle, force }: { angle: number; force: number }) {
  const front = Math.cos(angle) >= 0 ? angle : angle + Math.PI;
  const [fx, fy] = [BB.x + CRANK * Math.cos(front), BB.y + CRANK * Math.sin(front)];
  const arrow = Math.min(46, force / 5);
  const [tx, ty] = [-Math.sin(front), Math.cos(front)];
  const wheel = angle * 3;
  return (
    <g>
      <line x1={0} y1={SCENE.ground} x2={360} y2={SCENE.ground} stroke="currentColor" strokeOpacity={0.4} />
      <path
        d={`M${REAR.x},${REAR.y} L95,${SCENE.ground} M${REAR.x},${REAR.y} L150,${SCENE.ground}`}
        stroke="currentColor"
        strokeWidth={3}
        strokeOpacity={0.5}
      />
      <rect
        x={FRONT.x - 24}
        y={FRONT.y + FRONT.r}
        width={48}
        height={SCENE.ground - FRONT.y - FRONT.r}
        rx={3}
        className="fill-current"
        fillOpacity={0.2}
      />
      <Wheel {...REAR} turn={wheel} />
      <Wheel {...FRONT} turn={0} />
      <Leg angle={angle + Math.PI} far />
      <path
        d={`M${REAR.x},${REAR.y} L${BB.x},${BB.y} L178,132 Z M178,132 L290,132 L296,150 L${BB.x},${BB.y} M296,150 L${FRONT.x},${FRONT.y} M290,132 L286,110 L302,112`}
        stroke="currentColor"
        strokeWidth={3.5}
        fill="none"
        strokeLinejoin="round"
      />
      <line x1={160} y1={124} x2={188} y2={124} stroke="currentColor" strokeWidth={6} strokeLinecap="round" />
      <g stroke="currentColor" strokeOpacity={0.6}>
        <line x1={BB.x} y1={BB.y - 14} x2={REAR.x} y2={REAR.y - 6} />
        <line x1={BB.x} y1={BB.y + 14} x2={REAR.x} y2={REAR.y + 6} />
        <circle cx={BB.x} cy={BB.y} r={14} fill="none" strokeWidth={2} />
      </g>
      <line
        x1={BB.x - CRANK * Math.cos(angle)}
        y1={BB.y - CRANK * Math.sin(angle)}
        x2={BB.x + CRANK * Math.cos(angle)}
        y2={BB.y + CRANK * Math.sin(angle)}
        stroke="currentColor"
        strokeWidth={4}
      />
      <g stroke="currentColor" strokeWidth={5} strokeLinecap="round" fill="none" strokeOpacity={0.85}>
        <polyline points={`${HIP.x},${HIP.y} 250,74 292,110`} />
      </g>
      <circle cx={262} cy={52} r={11} className="fill-current" fillOpacity={0.85} />
      <Leg angle={angle} far={false} />
      {arrow > 1 && (
        <line
          x1={fx}
          y1={fy}
          x2={fx + tx * arrow}
          y2={fy + ty * arrow}
          stroke="currentColor"
          strokeWidth={2.5}
          markerEnd="url(#pedal-arrow)"
        />
      )}
      <circle cx={REAR.x - REAR.r - 7} cy={REAR.y} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect
        x={14}
        y={182}
        width={38}
        height={36}
        rx={6}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <text x={33} y={205} fontSize={14} textAnchor="middle" className="fill-current" fontWeight={600}>
        G
      </text>
    </g>
  );
}

/** A switch on a load's branch: closed, a straight line; open, lifted. */
function Branch({ y, on }: { y: number; on: boolean }) {
  return (
    <g stroke="currentColor" fill="none">
      <line x1={BUS_X} y1={y} x2={BUS_X + 10} y2={y} />
      <circle cx={BUS_X + 10} cy={y} r={2} className="fill-current" />
      <line x1={BUS_X + 10} y1={y} x2={BUS_X + 28} y2={on ? y : y - 10} strokeWidth={2} />
      <line x1={BUS_X + 28} y1={y} x2={BUS_X + 38} y2={y} />
    </g>
  );
}

/** The cup: its water as deep as poured, warmer the redder, the heater's coil, a thermometer. */
function CupLoad({ cup, temp, heat, on }: { cup: Cup; temp: number; heat: number; on: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const y0 = ROWS.heater;
  const depth = 8 + 52 * Math.min(1, cup.water_kg);
  const warm = Math.max(0, Math.min(1, (temp - 15) / (BOIL_C - 15)));
  const coil = Array.from({ length: 9 }, (_, k) => `${414 + k * 6},${y0 + 30 + (k % 2 ? 5 : -2)}`).join(" ");
  return (
    <g>
      <Branch y={y0} on={on} />
      <rect x={410} y={y0 + 36 - depth} width={60} height={depth} fill={hue(COLD_HUE)} fillOpacity={0.35} />
      <rect x={410} y={y0 + 36 - depth} width={60} height={depth} fill={hue(HOT_HUE)} fillOpacity={0.6 * warm} />
      <path
        d={`M408,${y0 - 32} L410,${y0 + 38} L470,${y0 + 38} L472,${y0 - 32}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <polyline points={coil} fill="none" stroke={on && heat > 0 ? hue(GLOW_HUE) : "currentColor"} strokeWidth={2} />
      {temp >= BOIL_C &&
        [420, 440, 458].map((x, k) => (
          <circle key={x} cx={x} cy={y0 + 30 - depth + 4 * k} r={2.5} fill="none" stroke="currentColor" />
        ))}
      <rect x={484} y={y0 - 30} width={6} height={66} rx={3} fill="none" stroke="currentColor" />
      <rect x={485} y={y0 + 35 - 64 * (temp / BOIL_C)} width={4} height={64 * (temp / BOIL_C)} fill={hue(HOT_HUE)} />
      <text x={496} y={y0 + 4} fontSize={12} className="fill-current">
        {`${formatNumber(temp, 1, locale)} °C`}
      </text>
    </g>
  );
}

/** A lamp: its glow as strong as its share of its rated power, and what it gets of its rating. */
function Lamp({ y, watts, rated, on, led }: { y: number; watts: number; rated: number; on: boolean; led: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const share = watts / rated;
  const glow = on && watts > 0 ? 14 + 16 * Math.sqrt(Math.min(share, 2)) : 0;
  return (
    <g>
      <Branch y={y} on={on} />
      {glow > 0 && (
        <circle cx={440} cy={y - 4} r={glow} fill={hue(GLOW_HUE)} fillOpacity={0.15 + 0.35 * Math.min(1, share)} />
      )}
      {led ? (
        <path d={`M428,${y + 2} A12,12 0 0 1 452,${y + 2} Z`} fill="none" stroke="currentColor" strokeWidth={2} />
      ) : (
        <circle cx={440} cy={y - 6} r={13} fill="none" stroke="currentColor" strokeWidth={2} />
      )}
      <rect x={434} y={y + 4} width={12} height={9} className="fill-current" fillOpacity={0.6} />
      <line x1={BUS_X + 38} y1={y} x2={428} y2={y} stroke="currentColor" />
      <text x={480} y={y + 2} fontSize={12} className="fill-current">
        {`${formatNumber(watts, 1, locale)} / ${formatNumber(rated, 0, locale)} W`}
      </text>
    </g>
  );
}

/**
 * The exhibit from the side: the rider pedalling at the cadence (the crank at
 * `angle`), the average force along the front pedal's circle as an arrow, the
 * back wheel turning the generator (G) by its tyre; the generator's two wires
 * to the cup, the bulb and the LED lamp, each behind its switch, with the
 * terminals' voltage and current above them.
 */
export function SceneView({
  cup,
  loads,
  at,
  temp,
  angle,
}: {
  cup: Cup;
  loads: Loads;
  at: PedalPoint;
  temp: number;
  angle: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const wire = `M33,182 L33,12 L${BUS_X},12 L${BUS_X},${ROWS.led + 10}`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pedal.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="pedal-arrow" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <Bicycle angle={angle} force={at.pedal_n} />
      <path d={wire} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <text x={BUS_X + 8} y={30} fontSize={12} className="fill-current">
        {`${formatNumber(at.volts, 1, locale)} V · ${formatNumber(at.current_a, 1, locale)} A`}
      </text>
      <CupLoad cup={cup} temp={temp} heat={at.heater_w} on={loads.heater} />
      <Lamp y={ROWS.bulb} watts={at.bulb_w} rated={BULB_W} on={loads.bulb} led={false} />
      <Lamp y={ROWS.led} watts={at.led_w} rated={LED_W} on={loads.led} led />
    </svg>
  );
}

/** The power chart in its own units, and the highest power it shows. */
const CHART = { width: 560, height: 254, left: 44, right: 540, top: 26, base: 218 };
const MOST_W = 500;
const LOAD_HUE = 2;
const RIDER_HUE = 5;
const NONE: Loads = { heater: false, bulb: false, led: false };

/**
 * What the pedals take at every cadence: with what is switched on (the curve)
 * and with nothing (dashed, the generator's friction); across, the three
 * riders' powers, where each crosses the curve is the cadence they pedal at;
 * the dot is the cadence now.
 */
export function PowerChart({ loads, at }: { loads: Loads; at: PedalPoint }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (n: number) => CHART.left + (n / MOST_RPM) * (CHART.right - CHART.left);
  const y = (w: number) => CHART.base - (Math.min(w, MOST_W) / MOST_W) * (CHART.base - CHART.top);
  // The curve up to where it leaves the chart's top, ended there, so a heavy load
  // does not run along the top as if the power stopped growing.
  const curve = (ls: Loads) => {
    const out: string[] = [];
    for (let n = 0; n <= MOST_RPM; n++) {
      const w = point(ls, n).crank_w;
      if (w > MOST_W) {
        const before = point(ls, n - 1).crank_w;
        out.push(`${x(n - 1 + (MOST_W - before) / (w - before)).toFixed(1)},${y(MOST_W).toFixed(1)}`);
        break;
      }
      out.push(`${x(n).toFixed(1)},${y(w).toFixed(1)}`);
    }
    return out.join(" ");
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pedal.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 30, 60, 90, 120].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      {[0, 100, 200, 300, 400, 500].map((w) => (
        <text key={w} x={CHART.left - 4} y={y(w) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {w}
        </text>
      ))}
      {(Object.keys(RIDERS) as Rider[]).map((rider) => (
        <g key={rider}>
          <line
            x1={CHART.left}
            y1={y(RIDERS[rider][0])}
            x2={CHART.right}
            y2={y(RIDERS[rider][0])}
            stroke={hue(RIDER_HUE)}
            strokeDasharray="4 3"
          />
          <text
            x={CHART.right - 2}
            y={y(RIDERS[rider][0]) + (rider === "labourer" ? 10 : -3)}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
          >
            {t(`experiments.pedal.play.rider.${rider}`)}
          </text>
        </g>
      ))}
      <polyline points={curve(NONE)} fill="none" stroke="currentColor" strokeDasharray="2 3" />
      <polyline points={curve(loads)} fill="none" stroke={hue(LOAD_HUE)} strokeWidth={2} />
      <circle cx={x(at.cadence_rpm)} cy={y(at.crank_w)} r={4.5} fill={hue(LOAD_HUE)} />
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.pedal.chart.axis_rpm")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {`${t("experiments.pedal.chart.axis_power")} · ${formatNumber(at.crank_w, 0, locale)} W`}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the bars' left edge after their names, the time axis's ends in seconds. */
const BARS = { width: 560, height: 190, left: 170, right: 460, top: 16, row: 36, shortest: 10, longest: 3600 };

/**
 * How long the cup takes to boil: with the heater alone at each rider's power,
 * and with a kettle from the socket, on a logarithmic time axis.
 */
export function BoilChart({ shown }: { shown: PedalFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const span = Math.log10(BARS.longest / BARS.shortest);
  const x = (s: number) =>
    BARS.left +
    (Math.log10(Math.min(BARS.longest, Math.max(BARS.shortest, s)) / BARS.shortest) / span) * (BARS.right - BARS.left);
  const rows: [string, number | null][] = [
    ...(Object.keys(RIDERS) as Rider[]).map((r): [string, number | null] => [
      t(`experiments.pedal.play.rider.${r}`),
      shown.riders_boil_s[r],
    ]),
    [t("experiments.pedal.trick.kettle"), shown.kettle_s],
  ];
  const base = BARS.top + rows.length * BARS.row;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.pedal.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(([name, s], k) => {
        const top = BARS.top + k * BARS.row;
        return (
          <g key={name}>
            <text x={BARS.left - 6} y={top + 18} fontSize={11} textAnchor="end" className="fill-current">
              {name}
            </text>
            {s !== null && (
              <rect
                x={BARS.left}
                y={top + 6}
                width={Math.max(1, x(s) - BARS.left)}
                height={18}
                fill={hue(k === 3 ? HOT_HUE : LOAD_HUE)}
              />
            )}
            <text x={s === null ? BARS.left + 4 : x(s) + 4} y={top + 19} fontSize={11} className="fill-current">
              {s === null ? t("experiments.pedal.play.boil_never") : durationText(t, s)}
            </text>
          </g>
        );
      })}
      <line x1={BARS.left} y1={base} x2={BARS.right} y2={base} stroke="currentColor" />
      {[
        [10, "10 s"],
        [60, "1 min"],
        [600, "10 min"],
        [3600, "1 h"],
      ].map(([s, label]) => (
        <text key={label} x={x(s as number)} y={base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {label}
        </text>
      ))}
    </svg>
  );
}
