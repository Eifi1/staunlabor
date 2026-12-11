/**
 * The drawings of the glass exhibit's page: `SideView`, `TopView`.
 *
 * Apart from `glass-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `glass-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { nodesRad, swing, type Glass } from "./simulate/glass";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing from above, in its own units: the rim's radius, not to scale,
 *  and how far its swing is drawn, as a share of that radius (a real rim
 *  swings some micrometres). */
const RIM = 60;
const WIDEN = 0.12;
const RIM_POINTS = 144;
/** The swing drawn slowed down to this many times a second, as a strobe lamp
 *  a little off the tone shows it; the finger goes round this many times a
 *  second, the pattern with it. */
const STROBE_HZ = 1.2;
const FINGER_HZ = 0.35;
/** How fast the drawn swing grows when the finger rubs and dies when it lifts,
 *  s: the drawing's, not computed. */
const RISE_S = 0.35;
const FALL_S = 1.2;
/** The side view, in millimetres: a stem this long under the bowl, a table
 *  under its foot. True to scale. */
const STEM_MM = 50;
const TABLE_Y = 222;
const WATER_HUE = 0;
const RIM_HUE = 3;

/** The glass from the side, true to scale: its bowl, stem and foot, the water
 *  in it and, given `onPour`, a grip on the water's surface to drag it up and
 *  down. */
export function SideView({ glass, fill, onPour }: { glass: Glass; fill: number; onPour?: (fill: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const r = glass.radius_m * 1000;
  const h = glass.height_m * 1000;
  const bottom = TABLE_Y - STEM_MM;
  const rim = bottom - h;
  // The drawing starts a little above the rim, so a short glass is not drawn
  // under an empty sky; the scale stays a millimetre a unit.
  const top = rim - 16;
  const round = Math.min(0.8 * r, 0.6 * h);
  const bowl = `M ${-r} ${rim} L ${-r} ${bottom - round} A ${r} ${round} 0 0 0 ${r} ${bottom - round} L ${r} ${rim}`;
  const surface = bottom - fill * h;
  const foot = Math.max(25, 0.8 * r);
  const clip = useId();
  const pour = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (p && onPour) onPour(Math.min(1, Math.max(0, (bottom - p[1]) / h)));
  };
  return (
    <svg
      ref={svg}
      viewBox={`-75 ${top} 150 ${TABLE_Y + 8 - top}`}
      role={onPour ? "group" : "img"}
      aria-label={t("experiments.glass.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPour ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) pour(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      <defs>
        <clipPath id={clip}>
          <path d={`${bowl} Z`} />
        </clipPath>
      </defs>
      <line x1={-75} y1={TABLE_Y} x2={75} y2={TABLE_Y} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M ${-foot} ${TABLE_Y} Q 0 ${TABLE_Y - 9} ${foot} ${TABLE_Y} Z`}
        className="fill-current"
        fillOpacity={0.3}
      />
      <rect x={-2.5} y={bottom} width={5} height={STEM_MM - 4} className="fill-current" fillOpacity={0.3} />
      {fill > 0 && (
        <rect
          x={-r}
          y={surface}
          width={2 * r}
          height={bottom - surface + 1}
          fill={hue(WATER_HUE)}
          fillOpacity={0.35}
          clipPath={`url(#${clip})`}
        />
      )}
      <path d={bowl} fill="none" stroke="currentColor" strokeWidth={glass.wall_m * 1000} />
      <g
        ref={onPour ? holdTouch : undefined}
        className={onPour ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onPour) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          pour(e);
        }}
      >
        <line
          x1={-r}
          y1={surface}
          x2={r + 10}
          y2={surface}
          stroke={hue(WATER_HUE)}
          strokeWidth={1.5}
          strokeDasharray={fill > 0 ? undefined : "3 3"}
        />
        {onPour && <circle cx={r + 14} cy={surface} r={5} fill={hue(WATER_HUE)} />}
        {/* A larger target than the grip, for a finger. */}
        {onPour && <rect x={-r} y={surface - 12} width={2 * r + 34} height={24} fill="transparent" />}
      </g>
      <text x={-72} y={top + 10} fontSize={8} className="fill-current text-secondary">
        {`h = ${formatNumber(fill * glass.height_m * 100, 1, locale)} cm`}
      </text>
    </svg>
  );
}

/** The rim from above, not to scale: at rest dashed, swinging in its four
 *  lobes (widened, slowed down), the finger and the four still places with
 *  it, and on the water the ripples where the rim swings. The drawing's own
 *  clock turns here, so a frame redraws only this view. */
export function TopView({
  fill,
  rubbing,
  running,
  preview,
}: {
  fill: number;
  rubbing: boolean;
  running: boolean;
  preview: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = useId();
  const [state, setState] = useState(() => ({ phase: 0, finger: -Math.PI / 2, amp: preview ? 1 : 0 }));
  useFrameLoop(running, (dt) =>
    setState((s) => {
      const target = rubbing ? 1 : 0;
      const pace = rubbing ? RISE_S : FALL_S;
      return {
        phase: (s.phase + 2 * Math.PI * STROBE_HZ * dt) % (2 * Math.PI),
        finger: rubbing ? (s.finger + 2 * Math.PI * FINGER_HZ * dt) % (2 * Math.PI) : s.finger,
        amp: target + (s.amp - target) * Math.exp(-dt / pace),
      };
    }),
  );
  const { phase, finger, amp } = state;
  const breath = amp * Math.cos(phase);
  const outline = Array.from({ length: RIM_POINTS }, (_, k) => {
    const a = (2 * Math.PI * k) / RIM_POINTS;
    const radius = RIM * (1 + WIDEN * breath * swing(a, finger));
    return `${radius * Math.cos(a)},${radius * Math.sin(a)}`;
  }).join(" ");
  // The ripples: where the wall swings, the stronger the higher the water
  // stands, the wall's swing growing towards the rim.
  const ripple = amp * fill * fill;
  const drift = phase / (2 * Math.PI);
  const loud = nodesRad(finger).map((node) => node + Math.PI / 4);
  return (
    <svg
      viewBox="-80 -80 160 160"
      role="img"
      aria-label={t("experiments.glass.view_top")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={water}>
          <circle r={RIM - 2} />
        </clipPath>
      </defs>
      {fill > 0 && <circle r={RIM - 2} fill={hue(WATER_HUE)} fillOpacity={0.2 + 0.2 * fill} />}
      {ripple > 0.02 && (
        <g clipPath={`url(#${water})`} fill="none" stroke={hue(WATER_HUE)} strokeWidth={1.5}>
          {loud.flatMap((a) =>
            [0, 1, 2].map((j) => {
              const reach = 6 + 9 * ((j + drift) % 3);
              return (
                <circle
                  key={`${a}-${j}`}
                  cx={RIM * Math.cos(a)}
                  cy={RIM * Math.sin(a)}
                  r={reach}
                  strokeOpacity={Math.min(1, ripple) * (1 - reach / 34)}
                />
              );
            }),
          )}
        </g>
      )}
      <circle r={RIM} fill="none" stroke="currentColor" strokeDasharray="3 4" strokeWidth={1} />
      <polygon points={outline} fill="none" stroke={hue(RIM_HUE)} strokeWidth={3} strokeLinejoin="round" />
      {nodesRad(finger).map((a) => (
        <line
          key={a}
          x1={(RIM - 7) * Math.cos(a)}
          y1={(RIM - 7) * Math.sin(a)}
          x2={(RIM + 7) * Math.cos(a)}
          y2={(RIM + 7) * Math.sin(a)}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      {rubbing && (
        <circle
          cx={(RIM + 9) * Math.cos(finger)}
          cy={(RIM + 9) * Math.sin(finger)}
          r={6}
          className="fill-current text-brand"
        />
      )}
    </svg>
  );
}
