/**
 * The drawing of the kites-and-darts page: `PatchView`, the patch from above,
 * kites and darts filled, the halves at the rim cut along their axes, and on
 * request the vertices of one figure ringed, Penrose's arcs or the halves'
 * axes drawn on the tiles.
 *
 * Apart from `penrose-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `penrose-sections.tsx`
 * the text below it, and this file the drawing. Every corner is the port's
 * (`simulate/penrose.ts`); what is worked out here is only how to draw it:
 * which halves make a whole tile, and the arcs.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { KITE, PHI, patch, vertices, xy, type Figure, type Half, type Point, type Start } from "./simulate/penrose";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the kites, the darts, a ringed figure; and the arcs' two kinds. */
export const KITE_HUE = 2;
export const DART_HUE = 4;
const RING_HUE = 1;
const MAJOR_HUE = 3;
const MINOR_HUE = 0;

/** What the tiles carry: nothing, Penrose's arcs, or the halves' axes. */
export type Marks = "none" | "arcs" | "halves";

/** The patch reaches 1 from its middle; the drawing a little more. */
const REACH = 1.04;

/** A number for a path, a ten-thousandth of the patch's radius: below a pixel
 *  even at the largest zoom. */
const n = (v: number) => v.toFixed(4);
/** A point on the screen: y downwards. */
const screen = (p: Point): [number, number] => {
  const [x, y] = xy(p);
  return [x, -y];
};
const at = ([x, y]: [number, number]) => `${n(x)} ${n(y)}`;

interface Drawn {
  kites: string;
  darts: string;
  axes: string;
}

/** The patch as paths: each whole tile one polygon (head or notch, a side
 *  corner, tail or tip, the other side corner), a half alone at the rim a
 *  triangle; and the halves' axes. */
function drawn(halves: readonly Half[]): Drawn {
  const pairs = new Map<string, Half[]>();
  for (const h of halves) {
    const key = `${h.kind}|${[h.a.join(), h.b.join()].sort().join("|")}`;
    const found = pairs.get(key);
    if (found) found.push(h);
    else pairs.set(key, [h]);
  }
  const paths: Record<string, string[]> = { kite: [], dart: [] };
  const axes: string[] = [];
  for (const pair of pairs.values()) {
    const [one, other] = pair;
    const corners = other ? [one.a, one.c, one.b, other.c] : [one.a, one.b, one.c];
    paths[one.kind].push(`M${corners.map((p) => at(screen(p))).join("L")}Z`);
    axes.push(`M${at(screen(one.a))}L${at(screen(one.b))}`);
  }
  return { kites: paths.kite.join(""), darts: paths.dart.join(""), axes: axes.join("") };
}

/** One arc round `centre` at `radius`, from the line towards `from` to the
 *  line towards `to`, the shorter way round. */
function arc(centre: Point, from: Point, to: Point, radius: number): string {
  const [cx, cy] = screen(centre);
  const unit = (p: Point): [number, number] => {
    const [x, y] = screen(p);
    const d = Math.hypot(x - cx, y - cy);
    return [(x - cx) / d, (y - cy) / d];
  };
  const [ux, uy] = unit(from);
  const [vx, vy] = unit(to);
  const sweep = ux * vy - uy * vx > 0 ? 1 : 0;
  const start: [number, number] = [cx + radius * ux, cy + radius * uy];
  const end: [number, number] = [cx + radius * vx, cy + radius * vy];
  return `M${at(start)}A${n(radius)} ${n(radius)} 0 0 ${sweep} ${at(end)}`;
}

/** Penrose's arcs, as Wikipedia's figures draw them: on a kite round its head
 *  at `1/φ` of the long side and round its tail at `1/φ²`; on a dart round its
 *  tip at `1/φ²` and round its notch at `1/φ³`. Each half draws its half of
 *  each arc, from its axis to its outer side. */
function arcs(halves: readonly Half[]): { major: string; minor: string } {
  const major: string[] = [];
  const minor: string[] = [];
  for (const h of halves) {
    const [ax, ay] = xy(h.a);
    const [bx, by] = xy(h.b);
    const axis = Math.hypot(bx - ax, by - ay);
    if (h.kind === KITE) {
      major.push(arc(h.a, h.b, h.c, axis / PHI));
      minor.push(arc(h.b, h.a, h.c, axis / PHI ** 2));
    } else {
      // A dart's axis is its short side: its long side is φ times it.
      major.push(arc(h.b, h.a, h.c, axis / PHI));
      minor.push(arc(h.a, h.b, h.c, axis / PHI ** 2));
    }
  }
  return { major: major.join(""), minor: minor.join("") };
}

/** The patch from above: kites and darts, ringed vertices, arcs or axes. */
export function PatchView({
  start,
  steps,
  marks = "none",
  figure = null,
  zoom = 1,
}: {
  start: Start;
  steps: number;
  marks?: Marks;
  figure?: Figure | null;
  zoom?: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const halves = patch(start, steps);
  const paths = useMemo(() => drawn(halves), [halves]);
  const decor = useMemo(() => (marks === "arcs" ? arcs(halves) : null), [halves, marks]);
  const ringed = useMemo(
    () => (figure ? vertices(start, steps).filter((v) => v.figure === figure) : []),
    [start, steps, figure],
  );
  const side = PHI ** -steps;
  const reach = REACH / zoom;
  return (
    <svg
      viewBox={`${n(-reach)} ${n(-reach)} ${n(2 * reach)} ${n(2 * reach)}`}
      role="img"
      aria-label={t("experiments.penrose.view_patch")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <path d={paths.kites} fill={hue(KITE_HUE)} fillOpacity={0.55} />
      <path d={paths.darts} fill={hue(DART_HUE)} fillOpacity={0.75} />
      <path
        d={`${paths.kites}${paths.darts}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={steps > 5 ? 0.5 : 1}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {marks === "halves" && (
        <path
          d={paths.axes}
          fill="none"
          stroke="currentColor"
          strokeWidth={0.6}
          strokeDasharray="2 2"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {decor && (
        <>
          <path
            d={decor.major}
            fill="none"
            stroke={hue(MAJOR_HUE)}
            strokeWidth={1.6}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={decor.minor}
            fill="none"
            stroke={hue(MINOR_HUE)}
            strokeWidth={1.2}
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
      {ringed.map((v) => (
        <circle
          key={`${n(v.x)},${n(v.y)}`}
          cx={v.x}
          cy={-v.y}
          r={0.42 * side}
          fill={hue(RING_HUE)}
          fillOpacity={0.35}
          stroke={hue(RING_HUE)}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

/** Which colour is which tile, under the patch. */
export function TileLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.penrose.play.${key}`);
  const tiles = [
    { key: "kite", label: p("kites"), color: hue(KITE_HUE) },
    { key: "dart", label: p("darts"), color: hue(DART_HUE) },
  ];
  return <StaticLegend entries={seriesLegendEntries(tiles)} />;
}
