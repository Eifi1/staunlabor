/**
 * The drawings of the machine that writes: `SceneView`, `WritingBoard`, `RiseChart`, `TrickView`.
 *
 * The page (`writingdoll-page.tsx`) holds the state and the play, `writingdoll-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/writingdoll.ts`).
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MOST_POINTS,
  PAPER_MM,
  PLACES,
  TOUCH_MM,
  type Disc,
  type Machine,
  type Place,
  type Point,
  type Strokes,
  type Work,
} from "./simulate/writingdoll";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: its size, the paper's corner and scale, the discs' middles, the largest one's radius. */
const SCENE = { width: 480, height: 412 } as const;
const PAPER = { left: 16, top: 34, scale: 4.2 } as const;
const DISCS = { x: [84, 240, 396], y: 318, radius: 66, rod: 38, label: 404 } as const;
/** The three discs' words, `experiments.writingdoll.discs.<key>`, and hues, in the engine's order. */
const DISC_KEYS = ["across", "up", "lift"] as const;
const DISC_HUES = [2, 1, 4] as const;
const PEN_HUE = 0;
/** How far the drawn pen rises for each mm of the third disc's tip, and the most points of a drawn rim. */
const LIFT_PX = 2;
const RIM_POINTS = 1800;

const paperX = (x: number) => PAPER.left + PAPER.scale * x;
const paperY = (y: number) => PAPER.top + PAPER.scale * (PAPER_MM[1] - y);

type Spot = (p: { x: number; y: number }) => string;
const onPaper: Spot = ({ x, y }) => `${paperX(x).toFixed(1)},${paperY(y).toFixed(1)}`;

/** The lines the pen leaves on its first `count` places: a new one after every way through the air. */
function linesOf(places: readonly Place[], count: number, spot: Spot): string[] {
  const lines: string[][] = [];
  let down = false;
  for (const place of places.slice(0, count)) {
    const touches = place.lift <= TOUCH_MM;
    if (touches && !down) lines.push([]);
    if (touches) lines[lines.length - 1].push(spot(place));
    down = touches;
  }
  return lines.map((line) => line.join(" "));
}

function Lines({
  lines,
  stroke,
  width,
  faint = 1,
}: {
  lines: string[];
  stroke: string;
  width: number;
  faint?: number;
}) {
  return lines.map((points, k) => (
    <polyline
      key={k}
      points={points}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeOpacity={faint}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));
}

/** The doll at its desk, no portrait of any: its head and body still, its arm and the pen where the discs have them. */
function Doll({ at }: { at: Place }) {
  const hue = useChartHue();
  const lift = LIFT_PX * Math.max(0, at.lift);
  const [x, y] = [paperX(at.x), paperY(at.y) - lift];
  const [handX, handY] = [x + 30, y - 24];
  return (
    <g>
      <path
        d="M352,204 C352,140 372,112 408,112 C444,112 462,140 462,204 Z"
        className="fill-current"
        fillOpacity={0.18}
      />
      <circle cx={408} cy={76} r={27} className="fill-current" fillOpacity={0.3} />
      <path
        d={`M380,136 Q${((380 + handX) / 2).toFixed(1)},${(Math.max(136, handY) + 34).toFixed(1)} ${handX.toFixed(1)},${handY.toFixed(1)}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <line x1={x} y1={y} x2={handX + 8} y2={handY - 6} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <circle cx={handX} cy={handY} r={7} className="fill-current" />
      <circle cx={x} cy={y} r={3.5} fill={hue(PEN_HUE)} />
    </g>
  );
}

/** A disc's rim round its axle, the piece's start straight up; of many pieces a turn only as many points as can be seen. */
function rimPath(disc: Disc, pieces: number, scale: number): string {
  const every = Math.max(1, Math.ceil((pieces * PLACES) / RIM_POINTS));
  const points: string[] = [];
  for (let piece = 0; piece < pieces; piece++) {
    for (let j = 0; j < PLACES; j += every) {
      const a = (2 * Math.PI * (piece + j / PLACES)) / pieces;
      const r = scale * disc.rim[j];
      points.push(`${(r * Math.sin(a)).toFixed(2)},${(-r * Math.cos(a)).toFixed(2)}`);
    }
  }
  return `M${points.join("L")}Z`;
}

/** One disc on its axle, turned to the place now under the tip, and the tip on its rim with its rod. */
function DiscView({
  disc,
  machine,
  scale,
  place,
  x,
  hue,
}: {
  disc: Disc;
  machine: Machine;
  scale: number;
  place: number;
  x: number;
  hue: string;
}) {
  const path = useMemo(() => rimPath(disc, machine.pieces, scale), [disc, machine.pieces, scale]);
  const turned = (360 * place) / (PLACES * machine.pieces);
  const tipY = DISCS.y - scale * disc.felt[place % PLACES];
  return (
    <g>
      <g transform={`translate(${x} ${DISCS.y}) rotate(${(-turned).toFixed(3)})`}>
        <path d={path} fill={hue} fillOpacity={0.3} stroke={hue} strokeWidth={1.6} strokeLinejoin="round" />
        <line y1={-5} y2={(-scale * disc.rim[0]).toFixed(2)} stroke="currentColor" strokeOpacity={0.6} />
      </g>
      <circle cx={x} cy={DISCS.y} r={4} className="fill-current" />
      <line x1={x} y1={tipY} x2={x} y2={tipY - DISCS.rod} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={tipY} r={Math.max(1.5, scale * machine.tip_mm)} className="fill-current" />
    </g>
  );
}

/**
 * Above, the doll writing: faint the word as it was meant, in colour what the pen has left so far. Below, the three discs of the one
 * axle side by side, turned to this moment, each with its round tip on the rim: across, up and down, the pen's lift.
 */
export function SceneView({ work, machine, share }: { work: Work; machine: Machine; share: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const place = Math.min(PLACES, Math.floor(share * PLACES));
  const scale = DISCS.radius / Math.max(...work.discs.flatMap(({ meant }) => meant));
  const meant = useMemo(() => linesOf(work.meant, PLACES, onPaper), [work]);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.writingdoll.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PAPER.left}
        y={PAPER.top}
        width={PAPER.scale * PAPER_MM[0]}
        height={PAPER.scale * PAPER_MM[1]}
        style={{ fill: "var(--bg-surface)" }}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <Lines lines={meant} stroke="currentColor" width={7} faint={0.2} />
      <Lines lines={linesOf(work.written, place + 1, onPaper)} stroke={hue(PEN_HUE)} width={3} />
      <Doll at={work.written[place % PLACES]} />
      {DISC_KEYS.map((key, k) => (
        <g key={key}>
          <DiscView
            disc={work.discs[k]}
            machine={machine}
            scale={scale}
            place={place}
            x={DISCS.x[k]}
            hue={hue(DISC_HUES[k])}
          />
          <text x={DISCS.x[k]} y={DISCS.label} fontSize={13} textAnchor="middle" className="fill-current">
            {t(`experiments.writingdoll.discs.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The board: the paper alone, larger. A new point of the reader's line as soon as the pointer is this far on, mm. */
const BOARD_SCALE = 8;
const SPACING_MM = 0.5;
const onBoard: Spot = ({ x, y }) => `${(BOARD_SCALE * x).toFixed(1)},${(BOARD_SCALE * (PAPER_MM[1] - y)).toFixed(1)}`;

/** An empty sheet that takes stroke after stroke from the mouse or a finger; a mere dab becomes a dot of half a millimetre. */
export function WritingBoard({
  strokes,
  onStroke,
}: {
  strokes: Strokes;
  onStroke: (stroke: readonly Point[]) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const [line, setLine] = useState<readonly Point[] | null>(null);
  const [width, height] = [BOARD_SCALE * PAPER_MM[0], BOARD_SCALE * PAPER_MM[1]];
  const room = MOST_POINTS - strokes.flat().length;
  const placeOf = (e: PointerEvent): Point | null => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p) return null;
    const x = Math.min(width, Math.max(0, p[0])) / BOARD_SCALE;
    const y = Math.min(height, Math.max(0, p[1])) / BOARD_SCALE;
    return [x, PAPER_MM[1] - y];
  };
  const extend = (next: Point) =>
    setLine((now) => {
      if (!now || now.length >= room) return now;
      const [x, y] = now[now.length - 1];
      return Math.hypot(next[0] - x, next[1] - y) < SPACING_MM ? now : [...now, next];
    });
  const release = () => {
    if (!line) return;
    setLine(null);
    const [x, y] = line[0];
    onStroke(line.length > 1 ? line : [line[0], [x > 1 ? x - SPACING_MM : x + SPACING_MM, y]]);
  };
  const drawn = [...strokes, ...(line ? [line] : [])].map((stroke) =>
    stroke.map(([x, y]) => onBoard({ x, y })).join(" "),
  );
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.writingdoll.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-crosshair select-none`}
      onPointerMove={(e) => {
        const p = line && placeOf(e);
        if (p) extend(p);
      }}
      onPointerUp={release}
      onPointerCancel={() => setLine(null)}
    >
      <g
        ref={holdTouch}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const p = placeOf(e);
          if (!p || room < 2) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          setLine([p]);
        }}
      >
        <rect width={width} height={height} fill="transparent" />
      </g>
      {drawn.length === 0 && (
        <text
          x={width / 2}
          y={height / 2}
          fontSize={20}
          textAnchor="middle"
          className="fill-current"
          pointerEvents="none"
        >
          {t("experiments.writingdoll.play.write_here")}
        </text>
      )}
      <g pointerEvents="none">
        <Lines lines={drawn} stroke={hue(PEN_HUE)} width={4} />
      </g>
    </svg>
  );
}

/** The chart's frame in its own units: a band for each disc, its words above it. */
const CHART = { width: 320, height: 206, left: 12, right: 308, top: 22, band: 34, next: 58, axis: 200 } as const;

/**
 * How far each tip rises over the piece of writing, one band a disc: faint what the hand's way asks for, in colour what the round tip
 * makes of the rim. Each band is as high as its disc's greatest rise, named at its right; the upright line is now.
 */
export function RiseChart({ work, machine, share }: { work: Work; machine: Machine; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (part: number) => CHART.left + part * (CHART.right - CHART.left);
  const now = x(Math.min(1, share));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.writingdoll.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {DISC_KEYS.map((key, k) => {
        const { meant, felt } = work.discs[k];
        const base = CHART.top + CHART.band + k * CHART.next;
        const most = Math.max(...meant) - machine.base_mm;
        const curve = (radii: readonly number[]) =>
          radii
            .map((r, j) => {
              const rise = most > 0 ? (r - machine.base_mm) / most : 0;
              return `${x(j / PLACES).toFixed(1)},${(base - CHART.band * rise).toFixed(1)}`;
            })
            .join(" ");
        return (
          <g key={key}>
            <text x={CHART.left} y={base - CHART.band - 7} fontSize={10} className="fill-current">
              {t(`experiments.writingdoll.discs.${key}`)}
            </text>
            <text
              x={CHART.right}
              y={base - CHART.band - 7}
              fontSize={10}
              textAnchor="end"
              className="fill-current"
            >{`${formatNumber(most, 1, locale)}\u00a0mm`}</text>
            <line x1={CHART.left} y1={base} x2={CHART.right} y2={base} stroke="currentColor" strokeOpacity={0.5} />
            <Lines lines={[curve(meant)]} stroke="currentColor" width={4} faint={0.25} />
            <Lines lines={[curve(felt)]} stroke={hue(DISC_HUES[k])} width={1.8} />
          </g>
        );
      })}
      <line x1={now} y1={CHART.top} x2={now} y2={CHART.axis - 26} stroke={hue(PEN_HUE)} strokeWidth={1.4} />
      <text x={CHART.right} y={CHART.axis} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.writingdoll.chart.axis")}
      </text>
    </svg>
  );
}

/** The trick's three sheets, in their own units. */
const SHEET = { width: 160, height: 176, left: 32, base: 132, scale: 3.6, label: 164 } as const;

/** One word written by three machines that differ only in how many pieces of writing share a disc; faint, the word as it was meant. */
export function TrickView({ works }: { works: readonly { pieces: number; work: Work }[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SHEET.width * works.length} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.writingdoll.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {works.map(({ pieces, work }, k) => {
        const spot: Spot = ({ x, y }) =>
          `${(k * SHEET.width + SHEET.left + SHEET.scale * x).toFixed(1)},${(SHEET.base - SHEET.scale * y).toFixed(1)}`;
        return (
          <g key={pieces}>
            <Lines lines={linesOf(work.meant, PLACES, spot)} stroke="currentColor" width={6} faint={0.2} />
            <Lines lines={linesOf(work.written, PLACES, spot)} stroke={hue(PEN_HUE)} width={2.6} />
            <text
              x={(k + 0.5) * SHEET.width}
              y={SHEET.label}
              fontSize={14}
              textAnchor="middle"
              className="fill-current"
            >
              {`n = ${pieces}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
