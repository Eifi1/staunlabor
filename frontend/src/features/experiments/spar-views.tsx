/**
 * The drawings of the crystal that sees double: `PageView`, `SectionView`.
 *
 * Apart from `spar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `spar-sections.tsx` the
 * text below it, `spar-trick.tsx` the trick's drawings, and this file the
 * play's. Each view's own comment says what it shows. Every number drawn is
 * the port's (`simulate/spar.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FAINTEST, type Crystal, type Image, type SparFigures } from "./simulate/spar";
import { STAGE, VIEW_FRAME } from "./stage";

/** The page from above, in mm: its size, the crystal's middle, a rhomb's edge and a plate's side. */
const PAGE = { width: 130, height: 90, cx: 65, cy: 45, edge: 32, plate: 44, filter: 31 };
/** Where the printed dot, the word and the lines are, mm. */
const INK = { dot: { x: 65, y: 27 }, word: 50, line: 59, left: 56, right: 100 };
const AXIS_HUE = 1;
const O_HUE = 2;
const E_HUE = 4;
const RAD = Math.PI / 180;

type Point = readonly [number, number];
const pointsOf = (corners: Point[]) => corners.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** The top face's corners, the blunt one first: a rhomb with its obtuse corners on the
 *  principal section, or a square plate; the page's y runs down, the engine's up. */
function topFace(cut: Crystal["cut"], turnDeg: number, faceAngleDeg: number): Point[] {
  const u: Point = [Math.cos(turnDeg * RAD), -Math.sin(turnDeg * RAD)];
  const v: Point = [Math.sin(turnDeg * RAD), Math.cos(turnDeg * RAD)];
  const [along, across] =
    cut === "rhomb"
      ? [PAGE.edge * Math.cos((faceAngleDeg / 2) * RAD), PAGE.edge * Math.sin((faceAngleDeg / 2) * RAD)]
      : [PAGE.plate / Math.SQRT2, PAGE.plate / Math.SQRT2];
  const at = (a: number, b: number): Point => [PAGE.cx + a * u[0] + b * v[0], PAGE.cy + a * u[1] + b * v[1]];
  return [at(-along, 0), at(0, across), at(along, 0), at(0, -across)];
}

/** Where an image of the dot gets its name: outwards from the images' middle, so four
 *  images a few millimetres apart keep their names apart; straight up for a lone one. */
function labelAt(image: Image, seen: Image[]): Point {
  const mx = seen.reduce((sum, i) => sum + i.x_mm, 0) / seen.length;
  const my = seen.reduce((sum, i) => sum + i.y_mm, 0) / seen.length;
  const [dx, dy] = [image.x_mm - mx, image.y_mm - my];
  const far = Math.hypot(dx, dy);
  const [ux, uy] = far > 0.05 ? [dx / far, dy / far] : [0, 1];
  return [INK.dot.x + image.x_mm + 3 * ux, INK.dot.y - image.y_mm - 3 * uy];
}

/** What is printed on the page: a word, a dot, two lines across and two down. */
function Ink({ word }: { word: string }) {
  return (
    <g className="text-primary">
      <text x={PAGE.cx} y={INK.word} fontSize={10} fontWeight={700} textAnchor="middle" className="fill-current">
        {word}
      </text>
      <circle cx={INK.dot.x} cy={INK.dot.y} r={1.1} className="fill-current" />
      <g stroke="currentColor" strokeWidth={0.5}>
        <line x1={6} y1={INK.line} x2={PAGE.width - 6} y2={INK.line} />
        <line x1={6} y1={INK.line + 6} x2={PAGE.width - 6} y2={INK.line + 6} />
        <line x1={INK.left} y1={6} x2={INK.left} y2={PAGE.height - 6} />
        <line x1={INK.right} y1={6} x2={INK.right} y2={PAGE.height - 6} />
      </g>
    </g>
  );
}

/** The polarising filter lying on the crystal: a grey disc, lines along its axis. */
function Filter({ deg, id }: { deg: number; id: string }) {
  const lines = [-24, -16, -8, 0, 8, 16, 24];
  const c = Math.cos(deg * RAD);
  const s = -Math.sin(deg * RAD);
  return (
    <g aria-hidden>
      <clipPath id={id}>
        <circle cx={PAGE.cx} cy={PAGE.cy} r={PAGE.filter} />
      </clipPath>
      <circle cx={PAGE.cx} cy={PAGE.cy} r={PAGE.filter} className="fill-current" fillOpacity={0.16} />
      <g clipPath={`url(#${id})`} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.3}>
        {lines.map((k) => (
          <line
            key={k}
            x1={PAGE.cx - k * s - 40 * c}
            y1={PAGE.cy + k * c - 40 * s}
            x2={PAGE.cx - k * s + 40 * c}
            y2={PAGE.cy + k * c + 40 * s}
          />
        ))}
      </g>
      <circle cx={PAGE.cx} cy={PAGE.cy} r={PAGE.filter} fill="none" stroke="currentColor" strokeWidth={0.6} />
    </g>
  );
}

/** The crystal's outline: the top face, and for a rhomb the bottom face leaning towards the
 *  blunt corner with the edges between them, dashed. */
function Outline({ top, lean, strong }: { top: Point[]; lean: Point; strong: boolean }) {
  const bottom = top.map(([x, y]): Point => [x + lean[0], y + lean[1]]);
  const leans = Math.hypot(lean[0], lean[1]) > 0.01;
  return (
    <g fill="none" stroke="currentColor">
      {leans && (
        <g strokeDasharray="1.5 1.2" strokeWidth={0.35} strokeOpacity={0.7}>
          <polygon points={pointsOf(bottom)} />
          {top.map(([x, y], k) => (
            <line key={k} x1={x} y1={y} x2={bottom[k][0]} y2={bottom[k][1]} />
          ))}
        </g>
      )}
      <polygon points={pointsOf(top)} strokeWidth={strong ? 0.8 : 0.6} strokeDasharray={strong ? undefined : "3 1.5"} />
    </g>
  );
}

/**
 * The page from above with the crystal on it: what is printed (a word, a dot,
 * lines), once outside the crystal and, through its top face, at every image's
 * place as bright as its share of the light; the rhomb's bottom face and edges
 * dashed where it leans out at the blunt corner; the principal section's line;
 * the circle the second image of the dot runs on; a filter or a second crystal
 * on top; each image of the dot named by its way through.
 */
export function PageView({ crystal, shown }: { crystal: Crystal; shown: SparFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const word = t("experiments.spar.play.word");
  const top = topFace(crystal.cut, crystal.turn_deg, shown.face_angle_deg);
  const push = crystal.cut === "rhomb" ? crystal.thickness_mm * Math.tan(shown.edge_tilt_deg * RAD) : 0;
  const lean: Point = [-push * Math.cos(crystal.turn_deg * RAD), push * Math.sin(crystal.turn_deg * RAD)];
  const seen = shown.images.filter((i) => i.share > FAINTEST);
  const total = seen.reduce((sum, i) => sum + i.share, 0);
  const mm = (v: number) => `${formatNumber(v, 2, locale)} mm`;
  const [c0, , c2] = top;
  return (
    <svg
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      role="img"
      aria-label={t("experiments.spar.view_page")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-top`}>
          <polygon points={pointsOf(top)} />
        </clipPath>
        <mask id={`${id}-out`}>
          <rect width={PAGE.width} height={PAGE.height} fill="white" />
          <polygon points={pointsOf(top)} fill="black" />
        </mask>
      </defs>
      <g mask={`url(#${id}-out)`}>
        <Ink word={word} />
      </g>
      <g clipPath={`url(#${id}-top)`}>
        {seen.map((i) => (
          <g
            key={i.path}
            transform={`translate(${i.x_mm.toFixed(3)},${(-i.y_mm).toFixed(3)})`}
            opacity={i.share / total}
          >
            <Ink word={word} />
          </g>
        ))}
      </g>
      <line
        x1={c0[0]}
        y1={c0[1]}
        x2={c2[0]}
        y2={c2[1]}
        stroke={hue(AXIS_HUE)}
        strokeWidth={0.4}
        strokeDasharray="2 1"
      />
      <circle
        cx={INK.dot.x}
        cy={INK.dot.y}
        r={Math.abs(shown.separation_mm)}
        fill="none"
        stroke={hue(E_HUE)}
        strokeWidth={0.3}
        strokeDasharray="1 0.8"
      />
      {seen.map((i) => {
        const [x, y] = labelAt(i, seen);
        return (
          <text
            key={i.path}
            x={x}
            y={y}
            fontSize={3}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={hue(i.path.endsWith("o") ? O_HUE : E_HUE)}
          >
            {i.path}
          </text>
        );
      })}
      <Outline top={top} lean={lean} strong />
      {crystal.above === "crystal" && (
        <Outline
          top={topFace(crystal.cut, crystal.second_turn_deg, shown.face_angle_deg)}
          lean={[0, 0]}
          strong={false}
        />
      )}
      {crystal.above === "filter" && <Filter deg={crystal.filter_deg} id={`${id}-filter`} />}
      <circle cx={c0[0]} cy={c0[1]} r={1} fill={hue(AXIS_HUE)} />
      <g className="fill-current" fontSize={3.4}>
        <text x={4} y={PAGE.height - 4}>{`${t("experiments.spar.play.apart")} ${mm(shown.separation_mm)}`}</text>
        <line
          x1={PAGE.width - 16}
          y1={PAGE.height - 5}
          x2={PAGE.width - 6}
          y2={PAGE.height - 5}
          stroke="currentColor"
        />
        <text x={PAGE.width - 11} y={PAGE.height - 7} textAnchor="middle">
          {`${formatNumber(10, 0, locale)} mm`}
        </text>
      </g>
    </svg>
  );
}

/** The section in its own units: the slab's top and bottom, its top edge's start and width. */
const SECTION = { width: 188, height: 104, top: 30, bottom: 86, start: 52, span: 92, from: 70, eye: 8 };

/** Small marks along a ray for its polarisation: dots for a field across the drawing, ticks along it. */
function Marks({ from, to, across, color }: { from: Point; to: Point; across: boolean; color: string }) {
  const [[x0, y0], [x1, y1]] = [from, to];
  const along = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / along, (y1 - y0) / along];
  return (
    <g>
      {[0.25, 0.5, 0.75].map((f) => {
        const [x, y] = [x0 + f * (x1 - x0), y0 + f * (y1 - y0)];
        return across ? (
          <circle key={f} cx={x} cy={y} r={1.3} fill={color} />
        ) : (
          <line key={f} x1={x + 2.6 * uy} y1={y - 2.6 * ux} x2={x - 2.6 * uy} y2={y + 2.6 * ux} stroke={color} />
        );
      })}
    </g>
  );
}

/**
 * The crystal cut along its principal section, its thickness drawn as the
 * drawing's height (the angles true): the page under it with a printed point,
 * the optic axis' direction dashed, the ordinary ray straight up with dots (its
 * field across the section), the extraordinary one leaning by `ρ` with ticks
 * (its field in the section); both leave the top parallel, `s` apart, to the eye.
 */
export function SectionView({ crystal, shown }: { crystal: Crystal; shown: SparFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, bottom, start, span, from, eye } = SECTION;
  const height = bottom - top;
  const lean = crystal.cut === "rhomb" ? height * Math.tan(shown.edge_tilt_deg * RAD) : 0;
  const out = from + height * Math.tan(shown.walk_off_deg * RAD);
  const theta = shown.axis_deg * RAD;
  const slab = pointsOf([
    [start, top],
    [start + span, top],
    [start + span - lean, bottom],
    [start - lean, bottom],
  ]);
  const deg = (v: number) => `${formatNumber(v, 2, locale)}°`;
  const id = useId();
  return (
    <svg
      viewBox={`0 0 ${SECTION.width} ${SECTION.height}`}
      role="img"
      aria-label={t("experiments.spar.view_section")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-slab`}>
          <polygon points={slab} />
        </clipPath>
        <marker id={`${id}-head`} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <polygon points={slab} className="fill-current" fillOpacity={0.08} stroke="currentColor" strokeWidth={1.2} />
      <g clipPath={`url(#${id}-slab)`} stroke={hue(AXIS_HUE)} strokeDasharray="3 3" strokeWidth={0.8}>
        {[-60, -20, 20, 60, 100, 140].map((k) => (
          <line
            key={k}
            x1={start + k - 80 * Math.sin(theta)}
            y1={top - 80 * Math.cos(theta)}
            x2={start + k + 80 * Math.sin(theta)}
            y2={top + 80 * Math.cos(theta)}
          />
        ))}
      </g>
      <line x1={4} y1={bottom + 2} x2={SECTION.width - 4} y2={bottom + 2} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={from} cy={bottom} r={1.8} className="fill-current" />
      <g strokeWidth={1.4} fill="none" className="text-primary">
        <polyline points={`${from},${bottom} ${from},${top}`} stroke={hue(O_HUE)} />
        <line x1={from} y1={top} x2={from} y2={eye} stroke={hue(O_HUE)} markerEnd={`url(#${id}-head)`} />
        <polyline points={`${from},${bottom} ${out},${top}`} stroke={hue(E_HUE)} />
        <line x1={out} y1={top} x2={out} y2={eye} stroke={hue(E_HUE)} markerEnd={`url(#${id}-head)`} />
      </g>
      <Marks from={[from, bottom]} to={[from, top]} across color={hue(O_HUE)} />
      <Marks from={[from, bottom]} to={[out, top]} across={false} color={hue(E_HUE)} />
      <g fontSize={7}>
        <text x={from - 4} y={top + 14} textAnchor="end" fill={hue(O_HUE)}>
          o
        </text>
        <text x={out + 4} y={top + 14} fill={hue(E_HUE)}>
          e
        </text>
        <text x={start + span - 2} y={top - 3} fontSize={6} textAnchor="end" fill={hue(AXIS_HUE)}>
          {`${t("experiments.spar.play.axis_mark")} ${formatNumber(shown.axis_deg, 1, locale)}°`}
        </text>
      </g>
      <g className="fill-current" fontSize={7}>
        <text x={out + 4} y={eye + 6}>{`s = ${formatNumber(shown.separation_mm, 2, locale)} mm`}</text>
        <text x={from + 4} y={bottom - 6}>{`ρ = ${deg(shown.walk_off_deg)}`}</text>
        <text
          x={start + span + 3}
          y={(top + bottom) / 2}
        >{`d = ${formatNumber(crystal.thickness_mm, 0, locale)} mm`}</text>
        <text x={4} y={SECTION.height - 4} fontSize={6}>
          {t("experiments.spar.play.paper")}
        </text>
      </g>
    </svg>
  );
}
