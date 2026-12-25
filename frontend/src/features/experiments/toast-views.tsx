/**
 * The drawings of the falling bread's page: `TumbleView`, `TableChart`, `DropsChart`. The page (`toast-page.tsx`) holds the
 * state and the play, `toast-sections.tsx` the text below it. Every number drawn is the port's (`simulate/toast.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  fall,
  HEIGHT_CM,
  OVERHANG_CM,
  place,
  tableM,
  trials,
  type Fall,
  type Moment,
  type Place,
  type Toast,
} from "./simulate/toast";
import { STAGE, VIEW_FRAME } from "./stage";

const BUTTER_HUE = 3;
const CURVE_HUE = 2;

/** The scene in its own units: at the left the edge enlarged, at the right the whole fall. */
const SCENE = { width: 560, height: 300, parting: 238 };
const NEAR = { x: 8, y: 30, width: 222, height: 232, edgeX: 92, edgeY: 112, slab: 120 };
const FAR = { edgeX: 300, left: 252, right: 550, floor: 268, tall: 212, smallest: 18, largest: 100 };
/** A shadow of the falling slice every so many seconds. */
const SHADOW_S = 0.05;

const degrees = (rad: number) => (rad * 180) / Math.PI;

/** Where the slice is at the time `t`: on the edge (`moment`, the last one reckoned), or falling. */
function placeAt(toast: Toast, fallen: Fall, moment: Moment, t: number): Place {
  const last = fallen.moments[fallen.moments.length - 1];
  return t < last.t ? place(toast, moment, 0) : place(toast, last, Math.min(t - last.t, fallen.fall_s));
}

/** The slice with its butter on the side that was up at the start, turned about its middle. */
function Slice({
  x,
  y,
  angle,
  long,
  thick,
  faint = false,
}: Record<"x" | "y" | "angle" | "long" | "thick", number> & { faint?: boolean }) {
  const hue = useChartHue();
  const spread = Math.max(2.5, long / 30);
  return (
    <g
      transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${degrees(angle).toFixed(2)})`}
      opacity={faint ? 0.3 : 1}
    >
      <rect
        x={-long / 2}
        y={-thick / 2}
        width={long}
        height={thick}
        fill="currentColor"
        fillOpacity={0.45}
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <rect x={-long / 2} y={-thick / 2 - spread} width={long} height={spread} fill={hue(BUTTER_HUE)} />
    </g>
  );
}

/** The edge enlarged, the slice always drawn equally long: it tips, slides, comes free and leaves the picture. */
function NearView({ toast, at }: { toast: Toast; at: Place }) {
  const scale = NEAR.slab / (toast.length_cm / 100);
  return (
    <>
      <clipPath id="toast-near">
        <rect x={NEAR.x} y={NEAR.y} width={NEAR.width} height={NEAR.height} />
      </clipPath>
      <g clipPath="url(#toast-near)">
        <rect
          x={NEAR.x}
          y={NEAR.edgeY}
          width={NEAR.edgeX - NEAR.x}
          height={16}
          fill="currentColor"
          fillOpacity={0.25}
          stroke="currentColor"
        />
        <Slice
          x={NEAR.edgeX + at.x * scale}
          y={NEAR.edgeY - at.y * scale}
          angle={at.angle}
          long={NEAR.slab}
          thick={Math.max(3, (toast.thick_cm / 100) * scale)}
        />
      </g>
    </>
  );
}

/** The whole fall to scale, with shadows; a slice that would be too small to see is drawn larger, its lowest corner kept. */
function FarView({ toast, fallen, at, t }: { toast: Toast; fallen: Fall; at: Place; t: number }) {
  const last = fallen.moments[fallen.moments.length - 1];
  const long = toast.length_cm / 100;
  const thick = toast.thick_cm / 100;
  const height = toast.height_cm / 100;
  const landing = place(toast, last, fallen.fall_s);
  const scale = Math.min(FAR.tall / height, (FAR.right - FAR.edgeX) / (landing.x + long), FAR.largest / long);
  const top = FAR.floor - height * scale;
  const larger = Math.max(1, FAR.smallest / (long * scale));
  const drawn = (where: Place) => {
    const low = (long * Math.abs(Math.sin(where.angle)) + thick * Math.abs(Math.cos(where.angle))) / 2;
    return {
      x: FAR.edgeX + where.x * scale,
      y: top - (where.y + (larger - 1) * low) * scale,
      angle: where.angle,
      long: long * scale * larger,
      thick: Math.max(2.5, thick * scale * larger),
    };
  };
  const shadows = Math.max(0, Math.floor((Math.min(t - last.t, fallen.fall_s) - 0.02) / SHADOW_S) + 1);
  return (
    <g>
      <rect
        x={FAR.left}
        y={top}
        width={FAR.edgeX - FAR.left}
        height={6}
        fill="currentColor"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <line x1={FAR.left + 12} y1={top + 6} x2={FAR.left + 12} y2={FAR.floor} stroke="currentColor" strokeWidth={3} />
      <line x1={FAR.left - 6} y1={FAR.floor} x2={FAR.right} y2={FAR.floor} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: shadows }, (_, k) => (
        <Slice key={k} {...drawn(place(toast, last, k * SHADOW_S))} faint />
      ))}
      <Slice {...drawn(at)} />
    </g>
  );
}

/** The word for how it has landed: the butter underneath, on top, or the slice nearly on its edge. */
export function landedKey(fallen: Fall): "edge" | "down" | "up" {
  if (fallen.on_edge) return "edge";
  return fallen.butter_down ? "down" : "up";
}

/**
 * The slice from the side at the time `t`: at the left close up at the table's edge, at the right on its way to the floor,
 * with a shadow every twentieth of a second.
 */
export function TumbleView({
  toast,
  fallen,
  moment,
  t: now,
}: {
  toast: Toast;
  fallen: Fall;
  moment: Moment;
  t: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = placeAt(toast, fallen, moment, now);
  const landed = now >= fallen.moments[fallen.moments.length - 1].t + fallen.fall_s;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.toast.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.toast.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <NearView toast={toast} at={at} />
      <line
        x1={SCENE.parting}
        y1={NEAR.y}
        x2={SCENE.parting}
        y2={NEAR.y + NEAR.height}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <FarView toast={toast} fallen={fallen} at={at} t={now} />
      {landed && (
        <text x={8} y={20} fontSize={14} fontWeight={600} className="fill-current">
          {s(`landed_${landedKey(fallen)}`)}
        </text>
      )}
      <text x={SCENE.width - 8} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {s("now", { s: formatNumber(now, 2, locale), turn: formatNumber(degrees(at.angle), 0, locale) })}
      </text>
      <text x={8} y={SCENE.height - 10} fontSize={13} className="fill-current">
        {s("near")}
      </text>
      <text x={FAR.left} y={SCENE.height - 10} fontSize={13} className="fill-current">
        {s("table", { cm: formatNumber(toast.height_cm, 0, locale) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units; the words for the bands stand right of it. */
const CHART = { width: 320, height: 196, left: 36, right: 230, top: 24, base: 158 };
/** A band narrower than this has no word beside it. */
const LEAST_BAND = 13;

const yOf = (turn: number, most: number) => CHART.base - (turn / most) * (CHART.base - CHART.top);

/** A chart of the whole turn, degrees, over something: the turns that end on the butter shaded and named. */
function TurnChart({
  name,
  most,
  span,
  ticks,
  axis,
  children,
}: {
  name: string;
  most: number;
  span: number;
  ticks: number[];
  axis: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (turn: number) => yOf(turn, most);
  const x = (value: number) => CHART.left + (value / span) * (CHART.right - CHART.left);
  // From a quarter turn on, every half turn the sides change: up to 90° on top, to 270° underneath, and so on.
  const bounds = [0, ...Array.from({ length: Math.ceil((most - 90) / 180) }, (_, k) => 90 + 180 * k), most];
  const bands = bounds.slice(1).map((high, k) => ({ low: bounds[k], high, down: k % 2 === 1 }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={name}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bands.map((band) => (
        <g key={band.low}>
          {band.down && (
            <rect
              x={CHART.left}
              y={y(band.high)}
              width={CHART.right - CHART.left}
              height={y(band.low) - y(band.high)}
              fill={hue(BUTTER_HUE)}
              fillOpacity={0.25}
            />
          )}
          {band.low > 0 && (
            <text x={CHART.left - 4} y={y(band.low) + 3} fontSize={9} textAnchor="end" className="fill-current">
              {`${band.low}°`}
            </text>
          )}
          {y(band.low) - y(band.high) >= LEAST_BAND && (
            <text x={CHART.right + 6} y={(y(band.low) + y(band.high)) / 2 + 3} fontSize={9} className="fill-current">
              {t(`experiments.toast.chart.${band.down ? "down" : "up"}`)}
            </text>
          )}
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map((value) => (
        <text key={value} x={x(value)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {value}
        </text>
      ))}
      {children}
      <text x={4} y={13} fontSize={9} className="fill-current">
        {t("experiments.toast.chart.turn")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={9} textAnchor="end" className="fill-current">
        {axis}
      </text>
    </svg>
  );
}

/** The whole turn over the table's height for the slice as it comes off the edge, and this table's as a dot. */
export function TableChart({ toast, fallen }: { toast: Toast; fallen: Fall }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const last = fallen.moments[fallen.moments.length - 1];
  const span = HEIGHT_CM[1] / 100;
  const x = (table: number) => CHART.left + (table / span) * (CHART.right - CHART.left);
  // By the turn, not by the table: the table for a turn is a closed form.
  const curve: [number, number][] = [];
  for (let angle = last.tilt + 0.01; ; angle += 0.05) {
    const table = tableM(toast, last, angle);
    if (table > span) break;
    curve.push([table, degrees(angle)]);
  }
  const most = Math.max(360, 90 * Math.ceil((curve[curve.length - 1][1] + 5) / 90));
  return (
    <TurnChart
      name={t("experiments.toast.view_chart")}
      most={most}
      span={span}
      ticks={[0, 1, 2, 3]}
      axis={t("experiments.toast.chart.table")}
    >
      <polyline
        points={curve.map(([table, turn]) => `${x(table).toFixed(1)},${yOf(turn, most).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(toast.height_cm / 100)} cy={yOf(degrees(fallen.turn), most)} r={4.5} fill={hue(CURVE_HUE)} />
    </TurnChart>
  );
}

/** The most the trick's chart shows, degrees. */
const DROPS_MOST = 360;

/**
 * The whole turn from a 76 cm table over how far the slice hangs over, and on it Bacon, Heald and James's 17 drops: full
 * where the butter was underneath, hollow where it was on top.
 */
export function DropsChart({ board }: { board: Toast }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const drops = useMemo(() => trials(), []);
  const curve = useMemo(
    () =>
      Array.from({ length: 50 }, (_, k) => OVERHANG_CM[0] * (k + 1)).map((out) => {
        const { turn } = fall({ ...board, overhang_cm: Math.min(OVERHANG_CM[1], out) });
        return [out, degrees(turn)] as const;
      }),
    [board],
  );
  const span = OVERHANG_CM[1];
  const x = (out: number) => CHART.left + (out / span) * (CHART.right - CHART.left);
  return (
    <TurnChart
      name={t("experiments.toast.view_trick")}
      most={DROPS_MOST}
      span={span}
      ticks={[0, 1, 2, 3, 4, 5]}
      axis={t("experiments.toast.chart.overhang")}
    >
      <polyline
        points={curve.map(([out, turn]) => `${x(out).toFixed(1)},${yOf(turn, DROPS_MOST).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={1.5}
      />
      {drops.map(([out, down, turn]) => (
        <circle
          key={out}
          cx={x(out)}
          cy={yOf(degrees(turn), DROPS_MOST)}
          r={3.4}
          fill={down ? hue(CURVE_HUE) : "var(--bg-surface-2)"}
          stroke={hue(CURVE_HUE)}
          strokeWidth={1.4}
        />
      ))}
    </TurnChart>
  );
}
