/**
 * The drawings of the pluck exhibit's page: `StringView`, `HarmonicsView`, `ModesView`.
 *
 * Apart from `pluck-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pluck-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HARMONICS, HIGHEST_M, corners, figures, swingM, type Pluck, type PluckedString } from "./simulate/pluck";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing, in its own units: the nut on the left, the bridge on the right,
 *  the string at rest along `MID`; a metre of string `ACROSS` units long, the
 *  swing drawn `TALLER` times as high as it is. Said in the caption. */
const VIEW = { width: 340, height: 132, nut: 20, bridge: 316, mid: 64 };
export const TALLER = 15;
/** How far above and below the string the finger finds it, in the drawing's units. */
const REACH = 16;
/** The harmonics' drawing, in its own units. */
const BARS = { width: 320, height: 162, left: 28, right: 312, top: 10, base: 120 };
/** The trick's drawing: six modes stacked, each a row. */
const MODES = 6;
const TRICK = { width: 320, left: 26, right: 262, row: 34, top: 8, amp: 11 };
const STRING_HUE = 0;
const SWING_HUE = 0;
const PULL_HUE = 3;
const PLUCK_HUE = 4;

/** The string between the nut and the bridge, the fret pressing it down, the
 *  sounding part as it stands `cycles` periods after the pluck (or held in its
 *  triangle), the parallelogram its kinks run round dashed; given `onHold`, a
 *  finger takes it anywhere along the sounding part. */
export function StringView({
  string,
  pluck,
  cycles,
  holding,
  onHold,
  onLetGo,
}: {
  string: PluckedString;
  pluck: Pluck;
  cycles: number;
  holding: boolean;
  onHold?: (at: number, height_m: number) => void;
  onLetGo?: () => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const across = (VIEW.bridge - VIEW.nut) / string.length_m;
  const up = TALLER * across;
  const length = pluck.stop * string.length_m;
  const fret = VIEW.bridge - length * across;
  // ξ from the bridge, to the left.
  const x = (xi: number) => VIEW.bridge - xi * length * across;
  const y = (m: number) => VIEW.mid - m * up;
  const shape = holding ? corners(pluck, 0) : corners(pluck, cycles);
  const line = shape.map(([xi, m]) => `${x(xi).toFixed(2)},${y(m).toFixed(2)}`).join(" ");
  const h = pluck.height_m;
  const frame = [
    [0, 0],
    [pluck.at, h],
    [1, 0],
    [1 - pluck.at, -h],
  ]
    .map(([xi, m]) => `${x(xi).toFixed(2)},${y(m).toFixed(2)}`)
    .join(" ");
  const take = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onHold) return;
    onHold((VIEW.bridge - p[0]) / (length * across), (VIEW.mid - p[1]) / up);
  };
  const letGo = () => {
    if (!held.current) return;
    held.current = false;
    onLetGo?.();
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onHold ? "group" : "img"}
      aria-label={t("experiments.pluck.view_string")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onHold ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) take(e);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      {/* The box under the string, the nut, the bridge and the fret. */}
      <rect
        x={VIEW.nut - 6}
        y={VIEW.mid + 50}
        width={VIEW.bridge - VIEW.nut + 12}
        height={8}
        rx={2}
        className="fill-current"
        fillOpacity={0.2}
      />
      <rect x={VIEW.nut - 4} y={VIEW.mid - 2} width={4} height={54} className="fill-current" fillOpacity={0.5} />
      <rect x={VIEW.bridge} y={VIEW.mid - 2} width={4} height={54} className="fill-current" fillOpacity={0.5} />
      <rect x={fret - 1.5} y={VIEW.mid} width={3} height={50} className="fill-current" fillOpacity={0.7} />
      <text x={VIEW.nut - 4} y={VIEW.height - 4} fontSize={9} className="fill-current">
        {t("experiments.pluck.play.nut")}
      </text>
      <text x={VIEW.bridge + 4} y={VIEW.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.pluck.play.bridge")}
      </text>
      {pluck.stop < 1 && (
        <text x={fret} y={VIEW.height - 4} fontSize={9} textAnchor="middle" className="fill-current">
          {t("experiments.pluck.play.fret_label")}
        </text>
      )}
      {/* The part the fret silences, pressed straight. */}
      <line
        x1={VIEW.nut}
        y1={VIEW.mid}
        x2={fret}
        y2={VIEW.mid}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeOpacity={0.6}
      />
      <polygon points={frame} fill="none" stroke="currentColor" strokeWidth={0.8} strokeDasharray="3 3" />
      <polyline
        points={line}
        fill="none"
        stroke={hue(STRING_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {!holding &&
        shape.slice(1, -1).map(([xi, m], i) => <circle key={i} cx={x(xi)} cy={y(m)} r={2.2} fill={hue(STRING_HUE)} />)}
      {/* Where the string is plucked: a mark on the box, and while held, the finger. */}
      <line
        x1={x(pluck.at)}
        y1={VIEW.mid + 44}
        x2={x(pluck.at)}
        y2={VIEW.mid + 50}
        stroke={hue(PLUCK_HUE)}
        strokeWidth={2}
      />
      {holding && <circle cx={x(pluck.at)} cy={y(h)} r={5} fill={hue(PLUCK_HUE)} fillOpacity={0.8} />}
      {onHold && (
        <g
          ref={holdTouch}
          data-testid="pluck-grip"
          className="cursor-grab"
          onPointerDown={(e) => {
            svg.current?.setPointerCapture?.(e.pointerId);
            held.current = true;
            take(e);
          }}
        >
          {/* A band along the sounding part, as the finger's target; above and
              below it a swipe still scrolls the page. */}
          <rect
            x={fret}
            y={VIEW.mid - HIGHEST_M * up - REACH}
            width={VIEW.bridge - fret}
            height={2 * (HIGHEST_M * up + REACH)}
            fill="transparent"
          />
        </g>
      )}
    </svg>
  );
}

/** The first twelve harmonics: filled, each one's swing; outlined, its pull on
 *  the bridge; both as a share of the first's. A cross under one with a node at
 *  the pluck point. */
export function HarmonicsView({ string, pluck }: { string: PluckedString; pluck: Pluck }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(string, pluck);
  const step = (BARS.right - BARS.left) / HARMONICS;
  const yOf = (share: number) => BARS.base - (BARS.base - BARS.top) * share;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.pluck.view_harmonics", { missing: shown.missing.join(", ") || "–" })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={BARS.left}
            y1={yOf(share)}
            x2={BARS.right}
            y2={yOf(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.25}
          />
          <text x={BARS.left - 4} y={yOf(share) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {formatNumber(share, share === 0.5 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {shown.swings_m.map((swing, i) => {
        const n = i + 1;
        const centre = BARS.left + step * (i + 0.5);
        const gone = shown.missing.includes(n);
        const swingShare = Math.abs(swing / shown.swings_m[0]);
        const pullShare = Math.abs(shown.pulls_n[i] / shown.pulls_n[0]);
        return (
          <g key={n}>
            <rect
              x={centre - step * 0.38}
              y={yOf(pullShare)}
              width={step * 0.76}
              height={BARS.base - yOf(pullShare)}
              fill="none"
              stroke={hue(PULL_HUE)}
              strokeWidth={1.2}
            />
            <rect
              x={centre - step * 0.2}
              y={yOf(swingShare)}
              width={step * 0.4}
              height={BARS.base - yOf(swingShare)}
              fill={hue(SWING_HUE)}
            />
            <text
              x={centre}
              y={BARS.base + 11}
              fontSize={8}
              textAnchor="middle"
              className="fill-current"
              fillOpacity={gone ? 0.5 : 1}
            >
              {n}
            </text>
            {gone && (
              <text x={centre} y={BARS.base + 23} fontSize={10} textAnchor="middle" fill={hue(PLUCK_HUE)}>
                ×
              </text>
            )}
          </g>
        );
      })}
      <text x={BARS.right} y={BARS.height - 2} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.pluck.harmonics.axis")}
      </text>
    </svg>
  );
}

/** The first six modes, the bridge on the right as in the string's drawing,
 *  the pluck point across them: each mode's dot as high as it swings there,
 *  and beside it its swing after the pluck, as a share of the first's. */
export function ModesView({ at }: { at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const width = TRICK.right - TRICK.left;
  const height = TRICK.top * 2 + TRICK.row * MODES;
  const x = (xi: number) => TRICK.right - xi * width;
  const pluck: Pluck = { at, height_m: 0.001, stop: 1 };
  const first = swingM(pluck, 1);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${height}`}
      role="img"
      aria-label={t("experiments.pluck.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={TRICK.left} y={0} width={width} height={height} />
        </clipPath>
      </defs>
      {Array.from({ length: MODES }, (_, i) => {
        const n = i + 1;
        const mid = TRICK.top + TRICK.row * (i + 0.5);
        const share = swingM(pluck, n) / first;
        const gone = Math.abs(share) < 1e-12;
        const points = Array.from({ length: 121 }, (_, k) => {
          const xi = k / 120;
          return `${x(xi).toFixed(2)},${(mid - TRICK.amp * Math.sin(n * Math.PI * xi)).toFixed(2)}`;
        }).join(" ");
        const there = Math.sin(n * Math.PI * at);
        return (
          <g key={n} opacity={gone ? 0.45 : 1}>
            <text x={TRICK.left - 8} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
              {n}
            </text>
            <line x1={TRICK.left} y1={mid} x2={TRICK.right} y2={mid} stroke="currentColor" strokeOpacity={0.25} />
            <polyline points={points} fill="none" stroke={hue(SWING_HUE)} strokeWidth={1.5} />
            <circle cx={x(at)} cy={mid - TRICK.amp * there} r={3} fill={hue(PLUCK_HUE)} />
            <text x={TRICK.width - 6} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
              {gone ? "0" : formatNumber(Math.abs(share), 2, locale)}
            </text>
          </g>
        );
      })}
      <line
        x1={x(at)}
        y1={TRICK.top / 2}
        x2={x(at)}
        y2={height - TRICK.top / 2}
        stroke={hue(PLUCK_HUE)}
        strokeDasharray="3 3"
        clipPath={`url(#${clip})`}
      />
    </svg>
  );
}
