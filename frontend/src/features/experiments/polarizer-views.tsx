/**
 * The drawings of the polarizer exhibit's page: `StackView`.
 *
 * Apart from `polarizer-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `polarizer-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { css, onScreen } from "./simulate/colour";

/**
 * The stack's drawing: the lamp, the three filters (each as one sees it
 * looking through it, its lines along its axis), the window at the end, all on
 * the beam's line `mid`.
 */
const STACK = {
  width: 400,
  height: 150,
  mid: 72,
  lamp: 30,
  filters: [112, 200, 288],
  window: 366,
  r: 27,
  windowR: 24,
  arrow: 13,
  label: 140,
} as const;
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const SHEET = "#2b3342";
/** The lamp's warm white, scaled by the light. */
const WARM = [1, 0.95, 0.82] as const;

export type Station = "middle" | "last";

/** The light as the screen shows it: after the first filter (half the lamp's) full white. */
const glow = (light: number) => css(onScreen(WARM.map((c) => c * Math.min(1, 2 * light))));

/** An angle as the stack's filters take it: 0 to 180°, a filter at 180° being the one at 0°. */
export const halfTurn = (deg: number) => ((deg % 180) + 180) % 180;

/** One filter, face on: its sheet, its lines along its axis, a knob at its rim to turn it by. */
function FilterDisc({
  x,
  deg,
  clip,
  turnable,
  held,
  onHold,
}: {
  x: number;
  deg: number;
  clip: string;
  turnable: boolean;
  held: boolean;
  onHold?: (e: PointerEvent<SVGGElement>) => void;
}) {
  const { mid, r } = STACK;
  const lines = Array.from({ length: 9 }, (_, k) => (k - 4) * 6);
  const rad = (deg * Math.PI) / 180;
  return (
    <g
      ref={turnable ? holdTouch : undefined}
      onPointerDown={onHold}
      className={turnable ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
    >
      <clipPath id={clip}>
        <circle cx={x} cy={mid} r={r} />
      </clipPath>
      <circle cx={x} cy={mid} r={r} fill={SHEET} fillOpacity={0.85} />
      <g clipPath={`url(#${clip})`} transform={`rotate(${deg} ${x} ${mid})`}>
        {lines.map((dx) => (
          <line key={dx} x1={x + dx} y1={mid - r} x2={x + dx} y2={mid + r} stroke={INK} strokeOpacity={0.45} />
        ))}
      </g>
      <circle cx={x} cy={mid} r={r} fill="none" stroke={INK} strokeWidth={1.5} />
      <circle
        cx={x + r * Math.sin(rad)}
        cy={mid - r * Math.cos(rad)}
        r={turnable ? 5 : 3}
        fill={turnable ? "#e0a030" : INK}
      />
    </g>
  );
}

/** The light's direction on a beam: a double arrow along it, as long as its amplitude; a star for unpolarised light. */
function Polarisation({ x, deg, light, marker }: { x: number; deg: number | null; light: number; marker: string }) {
  const y = STACK.mid - 34;
  const a = STACK.arrow * Math.sqrt(Math.min(1, 2 * light));
  if (deg === null) {
    return (
      <g stroke={INK} strokeWidth={1.5} strokeLinecap="round">
        {[0, 45, 90, 135].map((d) => {
          const rad = (d * Math.PI) / 180;
          const dx = 8 * Math.sin(rad);
          const dy = 8 * Math.cos(rad);
          return <line key={d} x1={x - dx} y1={y + dy} x2={x + dx} y2={y - dy} />;
        })}
      </g>
    );
  }
  if (a < 1.5) return null;
  const rad = (deg * Math.PI) / 180;
  const dx = a * Math.sin(rad);
  const dy = a * Math.cos(rad);
  return (
    <line
      x1={x - dx}
      y1={y + dy}
      x2={x + dx}
      y2={y - dy}
      stroke={INK}
      strokeWidth={1.5}
      markerStart={`url(#${marker})`}
      markerEnd={`url(#${marker})`}
    />
  );
}

/**
 * The lamp, the three filters and the window, with the beam as bright as the
 * light between them and its direction above it. Given `onTurn`, the middle and
 * the back filter are taken by mouse or finger and turned (Marcel,
 * 2026-11-20: the exhibits "ähnlich interaktiv"), in whole degrees.
 */
export function StackView({
  middleIn,
  middleDeg,
  lastDeg,
  light,
  onTurn,
}: {
  middleIn: boolean;
  middleDeg: number;
  lastDeg: number;
  /** After the front filter, the middle one (or the front again, without it), the back one. */
  light: [number, number, number];
  onTurn?: (station: Station, deg: number) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const marker = `${id}-head`;
  const [held, setHeld] = useState<Station | null>(null);
  const holding = useRef<Station | null>(null);
  const [front, middle, back] = STACK.filters;
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const station = holding.current;
    const p = svgPoint(svg, clientX, clientY);
    if (!station || !p) return;
    const cx = station === "middle" ? middle : back;
    const deg = (Math.atan2(p[0] - cx, STACK.mid - p[1]) * 180) / Math.PI;
    onTurn?.(station, Math.round(halfTurn(deg)) % 180);
  };
  const hold = (station: Station, e: PointerEvent<SVGGElement>) => {
    const svg = (e.currentTarget as SVGGElement).ownerSVGElement;
    if (!onTurn || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    holding.current = station;
    setHeld(station);
  };
  const release = () => {
    holding.current = null;
    setHeld(null);
  };
  const beams: Array<{ from: number; to: number; light: number; deg: number | null }> = [
    { from: STACK.lamp, to: front, light: 0.5, deg: null },
    { from: front, to: middle, light: light[0], deg: 0 },
    { from: middle, to: back, light: light[1], deg: middleIn ? middleDeg : 0 },
    { from: back, to: STACK.window, light: light[2], deg: lastDeg },
  ];
  return (
    <svg
      viewBox={`0 0 ${STACK.width} ${STACK.height}`}
      role="img"
      aria-label={t("experiments.polarizer.stack_view")}
      className={`w-full rounded-lg border border-subtle ${onTurn ? "select-none" : ""}`}
      style={{ background: ROOM }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) follow(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 6 6"
          refX={3}
          refY={3}
          markerWidth={5}
          markerHeight={5}
          orient="auto-start-reverse"
        >
          <path d="M0,0 L6,3 L0,6 z" fill={INK} />
        </marker>
      </defs>
      {beams.map((beam) => (
        <rect
          key={beam.from}
          x={beam.from}
          y={STACK.mid - 5}
          width={beam.to - beam.from}
          height={10}
          fill={glow(beam.light)}
        />
      ))}
      {beams.map((beam) => (
        <Polarisation key={beam.from} x={(beam.from + beam.to) / 2} deg={beam.deg} light={beam.light} marker={marker} />
      ))}
      <circle cx={STACK.lamp} cy={STACK.mid} r={20} fill={glow(1)} fillOpacity={0.25} />
      <circle cx={STACK.lamp} cy={STACK.mid} r={12} fill={glow(1)} />
      <FilterDisc x={front} deg={0} clip={`${id}-front`} turnable={false} held={false} />
      {middleIn ? (
        <FilterDisc
          x={middle}
          deg={middleDeg}
          clip={`${id}-middle`}
          turnable={!!onTurn}
          held={held === "middle"}
          onHold={(e) => hold("middle", e)}
        />
      ) : (
        <circle
          cx={middle}
          cy={STACK.mid}
          r={STACK.r}
          fill="none"
          stroke={INK}
          strokeOpacity={0.4}
          strokeDasharray="4 4"
        />
      )}
      <FilterDisc
        x={back}
        deg={lastDeg}
        clip={`${id}-back`}
        turnable={!!onTurn}
        held={held === "last"}
        onHold={(e) => hold("last", e)}
      />
      <circle cx={STACK.window} cy={STACK.mid} r={STACK.windowR} fill={glow(light[2])} stroke={INK} strokeWidth={1.5} />
      {(
        [
          [STACK.lamp, "lamp"],
          [front, "front"],
          [middle, middleIn ? "middle" : "slot"],
          [back, "back"],
          [STACK.window, "window"],
        ] as const
      ).map(([x, key]) => (
        <text key={key} x={x} y={STACK.label} fontSize={12} fill={INK} textAnchor="middle">
          {t(`experiments.polarizer.play.labels.${key}`)}
        </text>
      ))}
    </svg>
  );
}
