/**
 * The drawings of pencil or diamond: `CrystalView` (the piece of crystal, cut and drawn apart) and `CutsView` (what each of the
 * four cuts takes, as bars).
 *
 * Apart from `diamond-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `diamond-sections.tsx` the text below it. Every atom and every number drawn is the port's (`simulate/diamond.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { CUTS, figures, SHEETS_PM, type CarbonFigures, type Place } from "./simulate/diamond";
import { STAGE, VIEW_FRAME } from "./stage";

/** The cut and the bonds it breaks: the same by day and night. */
const CUT = "#dd7420";

/** The view in its own units, a fifth of one a pm; the eye looks down by so much. */
const VIEW = { size: 360, scale: 0.2, tilt: (14 * Math.PI) / 180 };
/** How far the drawn piece may be pulled apart, pm. */
export const MOST_PULL = 200;
const SCALE_PM = 200;

interface Spot {
  x: number;
  y: number;
  /** How far behind the middle, pm. */
  far: number;
}

/** A point of the crystal as the reader sees it, turned about the upright axis. */
function seen([x, depth, z]: Place, turnDeg: number): Spot {
  const turn = (turnDeg * Math.PI) / 180;
  const across = x * Math.cos(turn) - depth * Math.sin(turn);
  const back = x * Math.sin(turn) + depth * Math.cos(turn);
  const middle = VIEW.size / 2;
  return {
    x: middle + across * VIEW.scale,
    y: middle - (z * Math.cos(VIEW.tilt) + back * Math.sin(VIEW.tilt)) * VIEW.scale,
    far: back * Math.cos(VIEW.tilt) - z * Math.sin(VIEW.tilt),
  };
}

/** From solid in front to faint at the back. */
const nearness = (far: number) => 0.72 - 0.4 * Math.max(-0.7, Math.min(0.7, far / 700));

interface Stroke {
  key: string;
  kind: "bond" | "broken" | "hold";
  from: Spot;
  to: Spot;
}

const midway = (a: Place, b: Place): Place => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Every bond as a stroke; one through the cut as two halves, each staying with its atom. */
function strokesOf(shown: CarbonFigures, pull: number, turn: number): Stroke[] {
  const { atoms } = shown;
  const lifted = ([x, y, z]: Place, side: number): Place => [x, y, z + (Math.sign(side) * pull) / 2];
  const spot = (at: Place, side: number) => seen(lifted(at, side), turn);
  const strokes: Stroke[] = [];
  for (const [i, j] of shown.bonds) {
    const [a, b] = [atoms[i], atoms[j]];
    if (a[2] * b[2] > 0) {
      strokes.push({ key: `${i}-${j}`, kind: "bond", from: spot(a, a[2]), to: spot(b, b[2]) });
      continue;
    }
    const half = midway(a, b);
    strokes.push({ key: `${i}-${j}a`, kind: "broken", from: spot(a, a[2]), to: spot(half, a[2]) });
    strokes.push({ key: `${i}-${j}b`, kind: "broken", from: spot(b, b[2]), to: spot(half, b[2]) });
  }
  for (const [i, j] of shown.holds) {
    const [a, b] = [atoms[i], atoms[j]];
    // Through the cut the hold is gone as soon as the halves part.
    if (a[2] * b[2] < 0 && pull > 0) continue;
    strokes.push({ key: `h${i}-${j}`, kind: "hold", from: spot(a, a[2]), to: spot(b, b[2]) });
  }
  return strokes;
}

const WIDTHS = { bond: 3, broken: 4, hold: 1.2 } as const;

/** One bond, or the weak hold between two sheets as a dotted line. */
function StrokeLine({ stroke }: { stroke: Stroke }) {
  const { kind, from, to } = stroke;
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      stroke={kind === "broken" ? CUT : "currentColor"}
      strokeWidth={WIDTHS[kind]}
      strokeDasharray={kind === "hold" ? "2 4" : undefined}
      opacity={kind === "broken" ? 1 : nearness((from.far + to.far) / 2)}
    />
  );
}

/** The plane of the cut, as a sheet of glass through the whole piece. */
function CutPlane({ atoms, turn }: { atoms: readonly Place[]; turn: number }) {
  const across = Math.max(...atoms.map(([x]) => Math.abs(x)));
  const deep = Math.max(...atoms.map(([, y]) => Math.abs(y)));
  const corners: Place[] = [
    [-across, -deep, 0],
    [across, -deep, 0],
    [across, deep, 0],
    [-across, deep, 0],
  ];
  const points = corners.map((corner) => seen(corner, turn)).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`);
  return <polygon points={points.join(" ")} fill={CUT} fillOpacity={0.16} stroke={CUT} strokeDasharray="5 4" />;
}

/** The piece of crystal: strong bonds as bars, the hold between the sheets dotted, the cut and what it breaks in orange. */
export function CrystalView({ shown, pull, turn }: { shown: CarbonFigures; pull: number; turn: number }) {
  const { t } = useTranslation();
  const strokes = strokesOf(shown, pull, turn);
  const dots = shown.atoms.map(([x, y, z], i) => ({ i, at: seen([x, y, z + (Math.sign(z) * pull) / 2], turn) }));
  // What lies further back is drawn first; an atom covers the ends of its bonds.
  const items = [
    ...strokes.map((stroke) => ({
      far: (stroke.from.far + stroke.to.far) / 2 + 40,
      drawn: <StrokeLine key={stroke.key} stroke={stroke} />,
    })),
    ...dots.map(({ i, at }) => ({
      far: at.far,
      drawn: <circle key={`a${i}`} cx={at.x} cy={at.y} r={5} fill="currentColor" opacity={nearness(at.far)} />,
    })),
  ].sort((a, b) => b.far - a.far);
  const foot = VIEW.size - 12;
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size}`}
      role="img"
      aria-label={t(`experiments.diamond.${shown.neighbours === 4 ? "view_diamond" : "view_graphite"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <CutPlane atoms={shown.atoms} turn={turn} />
      {items.map(({ drawn }) => drawn)}
      <line x1={12} x2={12 + SCALE_PM * VIEW.scale} y1={foot} y2={foot} stroke="currentColor" strokeWidth={2} />
      <text x={12} y={foot - 7} fontSize={12} className="fill-current">
        {`${SCALE_PM}\u00a0pm`}
      </text>
    </svg>
  );
}

/** Four bars, each under its name; so many units of the drawing a J/m². */
const BARS = { width: 360, left: 12, row: 44, top: 18, tall: 15, unit: 13.5 };

/** What it takes to part the crystal at each of the four cuts, J/m². */
export function CutsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const energies = useMemo(() => CUTS.map((cut) => figures({ cut, sheets_pm: SHEETS_PM }).energy ?? 0), []);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.row * CUTS.length + 6}`}
      role="img"
      aria-label={t("experiments.diamond.view_cuts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {CUTS.map((cut, i) => {
        const y = BARS.top + i * BARS.row;
        const long = energies[i] * BARS.unit;
        return (
          <g key={cut} fontSize={12}>
            <text x={BARS.left} y={y} className="fill-current">
              {t(`experiments.diamond.bars.${cut}`)}
            </text>
            <rect x={BARS.left} y={y + 5} width={long} height={BARS.tall} fill={CUT} />
            <text x={BARS.left + long + 6} y={y + 17} className="fill-current">
              {`${formatNumber(energies[i], energies[i] < 1 ? 2 : 1, locale)}\u00a0J/m²`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
