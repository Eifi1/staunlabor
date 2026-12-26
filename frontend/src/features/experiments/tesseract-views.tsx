/**
 * The drawings of the page "The shadow of a four-dimensional cube": `ShadowView` (the solid shadow of the hypercube, seen from the
 * side), `SheetView` (a common cube under the same lamp and its flat shadow on a sheet) and `TrickView` (how large the shadows of
 * the two marked cubes are, over the turn).
 *
 * Apart from `tesseract-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every corner and volume drawn is the
 * port's (`simulate/tesseract.ts`); here are only the two viewers' angles and the scale.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CORNERS, cube, EDGES, figures, shadow, type Point3, type Setup } from "./simulate/tesseract";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of A, first nearest the lamp, of B opposite, and of the light. */
const HUES = { a: 0, b: 1, light: 3 } as const;
/** A word on the drawing keeps a ground of the frame's colour round it. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** A place on the screen, and how far behind the picture's middle it lies. */
interface Seen {
  x: number;
  y: number;
  back: number;
}

/** Looks at a point from the side: turned by `yaw` degrees about the upright direction, from `pitch` degrees above. */
function look([x, y, up]: Point3, yaw: number, pitch: number, middle: readonly [number, number], k: number): Seen {
  const [round, tip] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
  const across = x * Math.cos(round) + y * Math.sin(round);
  const back = y * Math.cos(round) - x * Math.sin(round);
  return {
    x: middle[0] + k * across,
    y: middle[1] - k * (up * Math.cos(tip) + back * Math.sin(tip)),
    back: back * Math.cos(tip) - up * Math.sin(tip),
  };
}

const path = (places: readonly Seen[]) => `M${places.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("L")}Z`;

/** The six faces of a cube whose corners are numbered as the port's. */
const FACES = [
  [0, 1, 3, 2],
  [4, 5, 7, 6],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 2, 6, 4],
  [1, 3, 7, 5],
] as const;
/** The first corner of A; B's are below it. */
const FIRST_A = 8;

/** The square picture: its middle and its scale, so that no shadow, 1.34 edges from the middle at most, leaves it. */
const SOLID = { size: 400, k: 132, pitch: 16, letter: 16 } as const;
/** The corners that carry the letters: A's on one side of the middle, B's on the other, so that they stand apart. */
const LETTERS = { a: 12, b: 3 } as const;

/** A letter outside a corner, away from the picture's middle. */
function Letter({ at, from, name, hue }: { at: Seen; from: readonly [number, number]; name: string; hue: string }) {
  const away = Math.hypot(at.x - from[0], at.y - from[1]) || 1;
  const [x, y] = [at.x + (14 * (at.x - from[0])) / away, at.y + (14 * (at.y - from[1])) / away];
  return (
    <text x={x} y={y + 6} fontSize={SOLID.letter} fontWeight={700} textAnchor="middle" fill={hue} {...HALO}>
      {name}
    </text>
  );
}

/** The hypercube's shadow: all 32 edges, the two marked cubes in colour, seen from `yaw` degrees round it. */
export function ShadowView({ setup, yaw }: { setup: Setup; yaw: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [a, b] = [hue(HUES.a), hue(HUES.b)];
  const middle = [SOLID.size / 2, SOLID.size / 2] as const;
  const seen = shadow(setup).map((place) => look(place, yaw, SOLID.pitch, middle, SOLID.k));
  // What lies further back is drawn first, and paler.
  const edges = EDGES.map(([from, to]) => ({ from, to, back: seen[from].back + seen[to].back })).sort(
    (one, other) => other.back - one.back,
  );
  const colour = (from: number, to: number) => (from >= FIRST_A ? a : to < FIRST_A ? b : "currentColor");
  return (
    <svg
      viewBox={`0 0 ${SOLID.size} ${SOLID.size}`}
      role="img"
      aria-label={t("experiments.tesseract.view_shadow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, FIRST_A].map((first) => (
        <g key={first} fill={first === 0 ? b : a} opacity={0.1}>
          {FACES.map((face) => (
            <path key={face.join()} d={path(face.map((n) => seen[first + n]))} />
          ))}
        </g>
      ))}
      {edges.map(({ from, to, back }) => (
        <line
          key={`${from} ${to}`}
          data-testid="edge"
          x1={seen[from].x}
          y1={seen[from].y}
          x2={seen[to].x}
          y2={seen[to].y}
          stroke={colour(from, to)}
          strokeWidth={from >= FIRST_A || to < FIRST_A ? 3 : 1.5}
          strokeLinecap="round"
          opacity={Math.min(1, Math.max(0.45, 0.75 - 0.2 * back))}
        />
      ))}
      {seen.map((place, n) => (
        <circle key={CORNERS[n].join()} cx={place.x} cy={place.y} r={3.5} fill={n >= FIRST_A ? a : b} />
      ))}
      <Letter at={seen[LETTERS.b]} from={middle} name="B" hue={b} />
      <Letter at={seen[LETTERS.a]} from={middle} name="A" hue={a} />
    </svg>
  );
}

/** The picture of the common cube: its size, the viewer's place, the sheet's depth under the cube's middle and half its side, in
 *  edges, the largest scale and the lamp's distance from the picture's upper end. */
const SHEET = { width: 400, height: 330, yaw: 24, pitch: 20, below: 1.1, half: 1.9, k: 72, margin: 22 } as const;
/** The cube's edges: two corners whose numbers differ in one bit, both on A, both on B, or from one to the other. */
const CUBE_EDGES = EDGES.filter(([, to]) => to < 8);
const TOP = [4, 5, 7, 6] as const;
const BOTTOM = [0, 1, 3, 2] as const;

/** A common cube under the same light, with the same first two turns, and its flat shadow. */
export function SheetView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [a, b] = [hue(HUES.a), hue(HUES.b)];
  const light = hue(HUES.light);
  const sun = setup.light === "sun";
  const { body, flat } = cube(setup);
  const tip = (SHEET.pitch * Math.PI) / 180;
  const round = (SHEET.yaw * Math.PI) / 180;
  // The sheet's near corner is this far under its middle in the picture, in edges; the rest of the height is the lamp's.
  const near = SHEET.half * (Math.cos(round) + Math.sin(round)) * Math.sin(tip);
  const tall = near + (setup.lamp + SHEET.below) * Math.cos(tip);
  const k = sun ? SHEET.k : Math.min(SHEET.k, (SHEET.height - SHEET.margin - 8) / tall);
  const middle = [SHEET.width / 2, SHEET.height - 8 - k * (near + SHEET.below * Math.cos(tip))] as const;
  const see = (place: Point3) => look(place, SHEET.yaw, SHEET.pitch, middle, k);
  // The sheet lies under the cube, so the shadow through the middle is thrown on, and larger by as much.
  const larger = sun ? 1 : (setup.lamp + SHEET.below) / setup.lamp;
  const cast = flat.map(([x, y]) => see([x * larger, y * larger, -SHEET.below]));
  const solid = body.map(see);
  const lamp = see([0, 0, setup.lamp]);
  const side = SHEET.half;
  const corners: Point3[] = [
    [-side, -side, -SHEET.below],
    [side, -side, -SHEET.below],
    [side, side, -SHEET.below],
    [-side, side, -SHEET.below],
  ];
  const frame = (places: readonly Seen[], faint: boolean) =>
    CUBE_EDGES.map(([from, to]) => (
      <line
        key={`${from} ${to}`}
        x1={places[from].x}
        y1={places[from].y}
        x2={places[to].x}
        y2={places[to].y}
        stroke={from >= 4 ? a : to < 4 ? b : "currentColor"}
        strokeWidth={from >= 4 || to < 4 ? 2.5 : 1.25}
        strokeLinecap="round"
        opacity={faint ? 0.75 : 1}
      />
    ));
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.tesseract.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={path(corners.map(see))} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1} />
      <path data-testid="sheet-a" d={path(TOP.map((n) => cast[n]))} fill={a} opacity={0.2} />
      <path data-testid="sheet-b" d={path(BOTTOM.map((n) => cast[n]))} fill={b} opacity={0.3} />
      {cast.map((place, n) => (
        <line
          key={CORNERS[n].join()}
          x1={sun ? solid[n].x : lamp.x}
          y1={sun ? 0 : lamp.y}
          x2={place.x}
          y2={place.y}
          stroke={light}
          strokeWidth={1}
          opacity={0.45}
        />
      ))}
      {frame(cast, true)}
      {frame(solid, false)}
      {!sun && <circle data-testid="lamp" cx={lamp.x} cy={lamp.y} r={9} fill={light} />}
      <Letter at={solid[3]} from={middle} name="B" hue={b} />
      <Letter at={solid[4]} from={middle} name="A" hue={a} />
    </svg>
  );
}

/** The chart: its frame in the picture, the ends of its two axes and their ticks. */
const PLOT = { width: 400, height: 262, left: 34, right: 384, top: 26, foot: 214 } as const;
const TURNS = { most: 180, step: 2, ticks: [0, 45, 90, 135, 180] } as const;
const SIZES = { low: -1.1, high: 3.6, ticks: [0, 1, 2, 3] } as const;
const plotX = (turn: number) => PLOT.left + (turn / TURNS.most) * (PLOT.right - PLOT.left);
const plotY = (size: number) => PLOT.foot - ((size - SIZES.low) / (SIZES.high - SIZES.low)) * (PLOT.foot - PLOT.top);
const lampOver = (turn: number): Setup => ({ turn_deg: turn, second_deg: 0, third_deg: 0, lamp: 1.5, light: "lamp" });

/** How large the shadows of A and B are over half a turn, below naught where they are turned inside out. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o: Record<string, string> = {}) => t(`experiments.tesseract.trick.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const curves = useMemo(() => {
    const turns = Array.from({ length: TURNS.most / TURNS.step + 1 }, (_, i) => i * TURNS.step);
    const all = turns.map((turn) => ({ turn, ...figures(lampOver(turn)) }));
    const line = (size: "cell_a" | "cell_b") =>
      `M${all.map((f) => `${plotX(f.turn).toFixed(2)} ${plotY(f[size]).toFixed(2)}`).join("L")}`;
    return { a: line("cell_a"), b: line("cell_b") };
  }, []);
  const flat = figures(lampOver(0)).flat_deg ?? 90;
  const marks = [
    { name: "A", turn: flat, y: PLOT.top + 26 },
    { name: "B", turn: TURNS.most - flat, y: PLOT.top + 44 },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.tesseract.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PLOT.left}
        y={plotY(0)}
        width={PLOT.right - PLOT.left}
        height={PLOT.foot - plotY(0)}
        fill="currentColor"
        opacity={0.1}
      />
      <g fontSize={13} className="fill-current">
        <text x={6} y={15}>
          {s("size")}
        </text>
        {SIZES.ticks.map((size) => (
          <g key={size}>
            <line
              x1={PLOT.left}
              x2={PLOT.right}
              y1={plotY(size)}
              y2={plotY(size)}
              stroke="currentColor"
              opacity={size === 0 ? 1 : 0.2}
            />
            <text x={PLOT.left - 7} y={plotY(size) + 4} textAnchor="end">
              {n(size, 0)}
            </text>
          </g>
        ))}
        {TURNS.ticks.map((turn) => (
          <g key={turn}>
            <line x1={plotX(turn)} x2={plotX(turn)} y1={PLOT.foot} y2={PLOT.foot + 4} stroke="currentColor" />
            <text x={plotX(turn)} y={PLOT.foot + 18} textAnchor={turn === TURNS.most ? "end" : "middle"}>
              {`${n(turn, 0)}°`}
            </text>
          </g>
        ))}
        <text x={PLOT.right} y={PLOT.foot + 38} textAnchor="end">
          {s("turn")}
        </text>
        <text x={plotX(90)} y={PLOT.foot - 5} textAnchor="middle">
          {s("away")}
        </text>
        {marks.map(({ name, turn, y }) => (
          <text key={name} x={plotX(90)} y={y} textAnchor="middle">
            {s("flat", { name, deg: n(turn, 1) })}
          </text>
        ))}
      </g>
      <path data-testid="size-a" d={curves.a} fill="none" stroke={hue(HUES.a)} strokeWidth={2.5} />
      <path data-testid="size-b" d={curves.b} fill="none" stroke={hue(HUES.b)} strokeWidth={2.5} />
      {marks.map(({ name, turn }) => (
        <circle key={name} cx={plotX(turn)} cy={plotY(0)} r={4} fill={hue(name === "A" ? HUES.a : HUES.b)} />
      ))}
      <g fontSize={16} fontWeight={700} {...HALO}>
        <text x={plotX(24)} y={plotY(3.05)} fill={hue(HUES.a)}>
          A
        </text>
        <text x={plotX(156)} y={plotY(3.05)} textAnchor="end" fill={hue(HUES.b)}>
          B
        </text>
      </g>
    </svg>
  );
}
