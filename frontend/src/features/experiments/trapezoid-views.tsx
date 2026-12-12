/**
 * The drawings of the trapezoid exhibit's page: `TrueView`, `BelievedView`, `PictureView`.
 *
 * Apart from `trapezoid-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `trapezoid-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { radians } from "./simulate/python";
import {
  believedAtRad,
  endsM,
  mullions,
  picture,
  pictureAt,
  type Trapezoid,
  type TrapezoidFigures,
} from "./simulate/trapezoid";
import { VIEW_FRAME } from "./stage";

/** The views: squares of this many units. The top views keep their lowest
 *  `BAND` for the eye, below a break: the metre or more between it and the
 *  window is not drawn to scale, the window's circle is. */
const VIEW = 320;
const PAD = 12;
const BAND = 64;
/** The tall end's colour in every view, and the believed window's. */
export const TALL_HUE = 0;
export const BELIEVED_HUE = 2;

/** Where the top views draw a place `[x, z]` from the eye: the window's circle
 *  fills the square above the band, the thread in its middle. */
function topScale(w: Trapezoid) {
  const half = w.width_m / 2;
  const k = (VIEW - BAND - 2 * PAD - 16) / (2 * half);
  const cy = (VIEW - BAND) / 2;
  return {
    k,
    cy,
    px: (x: number) => VIEW / 2 + k * x,
    py: (z: number) => cy + k * (w.distance_m - z),
  };
}

/** The band under a break, the eye in it, and the distance written beside it. */
function EyeBand({ w, entries }: { w: Trapezoid; entries: { key: string; x: number; hue?: string }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const bottom = VIEW - BAND;
  const eye = { x: VIEW / 2, y: VIEW - 16 };
  const zig = (y: number) =>
    Array.from({ length: 17 }, (_, i) => `${i ? "L" : "M"}${(i * VIEW) / 16},${y + (i % 2 ? 3 : -3)}`).join("");
  return (
    <g>
      {entries.map(({ key, x, hue }) => (
        <line
          key={key}
          x1={eye.x}
          y1={eye.y}
          x2={x}
          y2={bottom}
          stroke={hue ?? "currentColor"}
          strokeWidth={1.2}
          strokeOpacity={0.5}
        />
      ))}
      {/* The break hides where the lines' true slope gives way to the band's. */}
      <rect x={1} y={bottom + 6} width={VIEW - 2} height={20} fill="var(--bg-surface-2)" />
      <path d={zig(bottom + 10)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <path d={zig(bottom + 22)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <text x={VIEW - PAD} y={bottom + 42} fontSize={10} fill="currentColor" textAnchor="end">
        {t("experiments.trapezoid.top.away", { distance: formatNumber(w.distance_m, 2, locale) })}
      </text>
      <ellipse cx={eye.x} cy={eye.y} rx={7} ry={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={eye.x} cy={eye.y} r={2} fill="currentColor" />
      <text x={eye.x - 12} y={eye.y + 4} fontSize={10} fill="currentColor" textAnchor="end">
        {t("experiments.trapezoid.top.eye")}
      </text>
    </g>
  );
}

/** The circle the ends turn on, and the thread in its middle. */
function Circle({ w }: { w: Trapezoid }) {
  const s = topScale(w);
  return (
    <>
      <circle
        cx={VIEW / 2}
        cy={s.cy}
        r={(s.k * w.width_m) / 2}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="2 4"
      />
      <circle cx={VIEW / 2} cy={s.cy} r={2.5} fill="currentColor" />
    </>
  );
}

/** A window from above, its tall end marked: a bar from end to end. */
function Bar({ from, to, stroke, hue }: { from: [number, number]; to: [number, number]; stroke: string; hue: string }) {
  return (
    <>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={stroke} strokeWidth={6} strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r={7} fill={hue} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
    </>
  );
}

/**
 * The window from above as it is: its circle, the thread, the window with its
 * tall end marked, and the lines of sight from the eye to its two ends, to
 * scale above the break.
 */
export function TrueView({ w, turnDeg }: { w: Trapezoid; turnDeg: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = topScale(w);
  const [tall, short] = endsM(w, radians(turnDeg));
  const bottom = VIEW - BAND;
  // A line of sight from the eye at (0, 0) through an end, from the band's
  // edge up to the end.
  const sight = (end: [number, number]) => {
    const zBottom = w.distance_m - (bottom - s.cy) / s.k;
    return { x: s.px((end[0] * zBottom) / end[1]), y: bottom, to: [s.px(end[0]), s.py(end[1])] as const };
  };
  const lines = [
    { key: "short", ...sight(short), hue: undefined },
    { key: "tall", ...sight(tall), hue: hue(TALL_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.trapezoid.view_true")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <Circle w={w} />
      {lines.map((l) => (
        <line
          key={l.key}
          x1={l.x}
          y1={l.y}
          x2={l.to[0]}
          y2={l.to[1]}
          stroke={l.hue ?? "currentColor"}
          strokeWidth={1.2}
          strokeOpacity={0.7}
          strokeDasharray="4 3"
        />
      ))}
      <Bar
        from={[s.px(short[0]), s.py(short[1])]}
        to={[s.px(tall[0]), s.py(tall[1])]}
        stroke="currentColor"
        hue={hue(TALL_HUE)}
      />
      <EyeBand w={w} entries={lines.map((l) => ({ key: l.key, x: l.x, hue: l.hue }))} />
    </svg>
  );
}

/**
 * The window from above as the eye takes it: a rectangle turned to the
 * believed angle about the thread, at the window's own width, and the
 * stretch it swings over, if it swings.
 */
export function BelievedView({ w, turnDeg, shown }: { w: Trapezoid; turnDeg: number; shown: TrapezoidFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = topScale(w);
  const beta = believedAtRad(w, radians(turnDeg));
  const r = (s.k * w.width_m) / 2;
  // The tall end at angle β from pointing at the eye, which is down the drawing.
  const at = (b: number): [number, number] => [VIEW / 2 + r * Math.sin(b), s.cy + r * Math.cos(b)];
  const half = shown.swing_deg === null ? null : radians(shown.swing_deg / 2);
  const sector =
    half === null ? null : `M${VIEW / 2},${s.cy}L${at(-half).join(",")}A${r},${r} 0 0 0 ${at(half).join(",")}Z`;
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.trapezoid.view_believed")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      {sector && <path d={sector} fill={hue(BELIEVED_HUE)} fillOpacity={0.14} />}
      <Circle w={w} />
      <Bar from={at(beta + Math.PI)} to={at(beta)} stroke={hue(BELIEVED_HUE)} hue={hue(TALL_HUE)} />
      <EyeBand w={w} entries={[]} />
    </svg>
  );
}

/**
 * The window as one eye sees it: the pane's picture of it, the painted bars
 * and the middle line among its panes, the tall end's edge marked, the thread
 * above it. The scale fits the largest picture the window gives at this
 * distance, so the picture keeps its size as the window turns.
 */
export function PictureView({ w, turnDeg }: { w: Trapezoid; turnDeg: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const a = radians(turnDeg);
  const half = w.width_m / 2;
  const across = half / Math.sqrt(w.distance_m ** 2 - half ** 2);
  const up = w.tall_m / (2 * (w.distance_m - half));
  const k = Math.min((VIEW / 2 - PAD) / across, (VIEW / 2 - 2 * PAD) / up);
  const p = (x: number, y: number) => `${(VIEW / 2 + k * x).toFixed(2)},${(VIEW / 2 - k * y).toFixed(2)}`;
  const seen = picture(w, a);
  const outline = [
    p(seen.short_x, seen.short_h / 2),
    p(seen.tall_x, seen.tall_h / 2),
    p(seen.tall_x, -seen.tall_h / 2),
    p(seen.short_x, -seen.short_h / 2),
  ];
  const bars = mullions(w).map((share) => pictureAt(w, a, share));
  const [, middle] = pictureAt(w, a, 0.5);
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.trapezoid.view_picture")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <line
        x1={VIEW / 2}
        y1={0}
        x2={VIEW / 2}
        y2={VIEW / 2 - (k * middle) / 2}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <path
        d={`M${outline.join("L")}Z`}
        fill={hue(BELIEVED_HUE)}
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {bars.map(([x, h], i) => (
        <line
          key={i}
          x1={VIEW / 2 + k * x}
          y1={VIEW / 2 - (k * h) / 2}
          x2={VIEW / 2 + k * x}
          y2={VIEW / 2 + (k * h) / 2}
          stroke="currentColor"
          strokeWidth={1.2}
        />
      ))}
      <line
        x1={VIEW / 2 + k * seen.short_x}
        y1={VIEW / 2}
        x2={VIEW / 2 + k * seen.tall_x}
        y2={VIEW / 2}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <line
        x1={VIEW / 2 + k * seen.tall_x}
        y1={VIEW / 2 - (k * seen.tall_h) / 2}
        x2={VIEW / 2 + k * seen.tall_x}
        y2={VIEW / 2 + (k * seen.tall_h) / 2}
        stroke={hue(TALL_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </svg>
  );
}
