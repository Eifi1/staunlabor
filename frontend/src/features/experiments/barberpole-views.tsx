/**
 * The drawings of the page of the stripes behind a window: `WindowView`, `VelocityView`, `ThreeWindowsView`.
 *
 * Apart from `barberpole-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `barberpole-sections.tsx` the text below it. Every place and arrow drawn is the port's
 * (`simulate/barberpole.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ends, figures, lines, type BarberpoleFigures, type Setup } from "./simulate/barberpole";
import { STAGE, VIEW_FRAME } from "./stage";

/** How far the sheet has moved, cm to the right and up. */
export interface Moved {
  x: number;
  y: number;
}

const HUES = { stripes: 4, crossed: 2, ends: 1 } as const;

/** Where a window is drawn: its middle, and pixels for a centimetre. */
interface Place {
  cx: number;
  cy: number;
  scale: number;
}

/** The window's own shape, for a clip path. */
function WindowShape({ setup, place: { cx, cy, scale } }: { setup: Setup; place: Place }) {
  const [w, h] = [setup.width_cm * scale, setup.height_cm * scale];
  if (setup.window === "round") return <circle cx={cx} cy={cy} r={w / 2} />;
  return <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} />;
}

/** One set of stripes, each half as wide as they stand apart, longer than any window. */
function Stripes({
  setup,
  moved,
  place,
  second = false,
}: {
  setup: Setup;
  moved: Moved;
  place: Place;
  second?: boolean;
}) {
  const colour = useChartHue()(second ? HUES.crossed : HUES.stripes);
  const { cx, cy, scale } = place;
  const slope = (setup.slope_deg * Math.PI) / 180;
  // Across the stripes and along them, on the screen, whose y runs downwards.
  const [acrossX, acrossY] = [Math.sin(slope), second ? Math.cos(slope) : -Math.cos(slope)];
  const long = (setup.width_cm + setup.height_cm) * scale;
  return (
    <g stroke={colour} strokeWidth={(setup.period_cm / 2) * scale} strokeOpacity={second ? 0.6 : 1}>
      {lines(setup, moved.x, moved.y, second).map((off, i) => {
        const [x, y] = [cx + off * scale * acrossX, cy + off * scale * acrossY];
        return (
          <line
            key={i}
            x1={x - long * acrossY}
            y1={y + long * acrossX}
            x2={x + long * acrossY}
            y2={y - long * acrossX}
          />
        );
      })}
    </g>
  );
}

/** The printed dots stand this far apart, cm, and are this large. */
const DOTS = { apart: 4, radius: 0.4 } as const;

function Dots({ setup, moved, place: { cx, cy, scale } }: { setup: Setup; moved: Moved; place: Place }) {
  const high = setup.window === "round" ? setup.width_cm : setup.height_cm;
  const row = (length: number, by: number) => {
    const first = by - DOTS.apart * Math.floor(by / DOTS.apart);
    const count = Math.ceil(length / 2 / DOTS.apart) + 1;
    return Array.from({ length: 2 * count + 1 }, (_, i) => first + (i - count) * DOTS.apart);
  };
  const ups = row(high, moved.y);
  return (
    <g className="fill-current" stroke="var(--bg-surface-2)" strokeWidth={2}>
      {row(setup.width_cm, moved.x).flatMap((x, i) =>
        ups.map((y, k) => <circle key={`${i} ${k}`} cx={cx + x * scale} cy={cy - y * scale} r={DOTS.radius * scale} />),
      )}
    </g>
  );
}

const SCENE = { width: 640, height: 372 } as const;
const MIDDLE: Place = { cx: SCENE.width / 2, cy: SCENE.height / 2, scale: 16 };

/** The caps of a barber's pole over and under the window, for the overview's picture. */
function Caps({ setup }: { setup: Setup }) {
  const { cx, cy, scale } = MIDDLE;
  const [wide, half] = [setup.width_cm * scale + 24, (setup.height_cm * scale) / 2];
  return (
    <g className="fill-current">
      <circle cx={cx} cy={cy - half - 18} r={12} />
      {[cy - half - 14, cy + half].map((y) => (
        <rect key={y} x={cx - wide / 2} y={y} width={wide} height={14} rx={4} />
      ))}
    </g>
  );
}

/** The window and what shows through it. The screen around it has the paper's own colour and no rim, on purpose: a frame
 *  that seems to stand in front weakens the effect. */
export function WindowView({
  setup,
  moved,
  marked = false,
  pole = false,
}: {
  setup: Setup;
  moved: Moved;
  marked?: boolean;
  pole?: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const { cx, cy, scale } = MIDDLE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.barberpole.view_window")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <WindowShape setup={setup} place={MIDDLE} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Stripes setup={setup} moved={moved} place={MIDDLE} />
        {setup.pattern === "crossed" && <Stripes setup={setup} moved={moved} place={MIDDLE} second />}
        {setup.pattern === "dots" && <Dots setup={setup} moved={moved} place={MIDDLE} />}
      </g>
      {pole && <Caps setup={setup} />}
      {marked &&
        ends(setup, moved.x, moved.y).map(([x, y], i) => (
          <circle
            key={i}
            cx={cx + x * scale}
            cy={cy - y * scale}
            r={6}
            fill={hue(HUES.ends)}
            stroke="var(--bg-surface-2)"
            strokeWidth={2}
          />
        ))}
    </svg>
  );
}

function Arrowhead({ id, fill }: { id: string; fill: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4.5} markerHeight={4.5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={fill} />
    </marker>
  );
}

/** The plane of velocities: its origin, the room for the arrows, the key's rows above it. */
const PLANE = { width: 340, height: 250, x: 40, y: 220, wide: 240, high: 122, key: 15, row: 14 } as const;

/** Every velocity the stripes allow, as a line; on it the sheet's true one and the ends' mean; and the part across. */
export function VelocityView({ shown }: { shown: BarberpoleFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, wide, high } = PLANE;
  const scale = Math.min(wide / shown.slide_cm_s, high / shown.climb_cm_s);
  const tip = ({ cm_s, deg }: { cm_s: number; deg: number }) => {
    const along = (deg * Math.PI) / 180;
    return { x2: x + cm_s * Math.cos(along) * scale, y2: y - cm_s * Math.sin(along) * scale };
  };
  const word = (key: string) => t(`experiments.barberpole.plane.${key}`);
  const line = { stroke: "currentColor", strokeWidth: 1.5, strokeDasharray: "5 4" };
  const sheet = { stroke: hue(HUES.stripes), strokeWidth: 8, strokeOpacity: 0.45 };
  const mean = { stroke: hue(HUES.ends), strokeWidth: 3 };
  const across = { stroke: "currentColor", strokeWidth: 1.5 };
  const rows = [
    ["possible", line],
    ["sheet", sheet],
    ["ends", mean],
    ["across", across],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${PLANE.width} ${PLANE.height}`}
      role="img"
      aria-label={t("experiments.barberpole.view_plane")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="barberpole-mean" fill={hue(HUES.ends)} />
        <Arrowhead id="barberpole-across" fill="currentColor" />
      </defs>
      {rows.map(([key, style], i) => (
        <g key={key}>
          <line x1={12} y1={PLANE.key + PLANE.row * i} x2={36} y2={PLANE.key + PLANE.row * i} {...style} />
          <text x={42} y={PLANE.key + 3 + PLANE.row * i} fontSize={9.5} className="fill-current">
            {word(key)}
          </text>
        </g>
      ))}
      <path
        d={`M${x},${y - high - 14} V${y} H${x + wide + 30}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text x={x + 6} y={y - high - 8} fontSize={9.5} className="fill-current">
        {word("up")}
      </text>
      <text x={x + wide + 30} y={y + 14} fontSize={9.5} textAnchor="end" className="fill-current">
        {word("right")}
      </text>
      <line x1={x} y1={y} {...tip(shown.sheet)} {...sheet} />
      <line x1={x + shown.slide_cm_s * scale} y1={y} x2={x} y2={y - shown.climb_cm_s * scale} {...line} />
      <line x1={x} y1={y} {...tip(shown.ends)} {...mean} markerEnd="url(#barberpole-mean)" />
      <line x1={x} y1={y} {...tip(shown.across)} {...across} markerEnd="url(#barberpole-across)" />
    </svg>
  );
}

/** The trick's three windows over the same stripes: lying, round, standing. */
const ROW = { width: 340, height: 170, y: 72, step: 113, first: 57, scale: 5, name: 140, angle: 156 } as const;
const SHEET = { slope_deg: 45, period_cm: 3, across_cm_s: 2, way: "side", pattern: "stripes" } as const;
const THREE: readonly { key: string; setup: Setup }[] = [
  { key: "lying", setup: { ...SHEET, window: "slit", width_cm: 18, height_cm: 6 } },
  { key: "round", setup: { ...SHEET, window: "round", width_cm: 12, height_cm: 12 } },
  { key: "standing", setup: { ...SHEET, window: "slit", width_cm: 6, height_cm: 18 } },
];

/** The same stripes in three windows: from where they come in to where they leave, and that way's angle. */
export function ThreeWindowsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.height}`}
      role="img"
      aria-label={t("experiments.barberpole.view_three")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="barberpole-way" fill="currentColor" />
      </defs>
      {THREE.map(({ key, setup }, i) => {
        const place = { cx: ROW.first + ROW.step * i, cy: ROW.y, scale: ROW.scale };
        const { deg } = figures(setup).ends;
        const along = (deg * Math.PI) / 180;
        const half =
          (setup.window === "round" ? setup.width_cm : Math.hypot(setup.width_cm, setup.height_cm)) * (ROW.scale / 2);
        const [dx, dy] = [half * Math.cos(along), half * Math.sin(along)];
        const way = { x1: place.cx - dx, y1: place.cy + dy, x2: place.cx + dx, y2: place.cy - dy };
        return (
          <g key={key}>
            <clipPath id={`${clip}-${key}`}>
              <WindowShape setup={setup} place={place} />
            </clipPath>
            <g clipPath={`url(#${clip}-${key})`} opacity={0.6}>
              <Stripes setup={setup} moved={{ x: 0, y: 0 }} place={place} />
            </g>
            <line {...way} stroke="var(--bg-surface-2)" strokeWidth={6} />
            <line {...way} stroke="currentColor" strokeWidth={2.5} markerEnd="url(#barberpole-way)" />
            <text x={place.cx} y={ROW.name} fontSize={10.5} textAnchor="middle" className="fill-current">
              {t(`experiments.barberpole.three.${key}`)}
            </text>
            <text x={place.cx} y={ROW.angle} fontSize={10.5} textAnchor="middle" className="fill-current">
              {`${formatNumber(deg, 0, locale)}°`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
