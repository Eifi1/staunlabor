/**
 * The drawings of the page of the bent water: `MoleculeView`, `PushView`.
 *
 * Apart from `molecules-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `molecules-sections.tsx` the text
 * below it, `molecules-camera.ts` how the molecule is looked at, and this file the
 * drawings. Every place and angle drawn is the port's (`simulate/molecules.ts`).
 */

import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { arc, seen, type Frame, type Turn } from "./molecules-camera";
import {
  bondSum,
  deepest,
  LEAST_PUSH,
  look,
  MEASURED,
  MOST_PUSH,
  type Molecule,
  type Shell,
  type Vec3,
} from "./simulate/molecules";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the atom in the middle, the lone pairs, the angle; ammonia's curve. */
const CORE_HUE = 0;
const LONE_HUE = 1;
const ONE_HUE = 2;

/** The molecule's drawing: its size, its middle, a bond's length, the atoms' sizes. */
const VIEW = { width: 340, height: 268, x: 170, y: 122, bond: 84, core: 23, atom: 17, legend: 252 } as const;
/** A lone pair's lobe, in bonds: its middle, half its length, half its width. */
const LOBE = { at: 0.62, long: 0.37, wide: 0.2 } as const;
/** The arrow of the bonds' sum in its corner. */
const SUM = { x: 42, y: 50, bond: 21 } as const;
/** A label's halo in the frame's colour, so it reads over the lines under it. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3.5, paintOrder: "stroke" } as const;
/** How far a drag turns the molecule: degrees a pixel. */
const DEGREES_PER_PIXEL = 0.6;
const MOST_TILT = 80;

const fixed = (x: number) => x.toFixed(1);
/** Nearer is a little bigger. */
const near = (depth: number) => 1 + 0.12 * depth;

/** Dragging turns the molecule: sideways on any pointer, up and down with a mouse, since a
 *  finger's way up and down is the page's scrolling. */
function useTurning(turn: Turn, onTurn?: (next: Turn) => void) {
  const drag = useRef<{ x: number; y: number; turn: Turn; mouse: boolean } | null>(null);
  if (!onTurn) return {};
  const up = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      drag.current = { x: e.clientX, y: e.clientY, turn, mouse: e.pointerType === "mouse" };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const start = drag.current;
      if (!start) return;
      const yaw = start.turn.yaw + (e.clientX - start.x) * DEGREES_PER_PIXEL;
      const pitch = start.turn.pitch + (start.mouse ? (e.clientY - start.y) * DEGREES_PER_PIXEL : 0);
      onTurn({
        yaw: ((((yaw + 180) % 360) + 360) % 360) - 180,
        pitch: Math.max(-MOST_TILT, Math.min(MOST_TILT, pitch)),
      });
    },
    onPointerUp: up,
    onPointerCancel: up,
  };
}

/** An atom: a ball with a light on it. */
function Ball({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <>
      <circle cx={fixed(x)} cy={fixed(y)} r={fixed(r)} fill={fill} stroke="var(--bg-surface-2)" strokeWidth={1} />
      <circle cx={fixed(x - 0.3 * r)} cy={fixed(y - 0.35 * r)} r={fixed(0.3 * r)} fill="#fff" fillOpacity={0.45} />
    </>
  );
}

/** A lone pair: a cloud from the middle out, foreshortened as it turns away, its two electrons in it. */
function Lobe({ at: [x, y, z], colour }: { at: Vec3; colour: string }) {
  const across = Math.sqrt(x * x + y * y);
  const half = Math.sqrt((LOBE.long * across) ** 2 + LOBE.wide ** 2 * (1 - across * across));
  const size = VIEW.bond * near(z);
  const turn = (Math.atan2(-y, x) * 180) / Math.PI;
  const place = `translate(${fixed(VIEW.x + LOBE.at * x * size)} ${fixed(VIEW.y - LOBE.at * y * size)}) rotate(${fixed(turn)})`;
  return (
    <g transform={place}>
      <ellipse
        rx={fixed(half * size)}
        ry={fixed(LOBE.wide * size)}
        fill={colour}
        fillOpacity={0.4}
        stroke={colour}
        strokeWidth={1.4}
      />
      <circle cx={fixed(0.12 * across * size)} cy={-6} r={3} fill={colour} />
      <circle cx={fixed(0.12 * across * size)} cy={6} r={3} fill={colour} />
    </g>
  );
}

/** The bonds' sum as an arrow in the corner, turned with the molecule; a ring where they cancel. */
function SumArrow({ sum }: { sum: Vec3 }) {
  const { t } = useTranslation();
  const [x, y] = [SUM.bond * sum[0], -SUM.bond * sum[1]];
  const size = Math.hypot(x, y);
  const none = Math.hypot(...sum) < 0.02;
  const [ux, uy] = size > 0 ? [x / size, y / size] : [0, 0];
  const at = (along: number, aside: number) =>
    `${fixed(SUM.x + x / 2 + along * ux - aside * uy)},${fixed(SUM.y + y / 2 + along * uy + aside * ux)}`;
  return (
    <g>
      {none ? (
        <circle cx={SUM.x} cy={SUM.y} r={4} fill="none" stroke="currentColor" strokeWidth={2} />
      ) : (
        <g stroke="currentColor" strokeWidth={2} strokeLinecap="round" fill="none">
          <path d={`M${fixed(SUM.x - x / 2)},${fixed(SUM.y - y / 2)}L${at(0, 0)}`} />
          {size > 6 && <path d={`M${at(-6, 4)}L${at(0, 0)}L${at(-6, -4)}`} />}
        </g>
      )}
      <text x={8} y={15} fontSize={10.5} className="fill-current">
        {t("experiments.molecules.legend.sum")}
      </text>
    </g>
  );
}

/** What stands for what, under the molecule. */
function Legend({ lone }: { lone: string }) {
  const { t } = useTranslation();
  return (
    <g fontSize={11}>
      <circle cx={22} cy={VIEW.legend - 4} r={7} className="fill-current" />
      <text x={34} y={VIEW.legend} className="fill-current">
        {t("experiments.molecules.legend.atom")}
      </text>
      <ellipse cx={188} cy={VIEW.legend - 4} rx={13} ry={7} fill={lone} fillOpacity={0.4} stroke={lone} />
      <circle cx={188} cy={VIEW.legend - 7} r={1.8} fill={lone} />
      <circle cx={188} cy={VIEW.legend - 1} r={1.8} fill={lone} />
      <text x={207} y={VIEW.legend} className="fill-current">
        {t("experiments.molecules.legend.lone")}
      </text>
    </g>
  );
}

/**
 * The molecule in space: the atom in the middle, a stick and a ball for every bond, a cloud
 * for every lone pair, the farther ones behind; the smallest angle between two bonds, and in
 * the corner the bonds' sum. Dragged, it turns.
 */
export function MoleculeView({
  places,
  bonds,
  pair,
  frame,
  turn,
  onTurn,
}: {
  places: readonly Vec3[];
  bonds: number;
  /** The two bonds whose angle is written in. */
  pair: readonly [number, number];
  frame: Frame;
  turn: Turn;
  onTurn?: (next: Turn) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const turning = useTurning(turn, onTurn);
  const to = (p: Vec3) => seen(p, frame, turn);
  const spot = ([x, y, z]: Vec3, far: number) => {
    const size = far * VIEW.bond * near(far * z);
    return [VIEW.x + x * size, VIEW.y - y * size] as const;
  };
  const [first, second] = [places[pair[0]], places[pair[1]]];
  const way = arc(first, second, [-frame[1][0], -frame[1][1], -frame[1][2]]);
  const [lx, ly] = spot(to(way[8]), 0.66);
  const cosine = Math.max(-1, Math.min(1, first[0] * second[0] + first[1] * second[1] + first[2] * second[2]));
  const angle = (Math.acos(cosine) * 180) / Math.PI;

  const drawn: { depth: number; what: ReactNode }[] = places.map((p, i) => {
    const at = to(p);
    if (i >= bonds) return { depth: at[2], what: <Lobe key={i} at={at} colour={hue(LONE_HUE)} /> };
    const [x, y] = spot(at, 1);
    // From the middle ball's face, not its middle: a bond towards the reader starts in front of it.
    const [x0, y0] = spot(at, (0.9 * VIEW.core) / VIEW.bond);
    const what = (
      <g key={i}>
        <line x1={fixed(x0)} y1={fixed(y0)} x2={fixed(x)} y2={fixed(y)} stroke="currentColor" strokeWidth={8} />
        <Ball x={x} y={y} r={VIEW.atom * near(at[2])} fill="currentColor" />
      </g>
    );
    return { depth: at[2], what };
  });
  drawn.push({ depth: 0, what: <Ball key="core" x={VIEW.x} y={VIEW.y} r={VIEW.core} fill={hue(CORE_HUE)} /> });
  drawn.sort((a, b) => a.depth - b.depth);

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.molecules.view_molecule")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
      {...turning}
    >
      {drawn.map(({ what }) => what)}
      <polyline
        points={way.map((p) => spot(to(p), 0.46).map(fixed).join(",")).join(" ")}
        fill="none"
        className="stroke-current text-primary"
        strokeWidth={1.6}
      />
      <text
        x={fixed(lx)}
        y={fixed(ly + 5)}
        fontSize={15}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current text-primary"
        {...HALO}
      >
        {`${formatNumber(angle, 1, locale)}°`}
      </text>
      <SumArrow sum={to(bondSum(places, bonds))} />
      <Legend lone={hue(LONE_HUE)} />
    </svg>
  );
}

/** The trick's chart: its frame, the angles it shows, and how far apart its points are. */
const CHART = { width: 340, height: 236, left: 34, right: 328, top: 26, base: 192, low: 88, high: 112 } as const;
const PUSHES = Array.from({ length: 31 }, (_, k) => LEAST_PUSH + 0.05 * k);

/** The smallest angle between two bonds over how hard the lone pairs push. */
const curveOf = (bonds: number, lone: number) =>
  PUSHES.map((push) => {
    const shell: Shell = { bonds, lone, push };
    const { places, energy } = deepest(shell);
    return look(shell, places, energy).angles_deg[0];
  });

/** At which push a falling curve passes an angle. */
function pushAt(curve: readonly number[], angle: number): number {
  const k = Math.max(
    1,
    curve.findIndex((v) => v <= angle),
  );
  return PUSHES[k] - (0.05 * (angle - curve[k])) / (curve[k - 1] - curve[k]);
}

/**
 * The angle over the push of a lone pair, for one lone pair and for two, and the measured
 * molecules where their angle lies on its curve: water and ammonia at the same push, two
 * others far off.
 */
export function PushView({ push }: { push: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.molecules.chart.${key}`);
  const curves = useMemo(
    () => [
      { key: "two", curve: curveOf(2, 2), colour: LONE_HUE, real: MEASURED["2,2"] },
      { key: "one", curve: curveOf(3, 1), colour: ONE_HUE, real: MEASURED["3,1"] },
    ],
    [],
  );
  const x = (s: number) => CHART.left + ((s - LEAST_PUSH) / (MOST_PUSH - LEAST_PUSH)) * (CHART.right - CHART.left);
  const y = (angle: number) => CHART.base - ((angle - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.molecules.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[90, 95, 100, 105, 110].map((angle) => (
        <g key={angle}>
          <line
            x1={CHART.left}
            y1={y(angle)}
            x2={CHART.right}
            y2={y(angle)}
            stroke="currentColor"
            strokeOpacity={0.18}
          />
          <text x={CHART.left - 5} y={y(angle) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(angle, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[1, 1.5, 2, 2.5].map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <line x1={x(push)} y1={CHART.top} x2={x(push)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <text x={x(push)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
        {formatNumber(push, 2, locale)}
      </text>
      {curves.map(({ key, curve, colour, real }) => (
        <g key={key}>
          <polyline
            points={curve.map((angle, k) => `${fixed(x(PUSHES[k]))},${fixed(y(angle))}`).join(" ")}
            fill="none"
            stroke={hue(colour)}
            strokeWidth={2.2}
          />
          {real.map(({ formula, angle_deg }: Molecule) => {
            const [px, py] = [x(pushAt(curve, angle_deg!)), y(angle_deg!)];
            const left = key === "two";
            return (
              <g key={formula}>
                <circle cx={fixed(px)} cy={fixed(py)} r={4.5} fill={hue(colour)} />
                <text
                  x={fixed(px + (left ? -7 : 7))}
                  y={fixed(py + (left ? 13 : -6))}
                  fontSize={12}
                  textAnchor={left ? "end" : "start"}
                  className="fill-current text-primary"
                  {...HALO}
                >
                  {formula}
                </text>
              </g>
            );
          })}
          <text
            x={fixed(x(key === "two" ? 1.8 : 2.08))}
            y={fixed(key === "two" ? y(curve[16]) + 17 : y(curve[21]) - 7)}
            fontSize={10.5}
            textAnchor={key === "two" ? "end" : "start"}
            className="fill-current"
            {...HALO}
          >
            {c(key)}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={10.5} className="fill-current">
        {c("axis_angle")}
      </text>
      <text x={CHART.right} y={CHART.height - 10} fontSize={10.5} textAnchor="end" className="fill-current">
        {c("axis_push")}
      </text>
    </svg>
  );
}
