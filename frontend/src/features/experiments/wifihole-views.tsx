/**
 * The drawings of the page of the dead spot in the room: `PatchView`, `PatchLegend`, `LevelChart`, `RoomView`, `ArrowsView`.
 *
 * Apart from `wifihole-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `wifihole-sections.tsx` the text below it. Every number drawn is the port's (`simulate/wifihole.ts`).
 */

import { useMemo, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { lerpHex } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CELL_CM,
  HOLDS_DBM,
  PATCH_CM,
  PATCH_M,
  ROOM_M,
  ROUTER_M,
  STEP_CM,
  waves,
  type Setup,
  type Wave,
} from "./simulate/wifihole";
import { STAGE, VIEW_FRAME } from "./stage";

const LEVEL_HUE = 2;
const LIMIT_HUE = 1;
const SUM_HUE = 4;

/** The map's colours, the same in both themes: from weak to strong, and where the connection breaks off. */
const INK = { weak: "#1e40af", strong: "#fde68a", dead: "#0b1120", mark: "#ffffff", halo: "#0b1120" };
/** So many colours, over so many decibels under the strongest cell. */
const SHADES = 12;
const SPAN_DB = 24;
/** The map: so many units a centimetre. */
const MAP = { width: 360, height: 240, cm: 6 };

const shade = (k: number) => lerpHex(INK.weak, INK.strong, k / (SHADES - 1));

/** The cells of one colour as one path, neighbours in a row joined: some thousand runs, not ten thousand squares. */
function mapPaths(levels: number[][]): { fill: string; d: string }[] {
  const strongest = Math.max(...levels.map((row) => Math.max(...row)));
  const kindOf = (level: number) => {
    if (level < HOLDS_DBM) return SHADES;
    const place = 1 - (strongest - level) / SPAN_DB;
    return Math.min(SHADES - 1, Math.max(0, Math.floor(place * SHADES)));
  };
  const side = CELL_CM * MAP.cm;
  const paths = Array.from({ length: SHADES + 1 }, () => "");
  levels.forEach((row, k) => {
    const y = MAP.height - (k + 1) * side;
    let from = 0;
    for (let at = 1; at <= row.length; at += 1) {
      if (at < row.length && kindOf(row[at]) === kindOf(row[from])) continue;
      paths[kindOf(row[from])] += `M${from * side},${y}h${(at - from) * side}v${side}h${(from - at) * side}z`;
      from = at;
    }
  });
  return paths.flatMap((d, k) => (d === "" ? [] : [{ fill: k === SHADES ? INK.dead : shade(k), d }]));
}

/** An antenna on the map: a ring with a dot, light on dark, so that it shows on every colour. */
function Antenna({ x, y, first }: { x: number; y: number; first: boolean }) {
  const r = first ? 8 : 6;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={INK.halo} strokeWidth={5} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={INK.mark} strokeWidth={2.5} />
      <circle cx={x} cy={y} r={2.5} fill={INK.mark} stroke={INK.halo} strokeWidth={1} />
    </g>
  );
}

/**
 * The patch from above: how strong the signal is at every place, black where the connection breaks off; the phone's antenna
 * (or both), the line it is pushed along, and a ruler of half a wavelength. A finger or a mouse puts the phone down.
 */
export function PatchView({
  setup,
  levels,
  halfCm,
  onPlace,
}: {
  setup: Setup;
  levels: number[][];
  /** Half a wavelength, the ruler's length. */
  halfCm: number;
  onPlace?: (xCm: number, yCm: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const paths = useMemo(() => mapPaths(levels), [levels]);
  const [x, y] = [setup.x_cm * MAP.cm, MAP.height - setup.y_cm * MAP.cm];
  const put = (e: PointerEvent<SVGSVGElement>) => {
    const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!at || !onPlace) return;
    const clamp = (v: number, high: number) => Math.min(high, Math.max(0, v));
    onPlace(clamp(at[0] / MAP.cm, PATCH_CM[0]), clamp((MAP.height - at[1]) / MAP.cm, PATCH_CM[1]));
  };
  const ruler = halfCm * MAP.cm;
  // The ruler keeps clear of the phone: at the foot of the map, or at its head while the phone is low on the left.
  const foot = setup.x_cm < 24 && setup.y_cm < 11 ? 24 : MAP.height - 8;
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.wifihole.view_patch")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPlace ? "cursor-crosshair touch-pan-y select-none" : ""}`}
      onPointerDown={
        onPlace &&
        ((e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          put(e);
        })
      }
      onPointerMove={onPlace && ((e) => e.buttons > 0 && put(e))}
    >
      <g shapeRendering="crispEdges">
        {paths.map(({ fill, d }) => (
          <path key={fill} d={d} fill={fill} />
        ))}
      </g>
      <line x1={0} y1={y} x2={MAP.width} y2={y} stroke={INK.mark} strokeOpacity={0.7} strokeDasharray="3 5" />
      {setup.antennas === 2 && <Antenna x={x + setup.apart_cm * MAP.cm} y={y} first={false} />}
      <Antenna x={x} y={y} first />
      <g>
        <rect x={6} y={foot - 17} width={ruler + 64} height={22} rx={3} fill={INK.halo} fillOpacity={0.85} />
        <path
          d={`M12,${foot - 11}v10M12,${foot - 6}h${ruler}M${12 + ruler},${foot - 11}v10`}
          stroke={INK.mark}
          strokeWidth={2}
          fill="none"
        />
        <text x={18 + ruler} y={foot - 2} fontSize={12} fill={INK.mark}>
          {`${formatNumber(halfCm, 1, locale)}\u00a0cm`}
        </text>
      </g>
    </svg>
  );
}

/** What the map's colours mean, in words under it. */
export function PatchLegend() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.wifihole.legend.${key}`, o);
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-caption text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm border border-subtle" style={{ background: INK.dead }} aria-hidden />
        {w("dead", { limit: formatNumber(HOLDS_DBM, 0, locale) })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        {w("weak")}
        <span
          className="h-3 w-16 rounded-sm"
          style={{ background: `linear-gradient(to right, ${INK.weak}, ${INK.strong})` }}
          aria-hidden
        />
        {w("strong")}
      </span>
    </p>
  );
}

/** The level along the line, in its own units; so many decibels from the axis's top to its foot. */
const CHART = { width: 360, height: 200, left: 44, right: 348, top: 30, base: 166, span: 40 };

/**
 * The level along the line the phone is pushed on: the curve with its dips, the least level at which the connection holds
 * (dashed), and the phone. A dip deeper than the axis is drawn at its foot.
 */
export function LevelChart({ line, xCm, level }: { line: number[]; xCm: number; level: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 0, locale);
  const top = 5 * Math.ceil(Math.max(...line) / 5) + 5;
  const x = (cm: number) => CHART.left + (cm / PATCH_CM[0]) * (CHART.right - CHART.left);
  const y = (dbm: number) => {
    const down = Math.min(CHART.span, Math.max(0, top - dbm));
    return CHART.top + (down / CHART.span) * (CHART.base - CHART.top);
  };
  // Every other step is a fifth of a centimetre, a single unit of the drawing.
  const points = line
    .map((dbm, k) => [k, dbm] as const)
    .filter(([k]) => k % 2 === 0)
    .map(([k, dbm]) => `${x(k * STEP_CM).toFixed(1)},${y(dbm).toFixed(1)}`)
    .join(" ");
  const limit = HOLDS_DBM < top && HOLDS_DBM > top - CHART.span ? y(HOLDS_DBM) : null;
  const ticks = [top, top - CHART.span].filter((dbm) => limit === null || Math.abs(y(dbm) - limit) > 14);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wifihole.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <text x={6} y={16} fontSize={12} className="fill-current">
        {t("experiments.wifihole.chart.level")}
      </text>
      {ticks.map((dbm) => (
        <text key={dbm} x={CHART.left - 5} y={y(dbm) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {n(dbm)}
        </text>
      ))}
      {limit !== null && (
        <>
          <line x1={CHART.left} y1={limit} x2={CHART.right} y2={limit} stroke={hue(LIMIT_HUE)} strokeDasharray="5 4" />
          <text x={CHART.left - 5} y={limit + 4} fontSize={12} textAnchor="end" fill={hue(LIMIT_HUE)}>
            {n(HOLDS_DBM)}
          </text>
        </>
      )}
      <polyline points={points} fill="none" stroke={hue(LEVEL_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={x(xCm)} cy={y(level)} r={5} fill={hue(SUM_HUE)} />
      {[0, 20, 40].map((cm) => (
        <text key={cm} x={x(cm)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {n(cm)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 18} fontSize={12} textAnchor="end" className="fill-current">
        {`${n(PATCH_CM[0])}\u00a0cm`}
      </text>
    </svg>
  );
}

/** The room from above: so many units a metre, and where its lower left corner is drawn. */
const ROOM = { width: 360, height: 262, metre: 56, left: 44, foot: 236 };

const roomX = (m: number) => ROOM.left + m * ROOM.metre;
const roomY = (m: number) => ROOM.foot - m * ROOM.metre;

/** Where a wave reflected once meets its wall: on the straight line from the router's mirror image to the phone. */
function turningPoint(wave: Wave, [px, py]: readonly [number, number]): [number, number] {
  const [wide, deep] = ROOM_M;
  if (wave.x_m < 0 || wave.x_m > wide) {
    const wall = wave.x_m < 0 ? 0 : wide;
    return [wall, wave.y_m + ((py - wave.y_m) * (wall - wave.x_m)) / (px - wave.x_m)];
  }
  const wall = wave.y_m < 0 ? 0 : deep;
  return [wave.x_m + ((px - wave.x_m) * (wall - wave.y_m)) / (py - wave.y_m), wall];
}

/** The whole room: the router, the patch as a small box, the direct wave and those that come off one wall. */
export function RoomView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const phone = [PATCH_M[0] + setup.x_cm / 100, PATCH_M[1] + setup.y_cm / 100] as const;
  const metres = (m: number) => `${formatNumber(m, 0, locale)}\u00a0m`;
  const once = waves(setup, setup.x_cm, setup.y_cm).filter((wave) => wave.bounces === 1);
  const point = ([x, y]: readonly [number, number]) => `${roomX(x).toFixed(1)},${roomY(y).toFixed(1)}`;
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t("experiments.wifihole.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={roomX(0)}
        y={roomY(ROOM_M[1])}
        width={ROOM_M[0] * ROOM.metre}
        height={ROOM_M[1] * ROOM.metre}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
      />
      {once.map((wave) => (
        <polyline
          key={`${wave.x_m} ${wave.y_m}`}
          points={`${point(ROUTER_M)} ${point(turningPoint(wave, phone))} ${point(phone)}`}
          fill="none"
          stroke={hue(LEVEL_HUE)}
          strokeWidth={1.8}
          strokeDasharray="6 4"
        />
      ))}
      <polyline points={`${point(ROUTER_M)} ${point(phone)}`} stroke={hue(SUM_HUE)} strokeWidth={2.5} />
      <rect
        x={roomX(PATCH_M[0])}
        y={roomY(PATCH_M[1] + PATCH_CM[1] / 100)}
        width={(PATCH_CM[0] / 100) * ROOM.metre}
        height={(PATCH_CM[1] / 100) * ROOM.metre}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle cx={roomX(phone[0])} cy={roomY(phone[1])} r={3.5} fill={hue(SUM_HUE)} />
      <circle cx={roomX(ROUTER_M[0])} cy={roomY(ROUTER_M[1])} r={6} className="fill-current" />
      <text x={roomX(0) + 8} y={roomY(ROUTER_M[1]) + 40} fontSize={12} className="fill-current">
        {t("experiments.wifihole.room.router")}
      </text>
      <text x={roomX(ROOM_M[0] / 2)} y={ROOM.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {metres(ROOM_M[0])}
      </text>
      <text x={roomX(0) - 8} y={roomY(ROOM_M[1] / 2) + 4} fontSize={12} textAnchor="end" className="fill-current">
        {metres(ROOM_M[1])}
      </text>
    </svg>
  );
}

/** The arrows' drawing: the direct wave's length, and where the first arrow begins. */
const ARROWS = { width: 360, height: 176, unit: 155, x: 36, y: 40 };

/**
 * The waves at one place as arrows, put head to tail from the longest to the shortest, the direct one flat to the right; the
 * thick arrow from the first tail to the last head is what the phone receives of them.
 */
export function ArrowsView({ setup, label }: { setup: Setup; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { points, sum } = useMemo(() => {
    const [direct, ...rest] = waves(setup, setup.x_cm, setup.y_cm);
    const ordered = [direct, ...rest.sort((a, b) => Math.abs(b.share) - Math.abs(a.share))];
    const heads: [number, number][] = [[0, 0]];
    for (const wave of ordered) {
      const [x, y] = heads[heads.length - 1];
      const angle = 2 * Math.PI * (wave.turns - direct.turns);
      heads.push([x + wave.share * Math.cos(angle), y + wave.share * Math.sin(angle)]);
    }
    return { points: heads, sum: Math.hypot(...heads[heads.length - 1]) };
  }, [setup]);
  const at = ([x, y]: [number, number]) =>
    [Number((ARROWS.x + x * ARROWS.unit).toFixed(1)), Number((ARROWS.y - y * ARROWS.unit).toFixed(1))] as const;
  const [x0, y0] = at(points[0]);
  const [x1, y1] = at(points[points.length - 1]);
  // Two of these drawings stand side by side: each names its own arrowheads.
  const [thin, thick] = [`wifihole-wave-${Math.round(setup.x_cm)}`, `wifihole-sum-${Math.round(setup.x_cm)}`];
  return (
    <svg
      viewBox={`0 0 ${ARROWS.width} ${ARROWS.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id={thin} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
        <marker id={thick} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={3} markerHeight={3} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(SUM_HUE)} />
        </marker>
      </defs>
      {points.slice(1).map((head, k) => {
        const [fromX, fromY] = at(points[k]);
        const [toX, toY] = at(head);
        return (
          <line
            key={k}
            x1={fromX}
            y1={fromY}
            x2={toX}
            y2={toY}
            stroke="currentColor"
            strokeWidth={1.6}
            markerEnd={`url(#${thin})`}
          />
        );
      })}
      <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={hue(SUM_HUE)} strokeWidth={4} markerEnd={`url(#${thick})`} />
      <text x={12} y={ARROWS.height - 12} fontSize={13} className="fill-current">
        {t("experiments.wifihole.arrows.sum", { percent: formatNumber(100 * sum, 0, locale) })}
      </text>
    </svg>
  );
}
