/**
 * The drawings of the thermal exhibit's page: `EyeView`, `HeatView`.
 *
 * Apart from `thermal-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `thermal-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { lerpHex } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThermalSceneRequest } from "@/shared/types/experiments";
import { CUP_NAMES, type CupName } from "./simulate/thermal";
import { STAGE, VIEW_FRAME } from "./stage";

export type Scene = ThermalSceneRequest;
/** What a tap reads: one of the cups, or the hand. */
export type Target = CupName | "hand";

/**
 * The false colours: matplotlib's "inferno", eleven stops of it, straight
 * between them. Its lightness climbs evenly from dark to bright, so the order
 * of the temperatures reads in grey too, and so for a reader who tells red
 * from green poorly; its hues run black, purple, red, orange, yellow, close to
 * the "iron" scale many heat cameras show. The picture brings its own ground
 * (the room's colour), so it reads the same on a light page and a dark one.
 */
const INFERNO = [
  "#000004",
  "#160b39",
  "#420a68",
  "#6a176e",
  "#932667",
  "#bc3754",
  "#dd513a",
  "#f37819",
  "#fca50a",
  "#f6d746",
  "#fcffa4",
] as const;
/** The scale starts a little above its black, so the coldest thing in the
 *  picture still has a colour of its own. */
const SCALE_FROM = 0.06;

function inferno(u: number): string {
  const at = Math.min(1, Math.max(0, u)) * (INFERNO.length - 1);
  const k = Math.min(INFERNO.length - 2, Math.floor(at));
  return lerpHex(INFERNO[k], INFERNO[k + 1], at - k);
}

/** The picture's range, °C, as a camera picks it: from the coldest to the
 *  warmest thing in it, out to whole steps of 5 °C, and 10 °C at the least. */
export interface Range {
  lo: number;
  hi: number;
}

function heat(c: number, range: Range): string {
  return inferno(SCALE_FROM + ((1 - SCALE_FROM) * (c - range.lo)) / (range.hi - range.lo));
}

/** Everything on the table as the camera shows it, °C. */
export interface Seen {
  cups: Record<CupName, { apparent: number; mirror: number; emissivity: number }>;
  surface: number;
  hand: number;
  room: number;
}

/** The scale's ticks: every 5, 10 or 20 °C, as the range is wide. */
function ticksOf(range: Range): number[] {
  const span = range.hi - range.lo;
  const step = span <= 30 ? 5 : span <= 60 ? 10 : 20;
  const out: number[] = [];
  for (let v = Math.ceil(range.lo / step) * step; v <= range.hi + 1e-9; v += step) out.push(v);
  return out;
}

/** The table, in the pictures' units: four cups standing on it, the hand
 *  held up beside the one being read. */
const VIEW = { w: 500, h: 260, table: 200 } as const;
const CUP_X: Record<CupName, number> = { black: 70, metal: 180, white: 290, glass: 400 };
const MUG = { w: 64, h: 84 } as const;
const GLASS_SHAPE = { top: 62, bottom: 50, h: 92 } as const;
/** The hand stands this far right of the cup it is held beside. */
const HAND_OFFSET = 56;
/** Where in a cup the hand's picture is mirrored: right of its middle, at the hand's height. */
const MIRROR = { dx: 15, y: 152, rx: 6, ry: 14 } as const;
/** Where the hand's fingertips end, at the top. */
const HAND_TOP = 124;

/** The eye's colours, the same in both themes: what the things look like. */
const BLACK_MUG = "#2a2a2c";
const WHITE_MUG = "#f3f2ee";
const WATER_TOP = "#5d8fb3";
const GLASS_FILL = "#cfe8f3";
const GLASS_WATER = "#8cc3e3";
const SKIN = "#e8b796";
const SKIN_LINE = "#9c6a52";
/** The heat picture's ink: white lines and labels, each with a dark edge. */
const EDGE = "#ffffff";
const HALO = "#000000";

function cupTop(name: CupName): number {
  return VIEW.table - (name === "glass" ? GLASS_SHAPE.h : MUG.h);
}

/** A cup's outline: a mug's straight sides, the glass's tapering ones. */
function cupPath(name: CupName): string {
  const x = CUP_X[name];
  const top = cupTop(name);
  if (name === "glass") {
    const [t2, b2] = [GLASS_SHAPE.top / 2, GLASS_SHAPE.bottom / 2];
    return `M ${x - t2} ${top} L ${x - b2} ${VIEW.table} L ${x + b2} ${VIEW.table} L ${x + t2} ${top} Z`;
  }
  const h = MUG.w / 2;
  return `M ${x - h} ${top} L ${x - h} ${VIEW.table - 6} Q ${x - h} ${VIEW.table} ${x - h + 6} ${VIEW.table} L ${x + h - 6} ${VIEW.table} Q ${x + h} ${VIEW.table} ${x + h} ${VIEW.table - 6} L ${x + h} ${top} Z`;
}

/** A mug's handle, on its left: the hand stands on its right. */
function handlePath(name: CupName): string {
  const x = CUP_X[name] - MUG.w / 2;
  const top = cupTop(name) + 16;
  return `M ${x} ${top} C ${x - 24} ${top} ${x - 24} ${top + 44} ${x} ${top + 44} L ${x} ${top + 34} C ${x - 12} ${top + 34} ${x - 12} ${top + 10} ${x} ${top + 10} Z`;
}

/** The hand, held up with its palm to the cups, and its forearm from below the picture. */
function HandShape({
  x,
  fill,
  stroke,
  strokeOpacity = 1,
}: {
  x: number;
  fill: string;
  stroke: string;
  strokeOpacity?: number;
}) {
  const line = { stroke, strokeOpacity, strokeWidth: 1.2 };
  return (
    <g>
      <rect x={x - 10} y={176} width={20} height={VIEW.h - 176 + 4} fill={fill} {...line} />
      {[-11, -5, 1, 7].map((dx, i) => (
        <rect
          key={dx}
          x={x + dx}
          y={HAND_TOP + (i === 0 || i === 3 ? 6 : 0)}
          width={5.5}
          height={32}
          rx={2.75}
          fill={fill}
          {...line}
        />
      ))}
      <rect x={x - 14} y={146} width={28} height={36} rx={9} fill={fill} {...line} />
      <rect
        x={x - 25}
        y={152}
        width={7}
        height={22}
        rx={3.5}
        fill={fill}
        transform={`rotate(-30 ${x - 21} ${163})`}
        {...line}
      />
    </g>
  );
}

export function EyeView({
  scene,
  handAt,
  target,
  onTarget,
}: {
  scene: Scene;
  handAt: CupName;
  target: Target;
  onTarget?: (next: Target) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const metal = `${id}-metal`;
  const hx = CUP_X[handAt] + HAND_OFFSET;
  const pick = (name: Target) => (onTarget ? () => onTarget(name) : undefined);
  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      role="img"
      aria-label={t("experiments.thermal.play.eye_view", { water: formatNumber(scene.water_c, 0, locale) })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <linearGradient id={metal} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7d868e" />
          <stop offset="0.35" stopColor="#e6eaed" />
          <stop offset="0.6" stopColor="#a8b0b7" />
          <stop offset="1" stopColor="#6f7880" />
        </linearGradient>
      </defs>
      <rect x={0} y={VIEW.table} width={VIEW.w} height={VIEW.h - VIEW.table} fill="currentColor" opacity={0.15} />
      {CUP_NAMES.map((name) => {
        const x = CUP_X[name];
        const top = cupTop(name);
        const fill =
          name === "black"
            ? BLACK_MUG
            : name === "white"
              ? WHITE_MUG
              : name === "metal"
                ? `url(#${metal})`
                : GLASS_FILL;
        return (
          <g key={name} className={onTarget ? "cursor-pointer" : undefined} onClick={pick(name)}>
            {name !== "glass" && <path d={handlePath(name)} fill={fill} stroke="currentColor" strokeWidth={1.2} />}
            {name === "glass" && (
              <path
                d={`M ${x - 28.4} ${top + 16} L ${x - GLASS_SHAPE.bottom / 2} ${VIEW.table} L ${x + GLASS_SHAPE.bottom / 2} ${VIEW.table} L ${x + 28.4} ${top + 16} Z`}
                fill={GLASS_WATER}
                fillOpacity={0.7}
              />
            )}
            <path
              d={cupPath(name)}
              fill={fill}
              fillOpacity={name === "glass" ? 0.35 : 1}
              stroke="currentColor"
              strokeWidth={name === target ? 2.4 : 1.2}
            />
            <ellipse
              cx={x}
              cy={top + (name === "glass" ? 16 : 7)}
              rx={(name === "glass" ? 28.4 : MUG.w / 2) - 3}
              ry={4}
              fill={WATER_TOP}
              fillOpacity={name === "glass" ? 0.8 : 1}
            />
            <ellipse
              cx={x}
              cy={top}
              rx={(name === "glass" ? GLASS_SHAPE.top : MUG.w) / 2}
              ry={5}
              fill="none"
              stroke="currentColor"
            />
            {/* Polished steel is a mirror for the eye too. */}
            {name === "metal" && handAt === "metal" && (
              <ellipse cx={x + MIRROR.dx} cy={MIRROR.y} rx={MIRROR.rx} ry={MIRROR.ry} fill={SKIN} fillOpacity={0.6} />
            )}
          </g>
        );
      })}
      <g className={onTarget ? "cursor-pointer" : undefined} onClick={pick("hand")}>
        <HandShape x={hx} fill={SKIN} stroke={target === "hand" ? "currentColor" : SKIN_LINE} />
      </g>
    </svg>
  );
}

export function HeatView({
  seen,
  range,
  handAt,
  target,
  on,
  onTarget,
  onCamera,
}: {
  seen: Seen;
  range: Range;
  handAt: CupName;
  target: Target;
  on: boolean;
  onTarget?: (next: Target) => void;
  onCamera?: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const scale = `${id}-scale`;
  const c = (v: number) => formatNumber(v, 1, locale);
  if (!on) {
    return (
      <svg
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={t("experiments.thermal.play.off_view")}
        className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onCamera ? "cursor-pointer" : ""}`}
        onClick={onCamera}
      >
        <rect width={VIEW.w} height={VIEW.h} fill="#111114" />
        <text x={VIEW.w / 2} y={VIEW.h / 2} textAnchor="middle" fontSize={18} fill="#d8d8de">
          {t("experiments.thermal.play.off")}
        </text>
      </svg>
    );
  }
  const hx = CUP_X[handAt] + HAND_OFFSET;
  const pick = (name: Target) => (onTarget ? () => onTarget(name) : undefined);
  const edge = { stroke: EDGE, strokeOpacity: 0.4, strokeWidth: 1 };
  const label = {
    fill: EDGE,
    stroke: HALO,
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
  };
  const reading = target === "hand" ? seen.hand : seen.cups[target].apparent;
  // The spot meter on the left of a cup, away from the hand's patch; its
  // reading above the cup or the hand, where nothing else is drawn.
  const spot: [number, number] = target === "hand" ? [hx, 165] : [CUP_X[target] - 10, VIEW.table - 30];
  const readAt: [number, number] = target === "hand" ? [hx, HAND_TOP - 10] : [CUP_X[target], cupTop(target) - 12];
  // The scale along the picture's top: the hand's arm comes up from its foot.
  const bar = { x: 70, y: 14, w: 360, h: 9 };
  const at = (v: number) => bar.x + (bar.w * (v - range.lo)) / (range.hi - range.lo);
  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      role="img"
      aria-label={t("experiments.thermal.play.heat_view", {
        black: c(seen.cups.black.apparent),
        metal: c(seen.cups.metal.apparent),
        white: c(seen.cups.white.apparent),
        glass: c(seen.cups.glass.apparent),
        hand: c(seen.hand),
        room: c(seen.room),
      })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <linearGradient id={scale} x1="0" x2="1" y1="0" y2="0">
          {Array.from({ length: 21 }, (_, k) => (
            <stop key={k} offset={k / 20} stopColor={heat(range.lo + ((range.hi - range.lo) * k) / 20, range)} />
          ))}
        </linearGradient>
      </defs>
      {/* The room, and the table in it: all at the room's temperature, one colour. */}
      <rect width={VIEW.w} height={VIEW.h} fill={heat(seen.room, range)} />
      <line x1={0} x2={VIEW.w} y1={VIEW.table} y2={VIEW.table} {...edge} />
      {CUP_NAMES.map((name) => {
        const x = CUP_X[name];
        const top = cupTop(name);
        const cup = seen.cups[name];
        return (
          <g key={name} className={onTarget ? "cursor-pointer" : undefined} onClick={pick(name)}>
            {name !== "glass" && <path d={handlePath(name)} fill={heat(cup.apparent, range)} {...edge} />}
            <path d={cupPath(name)} fill={heat(cup.apparent, range)} {...edge} />
            {/* The water's surface in the cup's mouth, which the camera sees from a little above. */}
            <ellipse
              cx={x}
              cy={top + (name === "glass" ? 4 : 5)}
              rx={(name === "glass" ? GLASS_SHAPE.top : MUG.w) / 2 - 3}
              ry={4}
              fill={heat(seen.surface, range)}
            />
            {handAt === name && (
              <ellipse cx={x + MIRROR.dx} cy={MIRROR.y} rx={MIRROR.rx} ry={MIRROR.ry} fill={heat(cup.mirror, range)} />
            )}
          </g>
        );
      })}
      <g className={onTarget ? "cursor-pointer" : undefined} onClick={pick("hand")}>
        <HandShape x={hx} fill={heat(seen.hand, range)} stroke={EDGE} strokeOpacity={0.4} />
      </g>
      {/* The spot meter, as a camera marks where it reads. */}
      <g stroke={EDGE} strokeWidth={1.5} pointerEvents="none">
        <circle cx={spot[0]} cy={spot[1]} r={5} fill="none" />
        <line x1={spot[0] - 10} x2={spot[0] - 6} y1={spot[1]} y2={spot[1]} />
        <line x1={spot[0] + 6} x2={spot[0] + 10} y1={spot[1]} y2={spot[1]} />
        <line x1={spot[0]} x2={spot[0]} y1={spot[1] - 10} y2={spot[1] - 6} />
        <line x1={spot[0]} x2={spot[0]} y1={spot[1] + 6} y2={spot[1] + 10} />
      </g>
      <text
        x={Math.min(VIEW.w - 40, Math.max(40, readAt[0]))}
        y={readAt[1]}
        fontSize={16}
        fontWeight={600}
        textAnchor="middle"
        pointerEvents="none"
        {...label}
      >
        {`${c(reading)} °C`}
      </text>
      {/* The scale, as a camera shows it along its picture. */}
      <rect
        x={bar.x}
        y={bar.y}
        width={bar.w}
        height={bar.h}
        fill={`url(#${scale})`}
        stroke={EDGE}
        strokeOpacity={0.6}
      />
      {ticksOf(range).map((v) => (
        <g key={v} pointerEvents="none">
          <line x1={at(v)} x2={at(v)} y1={bar.y + bar.h} y2={bar.y + bar.h + 4} stroke={EDGE} />
          <text x={at(v)} y={bar.y + bar.h + 17} fontSize={14} textAnchor="middle" {...label}>
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={bar.x + bar.w + 10} y={bar.y + bar.h + 2} fontSize={14} {...label}>
        °C
      </text>
    </svg>
  );
}
