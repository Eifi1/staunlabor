/**
 * The drawings of the waterwheel exhibit's page: `WheelView`, `ButterflyView`.
 *
 * Apart from `waterwheel-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `waterwheel-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { cupLevel, steadyX, type WaterWheel } from "./simulate/waterwheel";
import { VIEW_FRAME } from "./stage";

/** Cups round the rim. */
const CUPS = 8;

const WATER_HUE = 0;
export const WHEEL_HUE = 2;

/** Turns a minute from radians a second. */
export const RPM = 60 / (2 * Math.PI);

/** The tap's lever: its pivot on the tap, its length, and the tap's range,
 *  shut (lever down) to the slider's 40 (lever across). */
const LEVER = { x: 0.14, y: -1.49, length: 0.28, most: 40 };
/** The brake's knob on a dial round the axle, from the slider's 4 at the lower
 *  right to its 20 at the lower left: the brake is the axle's friction. */
const DIAL = { radius: 0.3, from: 30, to: 150, least: 4, most: 20 };
const TO_DEG = 180 / Math.PI;

type Grip = "tap" | "brake";

/**
 * The wheel, drawn. Given `onDraft`, the tap's lever and the brake's knob can
 * be turned by mouse or finger (Marcel, 2026-11-20: the exhibits "ähnlich
 * interaktiv" as the cradle): the wheel runs on while they turn, and starts
 * again from rest with the new tap and brake once they are let go, as the
 * sliders start it.
 */
export function WheelView({
  w,
  angle,
  y,
  z,
  onDraft,
  onCommit,
}: {
  w: WaterWheel;
  angle: number;
  y: number;
  z: number;
  onDraft?: (next: { rho: number; sigma: number }) => void;
  onCommit?: (next: { rho: number; sigma: number }) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  // Which control the pointer holds: a ref for the handlers, which a move can
  // reach before React has drawn the hold; the state for the cursor.
  const [grip, setGrip] = useState<Grip | null>(null);
  const gripped = useRef<Grip | null>(null);
  const last = useRef<{ rho: number; sigma: number } | null>(null);
  // The pointer in the drawing's units. The view box is not the box's shape,
  // so the browser's own matrix maps it; a page without one (a test) has the
  // box stand for the view box.
  const at = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? { x: p[0], y: p[1] } : null;
  };
  const turn = (svg: SVGSVGElement, clientX: number, clientY: number, which: Grip) => {
    const p = at(svg, clientX, clientY);
    if (!p) return;
    const half = (v: number) => Math.round(v * 2) / 2;
    const next = { rho: w.rho, sigma: w.sigma };
    if (which === "tap") {
      const deg = Math.min(90, Math.max(0, Math.atan2(p.x - LEVER.x, p.y - LEVER.y) * TO_DEG));
      next.rho = half((deg / 90) * LEVER.most);
    } else {
      const deg = Math.min(DIAL.to, Math.max(DIAL.from, Math.atan2(p.y, p.x) * TO_DEG));
      next.sigma = half(DIAL.least + ((deg - DIAL.from) / (DIAL.to - DIAL.from)) * (DIAL.most - DIAL.least));
    }
    last.current = next;
    onDraft?.(next);
  };
  const release = () => {
    if (gripped.current === null) return;
    gripped.current = null;
    setGrip(null);
    if (last.current) onCommit?.(last.current);
  };
  const take = (which: Grip, e: PointerEvent<SVGCircleElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onDraft || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    gripped.current = which;
    setGrip(which);
    turn(svg, e.clientX, e.clientY, which);
  };
  const lever = (w.rho / LEVER.most) * (Math.PI / 2);
  const leverEnd = { x: LEVER.x + LEVER.length * Math.sin(lever), y: LEVER.y + LEVER.length * Math.cos(lever) };
  const knob = (DIAL.from + ((w.sigma - DIAL.least) / (DIAL.most - DIAL.least)) * (DIAL.to - DIAL.from)) / TO_DEG;
  const knobAt = { x: DIAL.radius * Math.cos(knob), y: DIAL.radius * Math.sin(knob) };
  const water = hue(WATER_HUE);
  const wheel = hue(WHEEL_HUE);
  const R = 1;
  const cup = 0.22;
  const stream = Math.min(0.08, 0.01 + w.rho * 0.002);
  return (
    <svg
      viewBox="-1.45 -1.55 2.9 3"
      role="img"
      aria-label={t("experiments.waterwheel.views.wheel")}
      className={`aspect-square ${VIEW_FRAME} ${onDraft ? "select-none" : ""} ${grip ? "cursor-grabbing" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (gripped.current) turn(e.currentTarget, e.clientX, e.clientY, gripped.current);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {/* The tap, and the water falling into the top. */}
      <rect x={-0.12} y={-1.55} width={0.24} height={0.12} className="fill-current" opacity={0.6} />
      {w.rho > 0 && <rect x={-stream / 2} y={-1.43} width={stream} height={0.3} fill={water} opacity={0.7} />}
      <circle r={R} fill="none" stroke={wheel} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <circle r={0.05} className="fill-current text-primary" />
      {Array.from({ length: CUPS }, (_, k) => {
        // θ from the top, clockwise as the wheel turns positive.
        const theta = angle + (2 * Math.PI * k) / CUPS;
        const cx = R * Math.sin(theta);
        const cy = -R * Math.cos(theta);
        const level = cupLevel(w, y, z, theta);
        return (
          <g key={k}>
            <line
              x1={0}
              y1={0}
              x2={cx}
              y2={cy}
              stroke={wheel}
              opacity={0.4}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            {/* The cups hang upright, whatever the wheel's turn. */}
            <rect
              x={cx - cup / 2}
              y={cy - cup / 2}
              width={cup}
              height={cup}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x={cx - cup / 2}
              y={cy + cup / 2 - cup * level}
              width={cup}
              height={cup * level}
              fill={water}
              opacity={0.75}
            />
          </g>
        );
      })}
      {onDraft && (
        <>
          {/* The brake's dial round the axle, and its knob. */}
          <path
            d={`M ${DIAL.radius * Math.cos(DIAL.from / TO_DEG)} ${DIAL.radius * Math.sin(DIAL.from / TO_DEG)} A ${DIAL.radius} ${DIAL.radius} 0 0 1 ${DIAL.radius * Math.cos(DIAL.to / TO_DEG)} ${DIAL.radius * Math.sin(DIAL.to / TO_DEG)}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            opacity={0.5}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={knobAt.x}
            cy={knobAt.y}
            r={0.07}
            className={`fill-current text-primary ${grip ? "" : "cursor-grab"}`}
            ref={holdTouch}
            onPointerDown={(e) => take("brake", e)}
          />
          {/* The tap's lever. */}
          <line
            x1={LEVER.x}
            y1={LEVER.y}
            x2={leverEnd.x}
            y2={leverEnd.y}
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={leverEnd.x}
            cy={leverEnd.y}
            r={0.07}
            className={`fill-current text-primary ${grip ? "" : "cursor-grab"}`}
            ref={holdTouch}
            onPointerDown={(e) => take("tap", e)}
          />
        </>
      )}
    </svg>
  );
}

/** The step between the rate axis's ticks: 1, 2 or 5 times a power of ten,
 *  so that one to three ticks stand on each side of the middle. */
function tickStep(reach: number): number {
  const power = 10 ** Math.floor(Math.log10(reach));
  return [1, 2, 5, 10].map((m) => m * power).find((step) => reach / step <= 3) ?? reach;
}

/**
 * Lorenz's butterfly: the wheel's rate across (x, right of the middle
 * clockwise), how its water is spread up (z: low, the top cups the fuller;
 * high, the lower ones). With `axes` (Marcel, 2026-12-01: "schaltbar … um nur
 * den Schmetterling zu sehen") a line where the wheel turns back, ticks in
 * turns a minute, the words for both directions, and rings where it would turn
 * steadily. The trail's view box follows ρ and fits the square unevenly, so
 * the axes are drawn over it on a square of their own, placed by the same
 * fit, and their words are the page's text, not the drawing's.
 */
export function ButterflyView({ trail, w, axes }: { trail: Array<[number, number]>; w: WaterWheel; axes: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const spread = Math.max(10, Math.sqrt(Math.max(w.rho, 1)) * 4);
  const top = Math.max(20, w.rho * 1.9);
  const last = trail[trail.length - 1];
  // Where the trail's box lands in the square (the SVG's own "meet" fit), in percent.
  const wide = 2 * spread;
  const high = top * 1.05;
  const fx = wide / Math.max(wide, high);
  const fy = high / Math.max(wide, high);
  const px = (x: number) => 100 * ((1 - fx) / 2 + (fx * (x + spread)) / wide);
  const py = (z: number) => 100 * ((1 - fy) / 2 + (fy * (top - z)) / high);
  const perX = w.leak_per_s * RPM;
  const step = tickStep(spread * perX);
  const ticks = [-3, -2, -1, 0, 1, 2, 3].map((n) => n * step).filter((rpm) => Math.abs(rpm / perX) <= spread * 0.95);
  const steady = steadyX(w);
  const label = "pointer-events-none absolute text-caption text-muted";
  return (
    <div className="space-y-1">
      <div className="relative">
        <svg
          viewBox={`${-spread} ${-top} ${wide} ${high}`}
          role="img"
          aria-label={t("experiments.waterwheel.views.butterfly")}
          className={`aspect-square ${VIEW_FRAME}`}
        >
          <polyline
            points={trail.map(([x, z]) => `${x},${-z}`).join(" ")}
            fill="none"
            stroke={hue(WHEEL_HUE)}
            opacity={0.6}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          {last && <circle cx={last[0]} cy={-last[1]} r={spread * 0.03} className="fill-current text-primary" />}
        </svg>
        {axes && (
          <>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
              data-testid="butterfly-axes"
              className="pointer-events-none absolute inset-0 h-full w-full text-muted"
            >
              <line
                x1={px(0)}
                x2={px(0)}
                y1={py(top)}
                y2={py(0)}
                className="stroke-current"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={px(-spread)}
                x2={px(spread)}
                y1={py(0)}
                y2={py(0)}
                className="stroke-current"
                vectorEffect="non-scaling-stroke"
              />
              {ticks.map((rpm) => (
                <line
                  key={rpm}
                  x1={px(rpm / perX)}
                  x2={px(rpm / perX)}
                  y1={py(0) - 1.5}
                  y2={py(0)}
                  className="stroke-current"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {steady !== null &&
                [steady, -steady].map((x) => (
                  <ellipse
                    key={x}
                    cx={px(x)}
                    cy={py(w.rho - 1)}
                    rx={2.2}
                    ry={2.2}
                    fill="none"
                    className="stroke-current"
                    strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
            </svg>
            <span className={`${label} left-2 top-1`}>↑ {t("experiments.waterwheel.views.axes_low")}</span>
            {/* Just above the rate axis, which lies near the box's foot. */}
            <span className={`${label} left-2`} style={{ top: `calc(${py(0)}% - 1.5rem)` }}>
              ↓ {t("experiments.waterwheel.views.axes_high")}
            </span>
          </>
        )}
      </div>
      {axes && (
        <>
          <div className="relative h-4" aria-hidden>
            {ticks.map((rpm) => (
              <span
                key={rpm}
                className="absolute -translate-x-1/2 font-mono text-caption text-muted"
                style={{ left: `${px(rpm / perX)}%` }}
              >
                {formatNumber(rpm, 0, locale)}
              </span>
            ))}
          </div>
          <div className="flex justify-between gap-2 text-caption text-muted">
            <span>← {t("experiments.waterwheel.views.axes_ccw")}</span>
            <span>{t("experiments.waterwheel.play.rpm")}</span>
            <span>{t("experiments.waterwheel.views.axes_cw")} →</span>
          </div>
          {steady !== null && (
            <p className="text-caption text-muted">○ {t("experiments.waterwheel.views.axes_steady")}</p>
          )}
        </>
      )}
    </div>
  );
}
