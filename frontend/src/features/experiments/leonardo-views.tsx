/**
 * The drawings of the leonardo exhibit's page: `SideView`, `TopView`.
 *
 * Apart from `leonardo-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `leonardo-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { GRIP_DRY, contacts, type Bridge, type Forces, type Geometry } from "./simulate/leonardo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The walker's step on the keyboard, a share of the half span, and with Shift. */
const KEY_STEP = 0.02;
const KEY_STEP_BIG = 0.1;

/** The side view: 400 × 230 px, the ground 24 px above its foot, room for the walker over the top. */
const SIDE_VIEW = { width: 400, height: 230, ground: 206, top: 52, pad: 14 } as const;
/** The view from above: 400 × 150 px. */
const TOP_VIEW = { width: 400, height: 150, pad: 12 } as const;
/** The walker drawn, px: not to the bridge's scale. */
const WALKER_PX = 40;

const ODD_HUE = 0;
const EVEN_HUE = 2;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const deg = (rad: number) => (rad * 180) / Math.PI;

/** How a contact's friction compares with wood's: within smooth dry wood's, within rough dry wood's, beyond. */
const band = (grip: number) =>
  grip <= GRIP_DRY[0] ? "text-success" : grip <= GRIP_DRY[1] ? "text-warning" : "text-danger";

/** The bridge from the side: the banks and their sticks, the pairs along it,
 *  the crossbars, a dot at every contact sized by its push and coloured by
 *  the friction it needs, the push on each bank's stick, and the walker. */
export function SideView({
  bridge,
  g,
  f,
  onWalk,
}: {
  bridge: Bridge;
  g: Geometry;
  f: Forces;
  onWalk?: (at: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const [grabbed, setGrabbed] = useState(false);
  const d = bridge.thickness_m;
  const n = bridge.crossbars;
  const right = g.crossbars_x_m[n + 1];
  const reach = right + bridge.length_m * 0.08 + 2 * d;
  const k = Math.min(
    (SIDE_VIEW.width - 2 * SIDE_VIEW.pad) / (2 * reach),
    (SIDE_VIEW.ground - SIDE_VIEW.top) / Math.max(g.height_m, 1e-9),
  );
  const cx = SIDE_VIEW.width / 2;
  const X = (x: number) => cx + x * k;
  const Y = (y: number) => SIDE_VIEW.ground - y * k;
  const cs = contacts(n);
  const strongest = Math.max(...f.normal_n, 1e-9);
  // The walker's feet on the crossbars' tops, between the two either side.
  const xs = g.crossbars_x_m;
  const wx = g.walker_x_m;
  let j = 0;
  while (j < xs.length - 2 && wx > xs[j + 1]) j++;
  const share = (wx - xs[j]) / (xs[j + 1] - xs[j]);
  const feet = (1 - share) * (g.crossbars_y_m[j] + d / 2) + share * (g.crossbars_y_m[j + 1] + d / 2);
  const toAt = (clientX: number, clientY: number) => {
    const p = svg.current ? svgPoint(svg.current, clientX, clientY) : null;
    return p ? clamp((p[0] - cx) / k / right, -1, 1) : null;
  };
  const move = (event: PointerEvent<SVGGElement>) => {
    if (!grabbed || !onWalk) return;
    const at = toAt(event.clientX, event.clientY);
    if (at !== null) onWalk(at);
  };
  const key = (event: KeyboardEvent<SVGGElement>) => {
    if (!onWalk) return;
    const step = event.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    if (event.key === "ArrowRight") onWalk(clamp(bridge.walker_at + step, -1, 1));
    else if (event.key === "ArrowLeft") onWalk(clamp(bridge.walker_at - step, -1, 1));
    else return;
    event.preventDefault();
  };
  // The push each bank's stick takes from the bridge, drawn down from where it
  // is pushed, the larger 34 px. Down only: statics fixes that much, while the
  // sideways share depends on how the friction divides (`forces`), so it is
  // not drawn as a result.
  const bankScale = 34 / Math.max(f.left_push_n, f.right_push_n, 1e-9);
  const banks: [number, number][] = [
    [X(g.contacts_x_m[0]), f.left_push_n],
    [X(g.contacts_x_m[cs.length - 1]), f.right_push_n],
  ];
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="group"
      aria-label={t("experiments.leonardo.side_view")}
      className={`${VIEW_FRAME} select-none ${STAGE.wide}`}
    >
      {/* The two banks, the gap between them. */}
      <rect
        x={0}
        y={Y(0)}
        width={X(xs[0]) + 4}
        height={SIDE_VIEW.height - Y(0)}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <rect
        x={X(xs[n + 1]) - 4}
        y={Y(0)}
        width={SIDE_VIEW.width - X(xs[n + 1]) + 4}
        height={SIDE_VIEW.height - Y(0)}
        fill="currentColor"
        fillOpacity={0.25}
      />
      {/* The pairs along the bridge, one strip for each, in their family's colour. */}
      {g.sticks_x_m.map((sx, i) => {
        const slope = g.sticks_slope_rad[i];
        return (
          <rect
            key={`s${i}`}
            x={X(sx) - (bridge.length_m * k) / 2}
            y={Y(g.sticks_y_m[i]) - (d * k) / 2}
            width={bridge.length_m * k}
            height={Math.max(d * k, 1.5)}
            rx={Math.min((d * k) / 2, 3)}
            fill={hue(i % 2 === 0 ? ODD_HUE : EVEN_HUE)}
            fillOpacity={0.55}
            stroke={hue(i % 2 === 0 ? ODD_HUE : EVEN_HUE)}
            strokeWidth={1}
            transform={`rotate(${-deg(slope)} ${X(sx)} ${Y(g.sticks_y_m[i])})`}
          />
        );
      })}
      {/* The crossbars, seen end on; the banks' sticks first and last. */}
      {xs.map((x, i) => (
        <circle
          key={`c${i}`}
          cx={X(x)}
          cy={Y(g.crossbars_y_m[i])}
          r={Math.max((d * k) / 2, 1.2)}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={1.5}
          className="text-primary"
        />
      ))}
      {/* A dot at every contact: its area the push, its colour the friction it needs. */}
      {cs.map((_, i) => {
        const push = Math.max(f.normal_n[i], 0);
        const grip = push > 0 ? Math.abs(f.friction_n[i]) / push : Infinity;
        return (
          <circle
            key={`p${i}`}
            cx={X(g.contacts_x_m[i])}
            cy={Y(g.contacts_y_m[i])}
            r={1.2 + 3.5 * Math.sqrt(push / strongest)}
            fill="currentColor"
            className={band(grip)}
          />
        );
      })}
      {/* What the bridge presses down on each bank's stick: an arrow from where it rests, into the bank. */}
      {banks.map(([x0, down], i) => {
        const y0 = Y(g.contacts_y_m[i === 0 ? 0 : cs.length - 1]);
        const tip = y0 + down * bankScale;
        if (tip - y0 < 4) return null;
        return (
          <g key={`b${i}`} stroke="currentColor" fill="currentColor" className="text-primary">
            <line x1={x0} y1={y0} x2={x0} y2={tip - 6} strokeWidth={2.5} strokeLinecap="round" />
            <polygon points={`${x0},${tip} ${x0 - 3.5},${tip - 6} ${x0 + 3.5},${tip - 6}`} stroke="none" />
          </g>
        );
      })}
      {/* The walker, not to the bridge's scale: dragged along it, or moved with the arrow keys. */}
      <g
        ref={onWalk ? holdTouch : undefined}
        tabIndex={onWalk ? 0 : undefined}
        role={onWalk ? "slider" : undefined}
        aria-label={onWalk ? t("experiments.leonardo.play.walker_place") : undefined}
        aria-valuemin={onWalk ? -100 : undefined}
        aria-valuemax={onWalk ? 100 : undefined}
        aria-valuenow={onWalk ? Math.round(bridge.walker_at * 100) : undefined}
        aria-valuetext={
          onWalk ? t("experiments.leonardo.play.walker_value", { m: formatNumber(wx, 2, locale) }) : undefined
        }
        className={`outline-none focus-visible:[&>circle]:stroke-[4] ${onWalk ? (grabbed ? "cursor-grabbing" : "cursor-grab") : ""}`}
        opacity={bridge.walker_kg > 0 ? 1 : 0.35}
        onPointerDown={(event: PointerEvent<SVGGElement>) => {
          if (!onWalk) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          setGrabbed(true);
          const at = toAt(event.clientX, event.clientY);
          if (at !== null) onWalk(at);
        }}
        onPointerMove={move}
        onPointerUp={() => setGrabbed(false)}
        onPointerCancel={() => setGrabbed(false)}
        onKeyDown={key}
      >
        <circle cx={X(wx)} cy={Y(feet) - WALKER_PX / 2} r={WALKER_PX * 0.6} fill="transparent" stroke="none" />
        <circle
          cx={X(wx)}
          cy={Y(feet) - WALKER_PX + 5}
          r={5}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={2}
          className="text-primary"
        />
        <g stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="text-primary">
          <line x1={X(wx)} y1={Y(feet) - WALKER_PX + 10} x2={X(wx)} y2={Y(feet) - 14} />
          <line x1={X(wx)} y1={Y(feet) - 14} x2={X(wx) - 6} y2={Y(feet)} />
          <line x1={X(wx)} y1={Y(feet) - 14} x2={X(wx) + 6} y2={Y(feet)} />
          <line x1={X(wx) - 8} y1={Y(feet) - WALKER_PX + 18} x2={X(wx) + 8} y2={Y(feet) - WALKER_PX + 18} />
        </g>
      </g>
    </svg>
  );
}

/** The bridge from above: the crossbars across, each pair along at its own
 *  side, over and under where they cross, as they are woven. Across, the
 *  crossbars' length; along, the bridge's span; neither to the other's scale. */
export function TopView({ bridge, g }: { bridge: Bridge; g: Geometry }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = bridge.crossbars;
  const xs = g.crossbars_x_m;
  const half = xs[n + 1] + bridge.length_m * 0.08;
  const kx = (TOP_VIEW.width - 2 * TOP_VIEW.pad) / (2 * half);
  const X = (x: number) => TOP_VIEW.width / 2 + x * kx;
  const mid = TOP_VIEW.height / 2;
  const wide = TOP_VIEW.height - 2 * TOP_VIEW.pad;
  // Odd pairs on the outside, even ones inside them: the bars' lanes from the middle, px.
  const lane = (k: number) => (k % 2 === 1 ? 0.4 : 0.26) * wide;
  const bar = 6;
  const ends = (k: number): [number, number] => {
    const slope = g.sticks_slope_rad[k - 1];
    const along = (bridge.length_m / 2) * Math.cos(slope);
    return [X(g.sticks_x_m[k - 1] - along), X(g.sticks_x_m[k - 1] + along)];
  };
  const pair = (k: number, from?: number, to?: number) => {
    const [a, b] = ends(k);
    const x0 = from ?? a;
    const x1 = to ?? b;
    const colour = hue(k % 2 === 1 ? ODD_HUE : EVEN_HUE);
    return [-1, 1].map((side) => (
      <rect
        key={`${k}${side}${x0}`}
        x={x0}
        y={mid + side * lane(k) - bar / 2}
        width={x1 - x0}
        height={bar}
        rx={2}
        fill={colour}
        fillOpacity={0.85}
        stroke="var(--bg-surface)"
        strokeWidth={1}
      />
    ));
  };
  return (
    <svg
      viewBox={`0 0 ${TOP_VIEW.width} ${TOP_VIEW.height}`}
      role="img"
      aria-label={t("experiments.leonardo.top_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: n }, (_, i) => pair(i + 1))}
      {xs.map((x, j) => (
        <rect
          key={`c${j}`}
          x={X(x) - bar / 2}
          y={TOP_VIEW.pad}
          width={bar}
          height={wide}
          rx={2}
          fill="currentColor"
          fillOpacity={j === 0 || j === n + 1 ? 0.35 : 0.7}
          stroke="var(--bg-surface)"
          strokeWidth={1}
        />
      ))}
      {/* Where a pair's end lies on a crossbar, the pair is on top: drawn again over it. */}
      {xs.flatMap((x, j) =>
        [j - 1, j + 1].filter((k) => k >= 1 && k <= n).flatMap((k) => pair(k, X(x) - bar / 2 - 1, X(x) + bar / 2 + 1)),
      )}
    </svg>
  );
}
