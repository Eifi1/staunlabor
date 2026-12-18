/**
 * The drawings of the mirror's hot spot: `SideView`, `GlowView`, `ProfileView`,
 * `TrickView`.
 *
 * Apart from `hotspot-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hotspot-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/hotspot.ts`). What the side view adds of its own is where
 * the lamp hangs: `LAMP_UP` above the axis, so it shades neither the mirror
 * nor the hand, its image as far below in proportion; the model takes both on
 * the axis (paraxial), and the hand's line runs from the mirror's middle
 * through the image.
 */

import type { KeyboardEvent, PointerEvent } from "react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FARTHEST_HAND_M,
  NEAREST_HAND_M,
  SKIN_W_M2,
  SUN_W_M2,
  ceilingWM2,
  irradianceWM2,
  vergence,
  type Light,
  type Mirror,
} from "./simulate/hotspot";
import { STAGE, VIEW_FRAME } from "./stage";

/** The side view, in its own units: the mirror's middle at `X0`, the axis at
 *  `Y0`, `PX` units a metre. */
const SIDE_VIEW = { width: 360, height: 200 };
const X0 = 26;
const Y0 = 104;
const PX = 52;
const Z_END = (SIDE_VIEW.width - X0 - 4) / PX;
/** Where the drawing hangs the lamp: this far above the axis, metres. */
export const LAMP_UP = 0.35;
/** The glow's red, and the hand's colours from cool to hot. */
const GLOW = "#ef4444";
const COOL = "#60a5fa";
/** The hand's step under the arrow keys, metres (four times with Shift). */
const KEY_STEP_M = 0.01;

const sx = (z: number) => X0 + PX * z;
const sy = (y: number) => Y0 - PX * y;
const clampHand = (z: number) => Math.min(FARTHEST_HAND_M, Math.max(NEAREST_HAND_M, z));

/** How far the mirror's face bulges back at `y` from its middle: a sphere of radius 2f. */
function sag(mirror: Mirror, y: number): number {
  const r = 2 * mirror.focal_m;
  return r - Math.sqrt(r * r - y * y);
}

/** Where the reflected ray from the mirror's height `y` is at `z`: towards the
 *  image (real or not), the lamp's height `up` over its distance its slope. */
function rayAt(mirror: Mirror, light: Light, up: number, y: number, z: number): number {
  const k = vergence(mirror.focal_m, light.distance_m);
  return y * (1 - k * z) - (up / light.distance_m) * z;
}

/** The hand's colour: blue when cold, through red at the noon sun's light, to white past the skin's pain. */
function heatColour(e: number): string {
  if (e < 1) return COOL;
  const t = Math.min(1, Math.log10(e) / Math.log10(SKIN_W_M2[3]));
  return t < 0.75 ? COOL : t < 0.95 ? GLOW : "#fde68a";
}

interface SideProps {
  mirror: Mirror;
  light: Light;
  sun: boolean;
  hand: number;
  handW: number;
  zone: [number, number | null] | null;
  onHand?: (z: number) => void;
}

/** The mirror cut through its middle, the lamp or the sun, the reflected
 *  beam meeting in the image, the zone where the whole mirror glows, and the
 *  hand on its line, dragged or moved by the arrow keys. */
export function SideView({ mirror, light, sun, hand, handW, zone, onHand }: SideProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string) => t(`experiments.hotspot.view.${key}`);
  const holding = useRef(false);
  const [held, setHeld] = useState(false);
  const up = sun ? 0 : LAMP_UP;
  const slope = sun ? 0 : -up / light.distance_m;
  const a = mirror.diameter_m / 2;
  const rim = [a, -a].map((y) => ({ x: sag(mirror, y), y }));
  const end = rim.map((m) => ({ x: Z_END, y: rayAt(mirror, light, up, m.y, Z_END) }));
  const arc = Array.from({ length: 21 }, (_, i) => -a + (2 * a * i) / 20)
    .map((y) => `${sx(sag(mirror, y)).toFixed(1)},${sy(y).toFixed(1)}`)
    .join(" ");
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (p && onHand) onHand(Math.round(clampHand((p[0] - X0) / PX) * 100) / 100);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = (e.shiftKey ? 4 : 1) * KEY_STEP_M * (e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0);
    if (!onHand || step === 0) return;
    e.preventDefault();
    onHand(Math.round(clampHand(hand + step) * 100) / 100);
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const hx = sx(hand);
  const hy = sy(slope * hand);
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role={onHand ? "group" : "img"}
      aria-label={t("experiments.hotspot.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onHand ? (held ? "cursor-grabbing" : "cursor-crosshair") : ""}`}
      onClick={(e) => place(e.currentTarget, e.clientX, e.clientY)}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line
        x1={X0}
        y1={Y0}
        x2={SIDE_VIEW.width}
        y2={Y0}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="4 3"
      />
      <polygon
        points={`${sx(rim[0].x)},${sy(rim[0].y)} ${sx(end[0].x)},${sy(end[0].y)} ${sx(end[1].x)},${sy(end[1].y)} ${sx(rim[1].x)},${sy(rim[1].y)}`}
        fill={GLOW}
        fillOpacity={0.14}
      />
      {rim.map((m, i) => (
        <line key={i} x1={sx(m.x)} y1={sy(m.y)} x2={sx(end[i].x)} y2={sy(end[i].y)} stroke={GLOW} strokeOpacity={0.6} />
      ))}
      <Source light={light} sun={sun} rim={rim} label={v(sun ? "sun" : "lamp")} />
      {zone && (
        <line
          x1={sx(zone[0])}
          y1={sy(slope * zone[0])}
          x2={sx(Math.min(zone[1] ?? Z_END, Z_END))}
          y2={sy(slope * Math.min(zone[1] ?? Z_END, Z_END))}
          stroke={GLOW}
          strokeWidth={5}
          strokeOpacity={0.45}
          strokeLinecap="round"
        />
      )}
      <polyline points={arc} fill="none" stroke="currentColor" strokeWidth={3} />
      <Marks mirror={mirror} />
      <g
        transform={`translate(${hx} ${hy})`}
        role={onHand ? "slider" : undefined}
        tabIndex={onHand ? 0 : undefined}
        aria-label={onHand ? v("hand") : undefined}
        aria-valuetext={onHand ? `${formatNumber(hand, 2, locale)} m` : undefined}
        aria-valuenow={onHand ? hand : undefined}
        aria-valuemin={onHand ? NEAREST_HAND_M : undefined}
        aria-valuemax={onHand ? FARTHEST_HAND_M : undefined}
        className={onHand && !held ? "cursor-grab outline-none" : "outline-none"}
        ref={onHand ? holdTouch : undefined}
        onKeyDown={keys}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onHand || !svg) return;
          e.stopPropagation();
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
      >
        <circle r={14} fill="transparent" />
        <rect x={-3.5} y={-11} width={7} height={22} rx={3.5} fill={heatColour(handW)} stroke="currentColor" />
        <text y={-15} fontSize={9} textAnchor="middle" className="fill-current">
          {v("hand")}
        </text>
      </g>
    </svg>
  );
}

/** The lamp beside the axis with its two rays to the rim, or the sun's parallel rays from the right. */
function Source({
  light,
  sun,
  rim,
  label,
}: {
  light: Light;
  sun: boolean;
  rim: { x: number; y: number }[];
  label: string;
}) {
  if (sun) {
    return (
      <g>
        {rim.map((m, i) => (
          <line key={i} x1={sx(Z_END)} y1={sy(m.y)} x2={sx(m.x)} y2={sy(m.y)} stroke={GLOW} strokeOpacity={0.4} />
        ))}
        <circle cx={SIDE_VIEW.width - 14} cy={Y0} r={8} fill="#facc15" />
        <text x={SIDE_VIEW.width - 14} y={Y0 + 20} fontSize={9} textAnchor="middle" className="fill-current">
          {label}
        </text>
      </g>
    );
  }
  const g = Math.min(light.distance_m, Z_END - 0.2);
  const half = Math.max(3, PX * light.half_angle * light.distance_m);
  return (
    <g>
      {rim.map((m, i) => (
        <line
          key={i}
          x1={sx(g)}
          y1={sy(LAMP_UP)}
          x2={sx(m.x)}
          y2={sy(m.y)}
          stroke={GLOW}
          strokeOpacity={0.3}
          strokeDasharray="3 2"
        />
      ))}
      <path
        d={`M ${sx(g)} ${sy(LAMP_UP) - half} h 6 l 8 ${half - 2} v 4 l -8 ${half - 2} h -6 Z`}
        fill="#7f1d1d"
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <line x1={sx(g)} y1={sy(LAMP_UP) - half} x2={sx(g)} y2={sy(LAMP_UP) + half} stroke={GLOW} strokeWidth={2.5} />
      <text x={sx(g) + 8} y={sy(LAMP_UP) - half - 4} fontSize={9} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The focus F and the centre of curvature C on the axis, where they are in the picture. */
function Marks({ mirror }: { mirror: Mirror }) {
  const marks = [
    { z: mirror.focal_m, name: "F" },
    { z: 2 * mirror.focal_m, name: "C" },
  ].filter((m) => m.z < Z_END);
  return (
    <g>
      {marks.map((m) => (
        <g key={m.name}>
          <line x1={sx(m.z)} y1={Y0 - 4} x2={sx(m.z)} y2={Y0 + 4} stroke="currentColor" strokeWidth={1.5} />
          <text x={sx(m.z)} y={Y0 + 26} fontSize={10} textAnchor="middle" className="fill-current">
            {m.name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The mirror as the hand sees it: the disc that glows with the lamp, the rest dark. */
export function GlowView({ lit }: { lit: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const r = 48 * Math.sqrt(Math.min(1, Math.max(0, lit)));
  return (
    <svg
      viewBox="0 0 120 124"
      role="img"
      aria-label={t("experiments.hotspot.view_glow")}
      className={`${VIEW_FRAME} mx-auto max-w-[12rem]`}
    >
      <circle cx={60} cy={56} r={48} fill="#1f2937" stroke="currentColor" strokeWidth={2} />
      <circle cx={60} cy={56} r={r} fill={GLOW} fillOpacity={0.9} />
      <text x={60} y={118} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.hotspot.view.lit", { share: formatNumber(100 * lit, lit < 0.1 ? 1 : 0, locale) })}
      </text>
    </svg>
  );
}

/** A chart's frame, in its own units: z along the foot, the light in decades up the side. */
const CHART = { width: 320, height: 180, left: 34, right: 310, top: 14, base: 150 };
const STEPS = 300;
const zOf = (i: number) => (FARTHEST_HAND_M * (i + 1)) / STEPS;
const xz = (z: number) => CHART.left + (z / FARTHEST_HAND_M) * (CHART.right - CHART.left);

/** The decades the chart spans: the lamp's from 1 W/m², the sun's from 100 W/m². */
export const DECADES = { lamp: [0, 4.5], sun: [2, 8] } as const;

function yOf(e: number, [low, high]: readonly [number, number]): number {
  const lg = Math.min(high, Math.max(low, Math.log10(Math.max(e, 1e-12))));
  return CHART.base - ((lg - low) / (high - low)) * (CHART.base - CHART.top);
}

function curve(mirror: Mirror, light: Light, span: readonly [number, number]): string {
  return Array.from({ length: STEPS }, (_, i) => {
    const z = zOf(i);
    return `${xz(z).toFixed(1)},${yOf(irradianceWM2(mirror, light, z), span).toFixed(1)}`;
  }).join(" ");
}

/** The frame: the decades named, metres along the foot, F marked, and the lines the light is held to. */
function ChartFrame({ span, focal, lines }: { span: readonly [number, number]; focal: number; lines: Line[] }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hotspot.chart.${key}`);
  const decades = Array.from(
    { length: Math.floor(span[1]) - Math.ceil(span[0]) + 1 },
    (_, i) => Math.ceil(span[0]) + i,
  );
  return (
    <g>
      {decades.map((lg) => (
        <g key={lg}>
          <line
            x1={CHART.left}
            y1={yOf(10 ** lg, span)}
            x2={CHART.right}
            y2={yOf(10 ** lg, span)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={yOf(10 ** lg, span) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {lg === 0 ? "1" : `10${"⁰¹²³⁴⁵⁶⁷⁸⁹"[lg]}`}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[0, 1, 2, 3, 4, 5, 6].map((m) => (
        <text key={m} x={xz(m)} y={CHART.base + 11} fontSize={8} textAnchor="middle" className="fill-current">
          {m}
        </text>
      ))}
      <line x1={xz(focal)} y1={CHART.top} x2={xz(focal)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <text x={xz(focal) + 3} y={CHART.top + 8} fontSize={9} className="fill-current">
        F
      </text>
      {lines
        .filter((line) => Math.log10(line.e) > span[0] && Math.log10(line.e) < span[1])
        .map((line) => (
          <g key={line.key}>
            <line
              x1={CHART.left}
              y1={yOf(line.e, span)}
              x2={CHART.right}
              y2={yOf(line.e, span)}
              stroke={line.colour}
              strokeDasharray={line.dash}
            />
            {/* The ceiling's words stand at the left under its line, after F: at the
                right they ran into the skin's pain line just above it. */}
            <text
              x={line.key === "ceiling" ? xz(focal) + 4 : CHART.right - 2}
              y={yOf(line.e, span) + (line.key === "ceiling" ? 9 : -3)}
              fontSize={8}
              textAnchor={line.key === "ceiling" ? "start" : "end"}
              fill={line.colour}
            >
              {c(line.key)}
            </text>
          </g>
        ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_z")}
      </text>
      <text x={CHART.left} y={CHART.top - 4} fontSize={9} className="fill-current">
        {c("axis_e")}
      </text>
    </g>
  );
}

interface Line {
  key: string;
  e: number;
  colour: string;
  dash: string;
}

/** The sun at noon and the skin's two lines the page names, and the mirror's
 *  ceiling; on the sun's six decades the burn line stands too near the sun's. */
function linesOf(ceiling: number, hue: (index: number) => string, sun = false): Line[] {
  return [
    { key: "sun", e: SUN_W_M2, colour: hue(2), dash: "5 3" },
    ...(sun ? [] : [{ key: "burn", e: SKIN_W_M2[0], colour: hue(3), dash: "5 3" }]),
    { key: "pain", e: SKIN_W_M2[3], colour: hue(4), dash: "5 3" },
    { key: "ceiling", e: ceiling, colour: GLOW, dash: "1.5 2.5" },
  ];
}

/** The light along the hand's line, from the mirror out to 6 m, in decades;
 *  F, the image and the hand marked, the noon sun, the skin's lines and the
 *  most this mirror can send. */
export function ProfileView({
  mirror,
  light,
  sun,
  hand,
  image,
}: {
  mirror: Mirror;
  light: Light;
  sun: boolean;
  hand: number;
  image: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const span = sun ? DECADES.sun : DECADES.lamp;
  const ceiling = ceilingWM2(mirror, light);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hotspot.view_profile")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame span={span} focal={mirror.focal_m} lines={linesOf(ceiling, hue, sun)} />
      <polyline points={curve(mirror, light, span)} fill="none" stroke={GLOW} strokeWidth={2} />
      {image !== null && image <= FARTHEST_HAND_M && (
        <text x={xz(image)} y={CHART.base - 4} fontSize={9} textAnchor="middle" fill={GLOW}>
          {t("experiments.hotspot.chart.image")}
        </text>
      )}
      <circle cx={xz(hand)} cy={yOf(irradianceWM2(mirror, light, hand), span)} r={4.5} fill={hue(0)} stroke="#ffffff" />
    </svg>
  );
}

/** The trick's lamps, metres from the mirror, each a curve. */
export const TRICK_LAMPS = [1.5, 2, 3, 6] as const;
/** The trick's legend: its first row's baseline, just under 10³ at the right. */
const LEGEND_Y = 70;

/** The trick: the light along the line for the page's mirror with the lamp at
 *  four distances, each peaking at its own image, nearer F and higher as the
 *  lamp goes further; none above the dotted ceiling. */
export function TrickView({ mirror, lights }: { mirror: Mirror; lights: Light[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = DECADES.lamp;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hotspot.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        span={span}
        focal={mirror.focal_m}
        lines={linesOf(ceilingWM2(mirror, lights[0]), hue).filter((l) => l.key === "ceiling" || l.key === "sun")}
      />
      {lights.map((light, i) => (
        <polyline
          key={light.distance_m}
          points={curve(mirror, light, span)}
          fill="none"
          stroke={hue(i)}
          strokeWidth={1.8}
        />
      ))}
      {/* A legend in the free space right of the peaks, between 10² and 10³: at
          the peaks the four names ran into each other and into the curves. */}
      {lights.map((light, i) => (
        <g key={light.distance_m}>
          <line
            x1={xz(4.75)}
            y1={LEGEND_Y + 9 * i - 3}
            x2={xz(5.05)}
            y2={LEGEND_Y + 9 * i - 3}
            stroke={hue(i)}
            strokeWidth={2}
          />
          <text x={xz(5.15)} y={LEGEND_Y + 9 * i} fontSize={8} fill={hue(i)}>
            {t("experiments.hotspot.trick.lamp", { g: formatNumber(light.distance_m, 1, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
