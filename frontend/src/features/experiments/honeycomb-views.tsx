/**
 * The drawings of the honeycomb's page: `CombView`, `BottomView`, `WallBars`, `TrickChart`.
 *
 * Apart from `honeycomb-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `honeycomb-sections.tsx` the text below
 * it. Every length drawn is the port's (`simulate/honeycomb.ts`), to scale.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELL_MM2, figures, SIDE_MM, slantMm, uprightMm, type Comb, type HoneycombFigures } from "./simulate/honeycomb";
import { STAGE, VIEW_FRAME } from "./stage";

const HONEY_HUE = 1;
const MARK_HUE = 0;
const SAVED_HUE = 2;

/** The comb's window: pixels a millimetre, its half sizes in millimetres, the strip of words under it. */
const COMB = { scale: 12, halfWidth: 23.3, halfHeight: 11.2, strip: 34 };
const WIDE = 2 * COMB.halfWidth * COMB.scale;
const HIGH = 2 * COMB.halfHeight * COMB.scale;

type Point = readonly [number, number];

/** What is drawn of a comb, as paths in millimetres round the marked cell's middle. */
interface Drawn {
  cells: string;
  marked: string;
  /** The walls the marked cell pays for: its share of those it has in common. */
  paid: string;
}

const line = (points: readonly Point[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(3)},${y.toFixed(3)}`);
const closed = (points: readonly Point[]) => `${line(points).join("")}Z`;
const open = (points: readonly Point[]) => line(points).join("");

/** Every place of a grid of rows that reaches past the window, the marked cell at (0, 0). */
function places(across: number, down: number, shift: number): Point[] {
  const rows = Math.ceil(COMB.halfHeight / down) + 1;
  const columns = Math.ceil(COMB.halfWidth / across) + 1;
  const out: Point[] = [];
  for (let j = -rows; j <= rows; j++) {
    for (let i = -columns; i <= columns; i++) out.push([(i + (j % 2 ? shift : 0)) * across, j * down]);
  }
  return out;
}

function family(w: number, r: number, shift: number): Drawn {
  const h = uprightMm(w, r) / 2;
  const cell = (x: number, y: number): Point[] => [
    [x + w / 2, y + h],
    [x, y + h + r],
    [x - w / 2, y + h],
    [x - w / 2, y - h],
    [x, y - h - r],
    [x + w / 2, y - h],
  ];
  const own = cell(0, 0);
  return {
    cells: places(w, 2 * h + r, shift)
      .map(([x, y]) => closed(cell(x, y)))
      .join(""),
    marked: closed(own),
    paid: open([own[3], own[4], own[5], own[0]]),
  };
}

function triangles(): Drawn {
  const a = Math.sqrt((4 * CELL_MM2) / Math.sqrt(3));
  const up = (a * Math.sqrt(3)) / 2;
  const cell = (x: number, y: number): Point[] => [
    [x - a / 2, y + up / 3],
    [x + a / 2, y + up / 3],
    [x, y - (2 * up) / 3],
  ];
  const own = cell(0, 0);
  const middle = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  return {
    // The triangles standing up draw every wall; the ones between them stand on their points.
    cells: places(a, up, 0.5)
      .map(([x, y]) => closed(cell(x, y)))
      .join(""),
    marked: closed(own),
    paid: own.map((p, i) => open([p, middle(p, own[(i + 1) % 3])])).join(""),
  };
}

function rounds(): Drawn {
  const r = Math.sqrt(CELL_MM2 / Math.PI);
  const cell = (x: number, y: number) =>
    `M${(x - r).toFixed(3)},${y.toFixed(3)}a${r.toFixed(3)},${r.toFixed(3)} 0 1 0 ${(2 * r).toFixed(3)},0a${r.toFixed(3)},${r.toFixed(3)} 0 1 0 ${(-2 * r).toFixed(3)},0Z`;
  return {
    cells: places(2 * r, r * Math.sqrt(3), 0.5)
      .map(([x, y]) => cell(x, y))
      .join(""),
    marked: cell(0, 0),
    paid: cell(0, 0),
  };
}

function drawn(comb: Comb, slide: number): Drawn {
  if (comb.kind === "triangle") return triangles();
  if (comb.kind === "round") return rounds();
  if (comb.kind === "square") return family(Math.sqrt(CELL_MM2), 0, slide);
  return family(comb.width_mm, comb.rise_mm, 0.5);
}

/**
 * The comb from above, to scale: every cell holds the same, one is marked, and
 * the walls it pays for are drawn over in colour with their length under the
 * picture. Where `onRise` is given, the marked cell's peak is a handle that
 * bends roof and floor.
 */
export function CombView({
  comb,
  slide,
  shown,
  onRise,
}: {
  comb: Comb;
  /** How far every second row of squares has slid, as a share of a cell. */
  slide: number;
  shown: HoneycombFigures;
  onRise?: (rise: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const holding = useRef(false);
  const { cells, marked, paid } = drawn(comb, slide);
  const width = comb.kind === "square" ? Math.sqrt(CELL_MM2) : comb.width_mm;
  const rise = comb.kind === "square" ? 0 : comb.rise_mm;
  const bends = onRise && (comb.kind === "square" || comb.kind === "walls");
  const peak = -(uprightMm(width, rise) / 2 + rise);
  const drag = (event: PointerEvent<SVGSVGElement>) => {
    const p = holding.current && svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!p) return;
    // The peak stands h/2 + r = (A/w + r)/2 above the middle.
    const above = (HIGH / 2 - p[1]) / COMB.scale;
    onRise?.(Math.min(CELL_MM2 / width, Math.max(0, 2 * above - CELL_MM2 / width)));
  };
  const release = () => {
    holding.current = false;
  };
  const place = `translate(${WIDE / 2},${HIGH / 2}) scale(${COMB.scale})`;
  return (
    <svg
      viewBox={`0 0 ${WIDE} ${HIGH + COMB.strip}`}
      role="img"
      aria-label={t("experiments.honeycomb.view_comb")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={bends ? drag : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="honeycomb-window">
          <rect width={WIDE} height={HIGH} />
        </clipPath>
      </defs>
      <g clipPath="url(#honeycomb-window)">
        <g transform={place} strokeLinejoin="round" strokeLinecap="round">
          <path d={cells} fill={hue(HONEY_HUE)} fillOpacity={0.16} stroke="currentColor" strokeWidth={0.3} />
          <path d={marked} fill={hue(HONEY_HUE)} fillOpacity={0.55} />
          <path d={paid} fill="none" stroke={hue(MARK_HUE)} strokeWidth={0.55} />
        </g>
        {bends && (
          <g
            ref={holdTouch}
            className="cursor-grab"
            data-testid="honeycomb-peak"
            onPointerDown={(event) => {
              holding.current = true;
              event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
            }}
          >
            <circle cx={WIDE / 2} cy={HIGH / 2 + peak * COMB.scale} r={24} fill="transparent" />
            <circle
              cx={WIDE / 2}
              cy={HIGH / 2 + peak * COMB.scale}
              r={7}
              fill="var(--bg-surface-2)"
              stroke={hue(MARK_HUE)}
              strokeWidth={3}
            />
          </g>
        )}
      </g>
      <line
        x1={12}
        y1={HIGH + 18}
        x2={36}
        y2={HIGH + 18}
        stroke={hue(MARK_HUE)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <text x={46} y={HIGH + 23} fontSize={17} className="fill-current">
        {t("experiments.honeycomb.play.one_cell", { mm: formatNumber(shown.wall_mm, 2, locale) })}
      </text>
      <text x={WIDE - 12} y={HIGH + 23} fontSize={17} textAnchor="end" className="fill-current">
        {t("experiments.honeycomb.play.all_cells", { m: formatNumber(shown.total_m, 3, locale) })}
      </text>
    </svg>
  );
}

/** The bottom's drawing: pixels a millimetre, the camera's height over the horizon, the piece of side wall drawn. */
const FLOOR = {
  width: 320,
  height: 200,
  cx: 160,
  cy: 88,
  scale: 19,
  tilt: (38 * Math.PI) / 180,
  turn: 0.2,
  depth: 3.4,
};

type Solid = readonly [number, number, number];

/** A corner of the cell on the page: x to the right, y away from the reader, z up. */
const project = ([x, y, z]: Solid): Point => [
  FLOOR.cx + x * FLOOR.scale,
  FLOOR.cy - (z * Math.cos(FLOOR.tilt) + y * Math.sin(FLOOR.tilt)) * FLOOR.scale,
];
const far = (face: readonly Solid[]) => face.reduce((sum, p) => sum + p[1], 0) / face.length;

/**
 * The end of one hexagonal cell, stood upside down: the middle of its bottom
 * pushed out and every second corner in, so that three rhombi close it; dashed
 * the flat bottom that would hold the same.
 */
export function BottomView({ raise, shown }: { raise: number; shown: HoneycombFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rim = (z: (k: number) => number) =>
    Array.from({ length: 6 }, (_, k): Solid => {
      const a = FLOOR.turn + (k * Math.PI) / 3;
      return [SIDE_MM * Math.cos(a), SIDE_MM * Math.sin(a), z(k)];
    });
  const top = rim((k) => (k % 2 ? -raise : 0));
  const foot = rim(() => -FLOOR.depth);
  const next = (k: number) => (k + 1) % 6;
  const sides = top
    .map((p, k): Solid[] => [p, top[next(k)], foot[next(k)], foot[k]])
    .filter((face) => far(face) < 0)
    .sort((a, b) => far(b) - far(a));
  const faces = [0, 2, 4]
    .map((k): Solid[] => [[0, 0, raise], top[k], top[k + 1], top[(k + 2) % 6]])
    .sort((a, b) => far(b) - far(a));
  const path = (face: readonly Solid[]) => closed(face.map(project));
  return (
    <svg
      viewBox={`0 0 ${FLOOR.width} ${FLOOR.height}`}
      role="img"
      aria-label={t("experiments.honeycomb.view_bottom")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g strokeLinejoin="round" stroke="currentColor" strokeWidth={1.6}>
        {sides.map((face, k) => (
          <g key={k}>
            <path d={path(face)} fill="var(--bg-surface-2)" />
            <path d={path(face)} className="fill-current" fillOpacity={0.12} />
          </g>
        ))}
        {faces.map((face, k) => (
          <g key={k}>
            <path d={path(face)} fill="var(--bg-surface-2)" />
            <path d={path(face)} fill={hue(HONEY_HUE)} fillOpacity={0.3 + 0.12 * k} />
          </g>
        ))}
      </g>
      <path d={path(rim(() => 0))} fill="none" stroke={hue(MARK_HUE)} strokeWidth={1.4} strokeDasharray="5 4" />
      <text x={10} y={FLOOR.height - 8} fontSize={10.5} className="fill-current">
        {t("experiments.honeycomb.play.tip_short", { deg: formatNumber(shown.tip_deg, 1, locale) })}
      </text>
      <text x={FLOOR.width - 10} y={FLOOR.height - 8} fontSize={10.5} textAnchor="end" className="fill-current">
        {t("experiments.honeycomb.play.bottom_short", { mm2: formatNumber(shown.bottom_mm2, 1, locale) })}
      </text>
    </svg>
  );
}

/** The bars' frame: where they start, the longest one's length in metres and pixels, a row's height. */
const BARS = { width: 320, left: 88, long: 184, most: 1.8, row: 24, top: 12 };

/** The wall a hundred cells take: triangles, squares, round cells, hexagons, and the reader's own, from naught. */
export function WallBars({ shown }: { shown: HoneycombFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const of = (kind: Comb["kind"]) => figures({ kind, width_mm: 5, rise_mm: 0, raise_mm: 0 }).total_m;
  const rows = [
    { key: "round", m: of("round") },
    { key: "triangle", m: of("triangle") },
    { key: "square", m: of("square") },
    { key: "hexagon", m: shown.total_m / (1 + shown.more) },
    { key: "yours", m: shown.total_m },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${2 * BARS.top + rows.length * BARS.row}`}
      role="img"
      aria-label={t("experiments.honeycomb.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, m }, k) => {
        const y = BARS.top + k * BARS.row;
        const long = (m / BARS.most) * BARS.long;
        return (
          <g key={key}>
            <text x={BARS.left - 6} y={y + 15} fontSize={10.5} textAnchor="end" className="fill-current">
              {t(`experiments.honeycomb.play.kind_${key}`)}
            </text>
            <rect
              x={BARS.left}
              y={y + 4}
              width={long}
              height={BARS.row - 9}
              rx={2}
              fill={hue(key === "yours" ? MARK_HUE : HONEY_HUE)}
              fillOpacity={key === "yours" ? 0.9 : 0.55}
            />
            <text x={BARS.left + long + 5} y={y + 15} fontSize={10.5} className="fill-current">
              {`${formatNumber(m, 3, locale)} m`}
            </text>
          </g>
        );
      })}
      <line x1={BARS.left} y1={6} x2={BARS.left} y2={2 * BARS.top + rows.length * BARS.row - 6} stroke="currentColor" />
    </svg>
  );
}

/** The trick's chart: the bend from naught to `most` mm across, millimetres of wall up and down. */
const TRICK = { width: 320, height: 208, left: 34, right: 308, zero: 96, perMm: 24, most: 3.2, brick: 5 };

/**
 * What a bend does to a brick 5 mm wide: the upright wall gets shorter from the
 * first bit on (a straight line), the slanted walls hardly longer at first (a
 * curve that starts flat); the two together are lowest where the corners are 120°.
 */
export function TrickChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.honeycomb.trick.${key}`);
  const x = (r: number) => TRICK.left + (r / TRICK.most) * (TRICK.right - TRICK.left);
  const y = (mm: number) => TRICK.zero - mm * TRICK.perMm;
  const saved = (r: number) => uprightMm(TRICK.brick, r) - uprightMm(TRICK.brick, 0);
  const longer = (r: number) => 2 * (slantMm(TRICK.brick, r) - slantMm(TRICK.brick, 0));
  const best = TRICK.brick / Math.sqrt(12);
  const curve = (f: (r: number) => number) =>
    open(Array.from({ length: 65 }, (_, i) => (i * TRICK.most) / 64).map((r) => [x(r), y(f(r))]));
  const lines = [
    { key: "longer", f: longer, at: 1.05, colour: "currentColor", dash: "5 3" },
    { key: "together", f: (r: number) => longer(r) + saved(r), at: 0.2, colour: hue(MARK_HUE), dash: undefined },
    { key: "saved", f: saved, at: -1.35, colour: hue(SAVED_HUE), dash: undefined },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.honeycomb.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={TRICK.left}
        y1={TRICK.zero}
        x2={TRICK.right}
        y2={TRICK.zero}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <line x1={TRICK.left} y1={18} x2={TRICK.left} y2={178} stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={x(best)}
        y1={y(longer(best) + saved(best))}
        x2={x(best)}
        y2={178}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      {lines.map(({ key, f, at, colour, dash }) => (
        <g key={key}>
          <path
            d={curve(f)}
            fill="none"
            stroke={colour}
            strokeWidth={key === "together" ? 3 : 2}
            strokeDasharray={dash}
          />
          <text x={TRICK.right} y={y(at)} fontSize={9.5} textAnchor="end" className="fill-current">
            {k(key)}
          </text>
        </g>
      ))}
      <circle cx={x(best)} cy={y(longer(best) + saved(best))} r={4.5} fill={hue(MARK_HUE)} />
      <text x={x(best)} y={190} fontSize={10} textAnchor="middle" className="fill-current">
        {k("best")}
      </text>
      <text x={TRICK.right} y={203} fontSize={9.5} textAnchor="end" className="fill-current">
        {k("axis_bend")}
      </text>
      <text x={6} y={11} fontSize={9.5} className="fill-current">
        {k("axis_wall")}
      </text>
      {[-3, 3].map((mm) => (
        <text key={mm} x={TRICK.left - 5} y={y(mm) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <text x={TRICK.left - 5} y={TRICK.zero + 3} fontSize={9.5} textAnchor="end" className="fill-current">
        0
      </text>
    </svg>
  );
}
