/**
 * The drawings of the pulfrich exhibit's page: `TopView`, `FrontView`.
 *
 * Apart from `pulfrich-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pulfrich-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EYES_M, eyesSeeM, lagS, pathM, seenM, swingM, type Pulfrich, type PulfrichFigures } from "./simulate/pulfrich";
import { VIEW_FRAME } from "./stage";

/** The views: squares of this many units. The top view keeps its lowest
 *  `BAND` for the eyes, below a break: the metres between them and the
 *  pendulum are not drawn to scale, the pendulum's surroundings are. */
const VIEW = 320;
const PAD = 12;
const BAND = 70;
/** The dark glass, drawn dark in either appearance, as a glass is. */
const GLASS = "#2f343d";
export const SEEN_HUE = 0;
export const LATE_HUE = 3;

/** Where the top view draws a place `[x, z]`, and how big a metre is there. */
interface TopScale {
  px: (x: number) => number;
  py: (z: number) => number;
  k: number;
  zLow: number;
}

/**
 * The scale of the top view: the pendulum's swing and the oval the glass
 * makes on the left eye (so moving the glass from eye to eye keeps the
 * scale), with a margin, fitted into the square above the eyes' band at one
 * scale both ways. A darker glass or a faster swing makes the oval larger,
 * and the whole drawing smaller.
 */
function topScale(p: Pulfrich, shown: PulfrichFigures): TopScale {
  const margin = 0.15 * p.amplitude_m + 0.03;
  const half = p.amplitude_m + margin;
  const zLow = p.distance_m - shown.nearest_m - margin;
  const zHigh = p.distance_m + shown.farthest_m + margin;
  const region = VIEW - BAND - PAD;
  const k = Math.min((VIEW - 2 * PAD) / (2 * half), region / (zHigh - zLow));
  const bottom = VIEW - BAND;
  return { px: (x) => VIEW / 2 + k * x, py: (z) => bottom - k * (z - zLow), k, zLow };
}

/**
 * The pendulum from above: its straight path in its plane, the oval the bob
 * is seen on, the bob, where the eye behind the glass sees it, and the two
 * lines of sight to where they cross; below a break, the two eyes and the
 * glass.
 */
export function TopView({ p, t, scaleFor }: { p: Pulfrich; t: number; scaleFor: PulfrichFigures }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = topScale(p, scaleFor);
  const path = useMemo(() => pathM(p), [p]);
  const oval = path[0].map((x, i) => `${i ? "L" : "M"}${s.px(x).toFixed(2)},${s.py(path[1][i]).toFixed(2)}`).join("");
  const [left, right] = eyesSeeM(p, t);
  const [seenX, seenZ] = seenM(p, t);
  const now = swingM(p, t);
  const late = p.eye === "left" ? left : p.eye === "right" ? right : null;
  const bottom = VIEW - BAND;
  const eyeY = VIEW - 14;
  // A line of sight from an eye through its picture on the plane, drawn from
  // the region's lower edge up to the crossing, or to the plane if the lines
  // cross in front of it.
  const sight = (eyeX: number, picture: number) => {
    const at = (z: number) => eyeX + ((picture - eyeX) * z) / p.distance_m;
    const top = Math.max(seenZ, p.distance_m);
    return { x1: s.px(at(s.zLow)), y1: bottom, x2: s.px(at(top)), y2: s.py(top), entry: s.px(at(s.zLow)) };
  };
  const leftLine = sight(-EYES_M / 2, left);
  const rightLine = sight(EYES_M / 2, right);
  const eyes = [
    { side: "left" as const, x: s.px(-EYES_M / 2), line: leftLine },
    { side: "right" as const, x: s.px(EYES_M / 2), line: rightLine },
  ];
  const r = Math.max(4, Math.min(9, 0.025 * s.k));
  const zig = (y: number) =>
    Array.from({ length: 17 }, (_, i) => `${i ? "L" : "M"}${(i * VIEW) / 16},${y + (i % 2 ? 3 : -3)}`).join("");
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={tr("experiments.pulfrich.view_top")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <line
        x1={PAD}
        y1={s.py(p.distance_m)}
        x2={VIEW - PAD}
        y2={s.py(p.distance_m)}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="2 4"
      />
      <text x={PAD} y={s.py(p.distance_m) - 5} fontSize={10} fill="currentColor">
        {tr("experiments.pulfrich.top.plane")}
      </text>
      {eyes.map(({ side, line }) => (
        <line
          key={side}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke={side === p.eye ? hue(LATE_HUE) : "currentColor"}
          strokeWidth={1.2}
          strokeDasharray={side === p.eye ? "5 3" : undefined}
          strokeOpacity={0.85}
        />
      ))}
      <line
        x1={s.px(-p.amplitude_m)}
        y1={s.py(p.distance_m)}
        x2={s.px(p.amplitude_m)}
        y2={s.py(p.distance_m)}
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeOpacity={0.6}
      />
      {p.eye !== "none" && (
        <path d={`${oval}Z`} fill="none" stroke={hue(SEEN_HUE)} strokeWidth={1.5} strokeDasharray="6 4" />
      )}
      {late !== null && (
        <circle cx={s.px(late)} cy={s.py(p.distance_m)} r={r} fill="none" stroke={hue(LATE_HUE)} strokeWidth={1.5} />
      )}
      <circle cx={s.px(now)} cy={s.py(p.distance_m)} r={r} fill="currentColor" />
      <circle cx={s.px(seenX)} cy={s.py(seenZ)} r={r} fill={hue(SEEN_HUE)} />
      {/* The eyes' band: the lines of sight run on to the eyes, below a break. */}
      {eyes.map(({ side, x, line }) => (
        <line
          key={side}
          x1={x}
          y1={eyeY}
          x2={line.entry}
          y2={bottom}
          stroke={side === p.eye ? hue(LATE_HUE) : "currentColor"}
          strokeWidth={1.2}
          strokeOpacity={0.5}
        />
      ))}
      {/* The break hides where the lines' true slope gives way to the band's. */}
      <rect x={1} y={bottom + 8} width={VIEW - 2} height={22} fill="var(--bg-surface-2)" />
      <path d={zig(bottom + 12)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <path d={zig(bottom + 26)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <text x={VIEW - PAD} y={bottom + 44} fontSize={10} fill="currentColor" textAnchor="end">
        {tr("experiments.pulfrich.top.away", { distance: formatNumber(p.distance_m, 1, locale) })}
      </text>
      {eyes.map(({ side, x }) => (
        <g key={side}>
          <circle cx={x} cy={eyeY} r={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
          <text
            x={side === "left" ? x - 9 : x + 9}
            y={eyeY + 4}
            fontSize={10}
            fill="currentColor"
            textAnchor={side === "left" ? "end" : "start"}
          >
            {tr(`experiments.pulfrich.top.${side}`)}
          </text>
          {side === p.eye && (
            <rect
              x={x - 7}
              y={eyeY - 11}
              width={14}
              height={5}
              rx={1}
              fill={GLASS}
              stroke="currentColor"
              strokeWidth={0.75}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * The pendulum from the front, as the bare eye sees it: the rod from its
 * pivot, the bob, and, ringed, where the eye behind the glass sees it now.
 */
export function FrontView({ p, t }: { p: Pulfrich; t: number }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const reach = p.amplitude_m + 0.05;
  const k = Math.min((VIEW - 2 * PAD) / (2 * reach), (VIEW - 3 * PAD) / (p.length_m + 0.05));
  const pivot = { x: VIEW / 2, y: 2 * PAD };
  const bob = (x: number) => ({ x: pivot.x + k * x, y: pivot.y + k * Math.sqrt(p.length_m ** 2 - x ** 2) });
  const now = bob(swingM(p, t));
  const late = p.eye === "none" ? null : bob(swingM(p, t - lagS(p)));
  const r = Math.max(5, Math.min(12, 0.04 * k));
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={tr("experiments.pulfrich.view_front")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <line x1={pivot.x - 40} y1={pivot.y} x2={pivot.x + 40} y2={pivot.y} stroke="currentColor" strokeWidth={3} />
      <line x1={pivot.x} y1={pivot.y} x2={now.x} y2={now.y} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={now.x} cy={now.y} r={r} fill="currentColor" />
      {late && (
        <circle
          cx={late.x}
          cy={late.y}
          r={r}
          fill="none"
          stroke={hue(LATE_HUE)}
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
      )}
    </svg>
  );
}
