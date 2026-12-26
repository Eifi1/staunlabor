/**
 * The drawings of the tidal power station's page: `BarrageView`, the dam cut through between sea and basin, `CourseChart`, one tide's
 * levels and power, and `WaitChart`, a tide's electricity over the wait.
 *
 * The page (`tidalpower-page.tsx`) holds the state and the play, `tidalpower-sections.tsx` the text below it. Every number drawn is
 * the port's (`simulate/tidalpower.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  compare,
  course,
  seaM,
  STEP_S,
  TIDE_H,
  WAIT_H,
  type Moment,
  type Phase,
  type Plant,
  type Waited,
} from "./simulate/tidalpower";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** So many hours after high water, h. */
export const hoursAt = (step: number) => (step * STEP_S) / 3600;

/** The wait that gives the most. */
export const bestWait = (waits: readonly Waited[]) =>
  waits.reduce((best, one) => (one.tide_mwh > best.tide_mwh ? one : best));

/** The scene: px a metre of height, the middle of the tide, the bed, the dam's two faces, its two passages' middles. */
const SCALE = 9;
const MIDDLE_Y = 125;
const BED_Y = 236;
const DAM = { left: 165, right: 235, top: 46, middle: 200 } as const;
const GATE_Y = 200;
const TURBINE_Y = 220;
/** The least height of water that is drawn with its measure, m. */
const MEASURED_M = 0.8;

const levelY = (m: number) => MIDDLE_Y - SCALE * m;

/** The dam with its two passages: the gate above, open while the basin fills, the turbine below. */
function Dam({ phase, turn, colour }: { phase: Phase; turn: number; colour: string }) {
  const { left, right, top, middle } = DAM;
  const gate = phase === "fill";
  const turbine = phase !== "hold";
  /** Running water is drawn stronger than standing water. */
  const passage = (y: number, high: number, open: boolean) => (
    <>
      <rect x={left} y={y - high / 2} width={right - left} height={high} fill="var(--bg-surface)" />
      <rect x={left} y={y - high / 2} width={right - left} height={high} fill={colour} opacity={open ? 0.9 : 0.4} />
    </>
  );
  return (
    <g>
      <rect
        x={left}
        y={top}
        width={right - left}
        height={BED_Y - top}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {passage(GATE_Y, 12, gate)}
      {passage(TURBINE_Y, 20, turbine)}
      <path
        data-testid={gate ? "gate-open" : "gate-shut"}
        d={gate ? `M${middle},${GATE_Y - 26} v14` : `M${middle},${GATE_Y - 8} v16`}
        stroke="currentColor"
        strokeWidth={5}
      />
      <g transform={`rotate(${turn} ${middle} ${TURBINE_Y})`} stroke="currentColor" strokeWidth={3}>
        <path d={`M${middle - 9},${TURBINE_Y} h18 M${middle},${TURBINE_Y - 9} v18`} />
      </g>
      {turbine && (
        <path
          d={
            gate
              ? `M${right + 8},${TURBINE_Y} h22 l-7,-5 m7,5 l-7,5`
              : `M${left - 8},${TURBINE_Y} h-22 l7,-5 m-7,5 l7,5`
          }
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
        />
      )}
    </g>
  );
}

/** The height between the two levels, measured on the lower side of the dam. */
function Head({ plant, now }: { plant: Plant; now: Moment }) {
  const locale = useLocale();
  const sea = seaM(plant, now.step);
  const head = now.basin_m - sea;
  if (Math.abs(head) < MEASURED_M) return null;
  // The sea is the lower side on the left, the basin on the right.
  const side = head > 0 ? -1 : 1;
  const wall = head > 0 ? DAM.left : DAM.right;
  const [high, low] = [levelY(Math.max(sea, now.basin_m)), levelY(Math.min(sea, now.basin_m))];
  const x = wall + side * 26;
  return (
    <g stroke="currentColor" fill="none">
      <path d={`M${wall},${high} h${side * 40}`} strokeDasharray="4 4" />
      <path d={`M${x},${high} V${low}`} strokeWidth={2} />
      <text
        x={x + side * 8}
        y={(high + low) / 2 + 5}
        fontSize={14}
        fontWeight={600}
        textAnchor={side === 1 ? "start" : "end"}
        className="fill-current"
        stroke="none"
      >
        {`${formatNumber(Math.abs(head), 1, locale)}${NBSP}m`}
      </text>
    </g>
  );
}

/** Sea, dam and basin at one moment of the tide; the water reaches past the view, which a low window makes narrower than its frame. */
export function BarrageView({ plant, now }: { plant: Plant; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(0);
  const p = (key: string, values?: Record<string, string>) => t(`experiments.tidalpower.${key}`, values);
  const sea = levelY(seaM(plant, now.step));
  const basin = levelY(now.basin_m);
  return (
    <svg viewBox="0 0 400 268" role="img" aria-label={p("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <text x={12} y={26} fontSize={14} className="fill-current">
        {p("view.since", { hours: formatNumber(hoursAt(now.step), 1, locale) })}
      </text>
      <text x={388} y={26} fontSize={16} fontWeight={600} textAnchor="end" className="fill-current">
        {`${formatNumber(now.power_mw, 0, locale)}${NBSP}MW`}
      </text>
      <g fill={colour} opacity={0.4}>
        <rect data-testid="sea" x={-400} y={sea} width={400 + DAM.left} height={BED_Y - sea} />
        <rect data-testid="basin" x={DAM.right} y={basin} width={800 - DAM.right} height={BED_Y - basin} />
      </g>
      <Dam phase={now.phase} turn={now.phase === "hold" ? 0 : (5 * now.step) % 360} colour={colour} />
      <path d={`M-400,${BED_Y} H800`} stroke="currentColor" strokeWidth={2} />
      <Head plant={plant} now={now} />
      <text x={DAM.left / 2} y={256} fontSize={14} textAnchor="middle" className="fill-current">
        {p("view.sea")}
      </text>
      <text x={(DAM.right + 400) / 2} y={256} fontSize={14} textAnchor="middle" className="fill-current">
        {p("view.basin")}
      </text>
    </svg>
  );
}

/** The course's chart: hours along; the levels over the middle of the tide, m, above, the power, MW, below. */
const COURSE = { left: 44, right: 386, top: 66, middle: 113, base: 160, power: 186, foot: 236, most_m: 7 } as const;
/** Every so many steps of the tide a point. */
const EVERY = 6;
const alongX = (step: number) => COURSE.left + (hoursAt(step) / TIDE_H) * (COURSE.right - COURSE.left);
const upY = (m: number) => COURSE.middle - (m / COURSE.most_m) * (COURSE.middle - COURSE.top);

function polyline(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

/** One tide as set: the sea, the basin, the power; the line marks where the play is. */
export function CourseChart({ plant, step }: { plant: Plant; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.tidalpower.${key}`);
  const full = 10 * plant.turbines;
  const lines = useMemo(() => {
    const moments = course(plant)
      .map((moment, k) => ({ moment, k }))
      .filter(({ k }) => k % EVERY === 0);
    const up = (mw: number) => COURSE.foot - (mw / (10 * plant.turbines)) * (COURSE.foot - COURSE.power);
    return {
      sea: polyline(moments.map(({ k }) => [alongX(k), upY(seaM(plant, k))])),
      basin: polyline(moments.map(({ moment, k }) => [alongX(k), upY(moment.basin_m)])),
      power: polyline(moments.map(({ moment, k }) => [alongX(k), up(moment.power_mw)])),
    };
  }, [plant]);
  const legend = ["sea", "basin", "power"] as const;
  const dash = { sea: undefined, basin: "7 4", power: undefined } as const;
  return (
    <svg
      viewBox="0 0 400 284"
      role="img"
      aria-label={p("view_course")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map((key, k) => (
        <g key={key}>
          <path d={`M10,${14 + 18 * k} h24`} stroke={hue(k)} strokeWidth={3} strokeDasharray={dash[key]} />
          <text x={42} y={18 + 18 * k} fontSize={13} className="fill-current">
            {p(`chart.${key}`)}
          </text>
        </g>
      ))}
      {[-6, 0, 6].map((m) => (
        <g key={m}>
          <path d={`M${COURSE.left},${upY(m)} H${COURSE.right}`} stroke="currentColor" opacity={0.3} />
          <text x={COURSE.left - 6} y={upY(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      {[0, full].map((mw) => (
        <g key={mw}>
          <path
            d={`M${COURSE.left},${mw === 0 ? COURSE.foot : COURSE.power} H${COURSE.right}`}
            stroke="currentColor"
            opacity={0.3}
          />
          <text
            x={COURSE.left - 6}
            y={(mw === 0 ? COURSE.foot : COURSE.power) + 4}
            fontSize={12}
            textAnchor="end"
            className="fill-current"
          >
            {formatNumber(mw, 0, locale)}
          </text>
        </g>
      ))}
      <path
        data-testid="now"
        d={`M${alongX(step)},${COURSE.top} V${COURSE.foot}`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {legend.map((key, k) => (
        <polyline
          key={key}
          points={lines[key]}
          fill="none"
          stroke={hue(k)}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeDasharray={dash[key]}
        />
      ))}
      {[0, 3, 6, 9, 12].map((hours) => (
        <text
          key={hours}
          x={alongX((3600 * hours) / STEP_S)}
          y={COURSE.foot + 17}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(hours, 0, locale)}
        </text>
      ))}
      <text x={COURSE.right} y={COURSE.foot + 36} fontSize={13} textAnchor="end" className="fill-current">
        {p("chart.hours")}
      </text>
    </svg>
  );
}

/** The wait's chart: hours along, a tide's electricity, MWh, upwards. */
const WAITS = { left: 48, right: 346, top: 78, base: 228, most_mwh: 1000 } as const;

/** A tide's electricity over the wait, for the page's tide and one half as high, the best wait of each marked. */
export function WaitChart({ large, small }: { large: Plant; small: Plant }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.tidalpower.${key}`, values);
  const curves = useMemo(() => [large, small].map((plant) => ({ plant, waits: compare(plant) })), [large, small]);
  const x = (hours: number) => WAITS.left + (hours / WAIT_H[1]) * (WAITS.right - WAITS.left);
  const y = (mwh: number) => WAITS.base - (mwh / WAITS.most_mwh) * (WAITS.base - WAITS.top);
  return (
    <svg
      viewBox="0 0 360 272"
      role="img"
      aria-label={p("view_waits")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ plant }, k) => (
        <g key={plant.range_m}>
          <path d={`M10,${14 + 18 * k} h20`} stroke={hue(k)} strokeWidth={3} />
          <text x={36} y={18 + 18 * k} fontSize={13} className="fill-current">
            {p("chart.tide", { range: formatNumber(plant.range_m, 0, locale) })}
          </text>
        </g>
      ))}
      <text x={8} y={60} fontSize={13} className="fill-current">
        {p("chart.given")}
      </text>
      {[0, 300, 600, 900].map((mwh) => (
        <g key={mwh}>
          <path d={`M${WAITS.left},${y(mwh)} H${WAITS.right}`} stroke="currentColor" opacity={0.3} />
          <text x={WAITS.left - 6} y={y(mwh) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(mwh, 0, locale)}
          </text>
        </g>
      ))}
      {curves.map(({ plant, waits }, k) => {
        const best = bestWait(waits);
        return (
          <g key={plant.range_m}>
            <polyline
              points={polyline(waits.map((one) => [x(one.wait_h), y(one.tide_mwh)]))}
              fill="none"
              stroke={hue(k)}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <circle cx={x(best.wait_h)} cy={y(best.tide_mwh)} r={5} fill={hue(k)} />
            <text
              x={x(best.wait_h)}
              y={y(best.tide_mwh) - 10}
              fontSize={13}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {`${formatNumber(best.wait_h, 1, locale)}${NBSP}h`}
            </text>
          </g>
        );
      })}
      {[0, 1, 2, 3, 4, 5, 6].map((hours) => (
        <text key={hours} x={x(hours)} y={WAITS.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(hours, 0, locale)}
        </text>
      ))}
      <text x={WAITS.right} y={WAITS.base + 36} fontSize={13} textAnchor="end" className="fill-current">
        {p("chart.along")}
      </text>
    </svg>
  );
}
