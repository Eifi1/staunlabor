/**
 * The drawings of the page of caraway and mint: `TwinsView`, `FormulaView`, `TallyView`.
 *
 * Apart from `mirrormolecule-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `mirrormolecule-sections.tsx` the text
 * below it. Every place and count drawn is the port's (`simulate/mirrormolecule.ts`); only the
 * structural formula is laid out here.
 */

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CORNERS,
  figures,
  image,
  MOLECULES,
  MOST_TILT_DEG,
  tally,
  turned,
  type MoleculeName,
  type Pose,
  type RightOne,
  type Setup,
  type Vec3,
} from "./simulate/mirrormolecule";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two molecules' drawing: its size, where their middles stand, a bond's length, the balls' size. */
const VIEW = { width: 360, height: 208, left: 90, right: 270, y: 110, bond: 58, core: 12, ball: 14 } as const;
/** Both are looked at a little from above, so that the front ball stands clear of the middle. */
const FROM_ABOVE: Pose = { turn_deg: 0, tilt_deg: 18, roll_deg: 0 };
/** How far a drag turns the molecule: degrees a pixel. */
const DEGREES_PER_PIXEL = 0.6;

const fixed = (x: number) => x.toFixed(1);
/** Nearer is a little bigger. */
const near = (depth: number) => 1 + 0.12 * depth;

/** A direction's place in the drawing, about a molecule's middle, and how near it is. */
function spot(p: Vec3, middle: number) {
  const [x, y, z] = turned(p, FROM_ABOVE);
  const size = VIEW.bond * near(z);
  return { x: middle + x * size, y: VIEW.y - y * size, z };
}

/** Dragging turns the molecule: sideways on any pointer, up and down with a mouse, since a
 *  finger's way up and down is the page's scrolling. */
function useTurning(pose: Pose, onTurn?: (next: Pose) => void) {
  const drag = useRef<{ x: number; y: number; pose: Pose; mouse: boolean } | null>(null);
  if (!onTurn) return {};
  const up = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      drag.current = { x: e.clientX, y: e.clientY, pose, mouse: e.pointerType === "mouse" };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const start = drag.current;
      if (!start) return;
      const turn = start.pose.turn_deg + (e.clientX - start.x) * DEGREES_PER_PIXEL;
      const tilt = start.pose.tilt_deg + (start.mouse ? (e.clientY - start.y) * DEGREES_PER_PIXEL : 0);
      onTurn({
        ...start.pose,
        turn_deg: ((((turn + 180) % 360) + 360) % 360) - 180,
        tilt_deg: Math.max(-MOST_TILT_DEG, Math.min(MOST_TILT_DEG, tilt)),
      });
    },
    onPointerUp: up,
    onPointerCancel: up,
  };
}

/** A neighbour: a ball in its rank's colour with its rank in it. */
function Neighbour({ x, y, r, rank, colour }: { x: number; y: number; r: number; rank: number; colour: string }) {
  return (
    <g>
      <circle cx={fixed(x)} cy={fixed(y)} r={fixed(r)} fill="var(--bg-surface-2)" />
      <circle
        cx={fixed(x)}
        cy={fixed(y)}
        r={fixed(r)}
        fill={colour}
        fillOpacity={0.3}
        stroke={colour}
        strokeWidth={2.5}
      />
      <text
        x={fixed(x)}
        y={fixed(y + 5)}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current text-primary"
      >
        {rank}
      </text>
    </g>
  );
}

/** A carbon atom and its four neighbours, the farther ones behind. */
function Molecule({ places, ranks, middle }: { places: readonly Vec3[]; ranks: readonly number[]; middle: number }) {
  const hue = useChartHue();
  const drawn: { depth: number; what: ReactNode }[] = places.map((p, i) => {
    const { x, y, z } = spot(p, middle);
    const what = (
      <g key={i}>
        <line
          x1={middle}
          y1={VIEW.y}
          x2={fixed(x)}
          y2={fixed(y)}
          stroke="currentColor"
          strokeWidth={5}
          strokeOpacity={0.7}
        />
        <Neighbour x={x} y={y} r={VIEW.ball * near(z)} rank={ranks[i]} colour={hue(ranks[i] - 1)} />
      </g>
    );
    return { depth: z, what };
  });
  drawn.push({
    depth: 0,
    what: (
      <g key="core">
        <circle cx={middle} cy={VIEW.y} r={VIEW.core} className="fill-current" />
        <text x={middle} y={VIEW.y + 4.5} fontSize={13} fontWeight={600} textAnchor="middle" fill="var(--bg-surface-2)">
          C
        </text>
      </g>
    ),
  });
  drawn.sort((a, b) => a.depth - b.depth);
  return <g>{drawn.map(({ what }) => what)}</g>;
}

/** The left molecule's places on the right one: empty dashed rings with the rank that belongs there. */
function Places({ ranks }: { ranks: readonly number[] }) {
  const hue = useChartHue();
  return (
    <g>
      {CORNERS.map((corner, i) => {
        const { x, y } = spot(corner, VIEW.right);
        return (
          <g key={i}>
            <circle
              cx={fixed(x)}
              cy={fixed(y)}
              r={20}
              fill="none"
              stroke={hue(ranks[i] - 1)}
              strokeWidth={1.8}
              strokeDasharray="4 3"
            />
            <text x={fixed(x)} y={fixed(y + 4)} fontSize={12} textAnchor="middle" className="fill-current">
              {ranks[i]}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** A tick beside every ball that has found its like. */
function Ticks({ places, fitting }: { places: readonly Vec3[]; fitting: readonly boolean[] }) {
  return (
    <g
      fill="none"
      className="stroke-current text-primary"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {places.map((p, i) => {
        const { x, y } = spot(p, VIEW.right);
        return fitting[i] && <path key={i} d={`M${fixed(x + 20)},${fixed(y - 9)}l4,4l7,-9`} />;
      })}
    </g>
  );
}

/**
 * The molecule on the left, the mirror, and on the right its image or a copy as the reader has
 * turned it, with the left one's four places as dashed rings. Dragged, the right one turns.
 */
export function TwinsView({ setup, onTurn }: { setup: Setup; onTurn?: (next: Pose) => void }) {
  const { t } = useTranslation();
  const turning = useTurning(setup, onTurn);
  const ranks = MOLECULES[setup.molecule];
  const places = image(setup.right).map((p) => turned(p, setup));
  const name = (side: string) => t(`experiments.mirrormolecule.names.${setup.molecule}.${side}`);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mirrormolecule.view_twins")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
      {...turning}
    >
      <g fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current text-primary">
        <text x={VIEW.left} y={18}>
          {name("left")}
        </text>
        <text x={VIEW.right} y={18}>
          {name(setup.right === "mirror" ? "right" : "left")}
        </text>
      </g>
      {setup.right === "mirror" && (
        <g>
          <line x1={180} y1={28} x2={180} y2={188} stroke="currentColor" strokeWidth={2} strokeDasharray="7 4" />
          <text x={180} y={203} fontSize={12} textAnchor="middle" className="fill-current">
            {t("experiments.mirrormolecule.mirror")}
          </text>
        </g>
      )}
      <Molecule places={CORNERS} ranks={ranks} middle={VIEW.left} />
      <Places ranks={ranks} />
      <Molecule places={places} ranks={ranks} middle={VIEW.right} />
      <Ticks places={places} fitting={figures(setup).fitting} />
    </svg>
  );
}

/** What the numbers stand for: the four neighbours of each molecule by rank. */
const GROUPS: Readonly<Record<MoleculeName, readonly string[]>> = {
  carvone: ["C(CH₃)=CH₂", "CH₂–C=O", "CH₂–CH=C", "H"],
  alanine: ["NH₂", "COOH", "CH₃", "H"],
  glycine: ["NH₂", "COOH", "H"],
};

/** The list under the drawing: number, colour, group of atoms. */
export function NeighbourList({ molecule }: { molecule: MoleculeName }) {
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-secondary">
      {GROUPS[molecule].map((group, i) => (
        <li key={group} className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            aria-hidden
            className="inline-block size-3 rounded-full border-2"
            style={{ borderColor: hue(i), backgroundColor: `color-mix(in srgb, ${hue(i)} 30%, transparent)` }}
          />
          {`${i + 1}: ${group}`}
        </li>
      ))}
    </ul>
  );
}

/** Caraway's structural formula, laid out about its ring's middle; its mirror image is drawn from the same points. */
const RING = { x: 92, y: 88, r: 34, height: 212 } as const;

/** One of the two formulas: `side` 1 as laid out, −1 in the mirror. */
function Formula({ side }: { side: 1 | -1 }) {
  const hue = useChartHue();
  const half = RING.r / 2;
  const wide = (RING.r * Math.sqrt(3)) / 2;
  const at = (x: number, y: number) => `${fixed(side === 1 ? RING.x + x : 360 - RING.x - x)},${fixed(RING.y + y)}`;
  const line = (...points: [number, number][]) => `M${points.map(([x, y]) => at(x, y)).join("L")}`;
  // Clockwise from the top: the atom with CH₃, C=O, CH₂, the centre, CH₂, CH=.
  const ring: [number, number][] = [
    [0, -RING.r],
    [wide, -half],
    [wide, half],
    [0, RING.r],
    [-wide, half],
    [-wide, -half],
  ];
  const branch = RING.r + 32;
  const [cx, cy] = at(0, RING.r).split(",");
  const [ox, oy] = at(wide + 31, -half - 18).split(",");
  return (
    <g fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
      <path d={`${line(...ring)}Z`} />
      <path d={line([0, -RING.r], [0, -RING.r - 28])} />
      {/* The double bonds: in the ring, to the oxygen, in the branch. */}
      <path d={line([-5, -RING.r + 9], [-wide + 6, -half + 3])} />
      <path d={line([wide, -half], [wide + 21, -half - 12])} />
      <path d={line([wide - 2.5, -half - 5], [wide + 18.5, -half - 17])} />
      <path d={line([-27, branch + 16], [0, branch], [27, branch + 16])} />
      <path d={line([-24, branch + 20.5], [0, branch + 6])} />
      <path d={`${line([0, RING.r], [-5, branch], [5, branch])}Z`} fill="currentColor" strokeWidth={0.5} />
      <circle cx={cx} cy={cy} r={6} fill="var(--bg-surface-2)" stroke={hue(0)} strokeWidth={3} />
      <text
        x={ox}
        y={oy}
        dy={5}
        fontSize={15}
        fontWeight={600}
        textAnchor="middle"
        stroke="none"
        className="fill-current"
      >
        O
      </text>
    </g>
  );
}

/** Carvone's formula and its mirror image, the carbon atom with four different neighbours ringed. */
export function FormulaView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 360 ${RING.height}`}
      role="img"
      aria-label={t("experiments.mirrormolecule.view_formula")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={180} y1={14} x2={180} y2={184} stroke="currentColor" strokeWidth={2} strokeDasharray="7 4" />
      <Formula side={1} />
      <Formula side={-1} />
      <g fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current text-primary">
        <text x={90} y={202}>
          {t("experiments.mirrormolecule.names.carvone.left")}
        </text>
        <text x={270} y={202}>
          {t("experiments.mirrormolecule.names.carvone.right")}
        </text>
      </g>
    </svg>
  );
}

/** The twelve grips' chart: where its groups stand, the bars' width, the foot, a grip's height. */
const CHART = { width: 360, height: 196, first: 44, apart: 68, bar: 22, base: 146, grip: 12 } as const;

/** How many of the twelve grips let none to four neighbours fit, for the copy and for the mirror image. */
export function TallyView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.mirrormolecule.chart.${key}`);
  const rows: { right: RightOne; colour: string; counts: number[] }[] = [
    { right: "copy", colour: hue(1), counts: tally("carvone", "copy") },
    { right: "mirror", colour: hue(0), counts: tally("carvone", "mirror") },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mirrormolecule.view_tally")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ right, colour, counts }, row) => (
        <g key={right} fontSize={12}>
          <rect x={14 + 170 * row} y={10} width={12} height={12} rx={2} fill={colour} />
          <text x={32 + 170 * row} y={20.5} className="fill-current">
            {c(right)}
          </text>
          {counts.map((count, fits) => {
            const x = CHART.first + CHART.apart * fits + (row - 1) * (CHART.bar + 2);
            const top = CHART.base - CHART.grip * count;
            return (
              <g key={fits}>
                <rect x={x} y={top} width={CHART.bar} height={CHART.base - top} rx={2} fill={colour} />
                <text x={x + CHART.bar / 2} y={top - 4} textAnchor="middle" className="fill-current text-primary">
                  {count}
                </text>
              </g>
            );
          })}
        </g>
      ))}
      <line x1={12} y1={CHART.base} x2={348} y2={CHART.base} stroke="currentColor" strokeWidth={1.2} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {[0, 1, 2, 3, 4].map((fits) => (
          <text key={fits} x={CHART.first + CHART.apart * fits} y={CHART.base + 17}>
            {fits}
          </text>
        ))}
        <text x={CHART.width / 2} y={CHART.height - 10}>
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}
