/**
 * The drawings of the pattern's page: `PatternView` (the page of dots, alone or compared with its slid copy),
 * `GazeView` (the lines of sight from above), `DrawingView` (the visitor's own figure) and `DepthChart`.
 *
 * Apart from `magiceye-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `magiceye-sections.tsx` the text below it. Every dot and every depth is the port's
 * (`simulate/magiceye.ts`).
 */

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COLUMNS, depthMm, HEIGHT, ROWS, STRIP, WIDTH, type MagiceyeFigures, type Setup } from "./simulate/magiceye";
import { STAGE, VIEW_FRAME } from "./stage";

/** The picture's print, the same in both appearances: four inks, the margin that carries the marks, and the
 *  compared copy's two tones. Each dot is drawn as two by two, so that a sharp screen has something to show. */
type Ink = readonly [number, number, number];
const INKS: readonly Ink[] = [
  [31, 59, 77],
  [63, 127, 140],
  [224, 164, 88],
  [244, 234, 213],
];
const PAPER: Ink = [244, 234, 213];
const DARK: Ink = [18, 28, 36];
const MATCH: Ink = [120, 220, 140];
const MARGIN = 24;
const SHARP = 2;
/** The marks' radius, in dots. */
const MARK = 5;

const BACK_HUE = 2;
const FIGURE_HUE = 4;

/** The ink of a place on the page: the margin with its two marks a strip apart, then the pattern or, slid by
 *  `slid`, whether a dot and its like agree, drawn halfway between the two. */
function inkAt(rows: readonly number[][], slid: number | null, x: number, y: number): Ink {
  if (y < MARGIN) {
    const off = Math.min(Math.abs(x + 0.5 - (WIDTH - STRIP) / 2), Math.abs(x + 0.5 - (WIDTH + STRIP) / 2));
    return Math.hypot(off, y + 0.5 - MARGIN / 2) <= MARK ? INKS[0] : PAPER;
  }
  const row = rows[y - MARGIN];
  if (slid === null) return INKS[row[x]];
  const right = x + STRIP / 2;
  return right >= STRIP && right < WIDTH && row[right] === row[right - slid] ? MATCH : DARK;
}

/** The page of dots with its two marks above; with `slid`, where it agrees with its own copy. */
export function PatternView({ rows, slid }: { rows: readonly number[][]; slid: number | null }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const wide = WIDTH * SHARP;
    const image = ctx.createImageData(wide, (HEIGHT + MARGIN) * SHARP);
    for (let y = 0; y < HEIGHT + MARGIN; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) {
        const ink = inkAt(rows, slid, x, y);
        for (let k = 0; k < SHARP * SHARP; k += 1) {
          const at = 4 * ((y * SHARP + Math.floor(k / SHARP)) * wide + x * SHARP + (k % SHARP));
          image.data[at] = ink[0];
          image.data[at + 1] = ink[1];
          image.data[at + 2] = ink[2];
          image.data[at + 3] = 255;
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [rows, slid]);
  return (
    <canvas
      ref={canvas}
      width={WIDTH * SHARP}
      height={(HEIGHT + MARGIN) * SHARP}
      role="img"
      aria-label={t(`experiments.magiceye.${slid === null ? "view_pattern" : "view_copy"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** The view from above in its own units: the eyes' place, the drawing's right end, units a millimetre across. */
const TOP = { width: 420, height: 190, eyes: 30, right: 404, middle: 95, perMm: 1.5 } as const;
/** So far behind the page, in page distances, the drawing reaches at most. */
const REACH = 3;

/** Two lines of sight through two dots `repeat` apart, whole up to the page and dashed behind it, and the place
 *  where they meet. */
function Sight({
  setup,
  repeat,
  depth,
  span,
  colour,
  half,
}: {
  setup: Setup;
  repeat: number;
  depth: number | null;
  span: number;
  colour: string;
  /** Half the length of the plane drawn at the meeting point. */
  half: number;
}) {
  const crossed = setup.gaze === "crossed";
  const x = (mm: number) => TOP.eyes + (mm / span) * (TOP.right - TOP.eyes);
  const y = (mm: number) => TOP.middle + mm * TOP.perMm;
  // Crossed, each eye looks at the dot on the other side.
  const dot = (crossed ? -repeat : repeat) / 2;
  const meet = depth === null ? null : setup.distance_mm + (crossed ? -depth : depth);
  const seen = meet !== null && meet <= span;
  const end = crossed ? setup.distance_mm : seen ? meet : span;
  const across = (from: number) => setup.eye_mm / 2 + ((dot - setup.eye_mm / 2) * from) / setup.distance_mm;
  return (
    <g stroke={colour} fill="none">
      {[-1, 1].map((side) => (
        <g key={side}>
          <line x1={x(0)} y1={y((side * setup.eye_mm) / 2)} x2={x(setup.distance_mm)} y2={y(side * dot)} />
          {!crossed && (
            <line
              x1={x(setup.distance_mm)}
              y1={y(side * dot)}
              x2={x(end)}
              y2={y(side * across(end))}
              strokeDasharray="4 3"
            />
          )}
          <circle cx={x(setup.distance_mm)} cy={y(side * dot)} r={3} fill={colour} />
        </g>
      ))}
      {seen && <line x1={x(meet)} y1={TOP.middle - half} x2={x(meet)} y2={TOP.middle + half} strokeWidth={3} />}
      {seen && <circle cx={x(meet)} cy={TOP.middle} r={4} fill={colour} />}
    </g>
  );
}

/**
 * From above, on the left the two eyes, then the page: the lines of sight through two neighbouring dots of the
 * background and of the figure's highest part, and where they meet. Across, the drawing is not to the same scale
 * as in depth; where lines meet far away, they run off its right edge.
 */
export function GazeView({ setup, shown }: { setup: Setup; shown: MagiceyeFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.magiceye.gaze.${key}`);
  const behind = Math.min(REACH, (shown.back_mm ?? Infinity) / setup.distance_mm);
  const span = setup.distance_mm * (setup.gaze === "crossed" ? 1.08 : 1 + behind);
  const page = TOP.eyes + (setup.distance_mm / span) * (TOP.right - TOP.eyes);
  const eye = (setup.eye_mm / 2) * TOP.perMm;
  return (
    <svg
      viewBox={`0 0 ${TOP.width} ${TOP.height}`}
      role="img"
      aria-label={t("experiments.magiceye.view_gaze")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={page} y1={20} x2={page} y2={TOP.height - 20} stroke="currentColor" strokeWidth={2} />
      <Sight
        setup={setup}
        repeat={setup.repeat_mm}
        depth={shown.back_mm}
        span={span}
        colour={hue(BACK_HUE)}
        half={62}
      />
      {!shown.flat && (
        <Sight
          setup={setup}
          repeat={shown.near_mm}
          depth={shown.figure_mm}
          span={span}
          colour={hue(FIGURE_HUE)}
          half={24}
        />
      )}
      {[-1, 1].map((side) => (
        <circle key={side} cx={TOP.eyes - 7} cy={TOP.middle + side * eye} r={7} className="fill-current" />
      ))}
      <g fontSize={12} className="fill-current">
        <text x={6} y={TOP.middle - eye - 14}>
          {w("left")}
        </text>
        <text x={6} y={TOP.middle + eye + 22}>
          {w("right")}
        </text>
        <text x={Math.min(page, TOP.width - 40)} y={14} textAnchor="middle">
          {w("page")}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a drawing: a spot of its colour and its words. */
function Key({ colour, text }: { colour: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-2.5 rounded-full" style={{ background: colour }} />
      {text}
    </span>
  );
}

/** Whose colour is whose under the view from above. */
export function GazeKeys({ flat }: { flat: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <span className="flex flex-wrap justify-center gap-x-4">
      <Key colour={hue(BACK_HUE)} text={t("experiments.magiceye.gaze.back")} />
      {!flat && <Key colour={hue(FIGURE_HUE)} text={t("experiments.magiceye.gaze.figure")} />}
    </span>
  );
}

/** The drawing's cell lines, one unit a cell. */
const LINES = [
  ...Array.from({ length: COLUMNS - 1 }, (_, i) => `M${i + 1} 0V${ROWS}`),
  ...Array.from({ length: ROWS - 1 }, (_, i) => `M0 ${i + 1}H${COLUMNS}`),
].join("");

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The next height of a cell: flat, half as high, as high as it goes, flat again. */
const raised = (height: string) => String((Number(height) + 1) % 3);

/**
 * The visitor's own figure: a click or a tap takes a cell to its next height, a mouse dragged with its button
 * down gives every cell on its way the first one's new height; with the keyboard the arrows move a frame and the
 * space bar or Enter raises the cell in it. A swipe on a phone still scrolls the page.
 */
export function DrawingView({ cells, onChange }: { cells: string; onChange: (cells: string) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  // The height a drag paints, from its first cell; null while no button drags.
  const brush = useRef<string | null>(null);
  const [frame, setFrame] = useState<number | null>(null);
  const cellAt = (e: MouseEvent): number | null => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p) return null;
    const [x, y] = [Math.floor(p[0]), Math.floor(p[1])];
    return x >= 0 && x < COLUMNS && y >= 0 && y < ROWS ? y * COLUMNS + x : null;
  };
  const put = (at: number, height: string) => {
    if (cells[at] !== height) onChange(cells.slice(0, at) + height + cells.slice(at + 1));
  };
  const click = (e: MouseEvent<SVGSVGElement>) => {
    // A mouse has painted its cell as it went down.
    if (brush.current !== null) {
      brush.current = null;
      return;
    }
    const at = cellAt(e);
    if (at !== null) put(at, raised(cells[at]));
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    brush.current = null;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const at = cellAt(e);
    if (at === null) return;
    brush.current = raised(cells[at]);
    put(at, brush.current);
  };
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.buttons !== 1 || brush.current === null) return;
    const at = cellAt(e);
    if (at !== null) put(at, brush.current);
  };
  const press = (e: KeyboardEvent<SVGSVGElement>) => {
    const at = frame ?? 0;
    const way = ARROWS[e.key];
    if (way) {
      const x = Math.min(COLUMNS - 1, Math.max(0, (at % COLUMNS) + way[0]));
      const y = Math.min(ROWS - 1, Math.max(0, Math.floor(at / COLUMNS) + way[1]));
      setFrame(y * COLUMNS + x);
    } else if (e.key === " " || e.key === "Enter") put(at, raised(cells[at]));
    else return;
    e.preventDefault();
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${COLUMNS} ${ROWS}`}
      role="group"
      tabIndex={0}
      aria-label={t("experiments.magiceye.view_drawing")}
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-crosshair select-none`}
      onClick={click}
      onPointerDown={down}
      onPointerMove={drag}
      onKeyDown={press}
      onFocus={() => setFrame((was) => was ?? 0)}
      onBlur={() => setFrame(null)}
    >
      {[...cells].map((height, at) =>
        height === "0" ? null : (
          <rect
            key={at}
            x={at % COLUMNS}
            y={Math.floor(at / COLUMNS)}
            width={1}
            height={1}
            fill={hue(FIGURE_HUE)}
            fillOpacity={height === "1" ? 0.45 : 1}
          />
        ),
      )}
      <path d={LINES} stroke="currentColor" strokeOpacity={0.25} strokeWidth={0.03} fill="none" />
      {frame !== null && (
        <rect
          x={(frame % COLUMNS) + 0.05}
          y={Math.floor(frame / COLUMNS) + 0.05}
          width={0.9}
          height={0.9}
          fill="none"
          stroke="currentColor"
          strokeWidth={0.1}
        />
      )}
    </svg>
  );
}

/** The chart in its own units, and how far it reaches behind and before the page, in page distances. */
const CHART = { width: 340, height: 194, left: 40, right: 328, top: 24, base: 162, behind: 2.4, before: 0.6 } as const;

/**
 * How far from the page a thing seems, over the pattern's repeat, up to the eyes' own distance: behind the page
 * (up) with the gaze behind it, before it (down) with crossed eyes; the background's and the figure's repeat on both.
 */
export function DepthChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.magiceye.chart.${key}`);
  const { left, right, top, base, behind, before } = CHART;
  const { distance_mm: far, eye_mm: eye } = setup;
  const x = (mm: number) => left + (mm / eye) * (right - left);
  const y = (parts: number) => top + ((behind - parts) / (behind + before)) * (base - top);
  const parts = (gaze: Setup["gaze"], mm: number) => {
    const depth = depthMm({ ...setup, gaze }, mm) ?? Infinity;
    return (gaze === "crossed" ? -depth : depth) / far;
  };
  const curve = (gaze: Setup["gaze"]) =>
    Array.from({ length: 101 }, (_, i) => (i * eye) / 100)
      .map((mm) => [mm, parts(gaze, mm)] as const)
      .filter(([, p]) => p <= behind)
      .map(([mm, p]) => `${x(mm).toFixed(1)},${y(p).toFixed(1)}`)
      .join(" ");
  const near = (setup.repeat_mm * (STRIP - setup.raise_dots)) / STRIP;
  const spots = [
    { mm: setup.repeat_mm, colour: hue(BACK_HUE) },
    { mm: near, colour: hue(FIGURE_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.magiceye.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeWidth={1.5} />
      <polyline points={curve("behind")} fill="none" stroke="currentColor" strokeWidth={2} />
      <polyline points={curve("crossed")} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      {spots.flatMap(({ mm, colour }) =>
        (["behind", "crossed"] as const).map((gaze) => (
          <circle key={`${gaze}${mm}`} cx={x(mm)} cy={y(parts(gaze, mm))} r={4.5} fill={colour} />
        )),
      )}
      <g fontSize={10} className="fill-current">
        {[2, 1, 0, -0.5].map((p) => (
          <text key={p} x={left - 4} y={y(p) + 3} textAnchor="end">
            {formatNumber((p * far) / 10, 0, locale)}
          </text>
        ))}
        {[0, 0.5, 1].map((p) => (
          <text key={p} x={x(p * eye)} y={base + 12} textAnchor={p === 1 ? "end" : "middle"}>
            {formatNumber(p * eye, p === 0.5 ? 1 : 0, locale)}
          </text>
        ))}
        <text x={4} y={13}>
          {w("up")}
        </text>
        <text x={right} y={base + 26} textAnchor="end">
          {w("along")}
        </text>
      </g>
    </svg>
  );
}
