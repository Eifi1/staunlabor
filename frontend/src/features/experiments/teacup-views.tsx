/**
 * The drawings of the tea leaves' page: `TopView`, the cup from above with its
 * flakes, and `SideView`, the cup cut through the middle with the secondary
 * flow and the floor's layer.
 *
 * Apart from `teacup-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `teacup-sections.tsx` the text below it, and this file the drawings.
 *
 * The engine's angles count counterclockwise seen from above, as the drawing
 * shows them: `x` to the right, `y` up the screen. Every arrow is the engine's
 * flow at its place, scaled to what the speed set starts with, so an arrow
 * shrinking is the flow slowing, not the scale changing.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CUP_RADIUS_M,
  DEEPEST_M,
  FLAKE_LIFT_M,
  PEAK_INFLOW,
  SLIP_M_S,
  coreFlow,
  frameRate,
  layerFlow,
  layerM,
  rateRadS,
  upflowMS,
  waterRate,
  type Cup,
  type Spin,
  type Tea,
} from "./simulate/teacup";
import { STAGE, VIEW_FRAME } from "./stage";

/** The view from above: 300 px square, the cup's floor 135 px across its radius. */
const TOP = { size: 300, c: 150, r: 135 } as const;
const TOP_PX = TOP.r / CUP_RADIUS_M;
/** The cut: 300 by 260 px, 1100 px a metre, the floor 15 px above the foot. */
const SIDE = { width: 300, height: 260, px: 1100, floor: 245 } as const;
/** The glass's rim: a centimetre above the deepest water the slider sets. */
const GLASS_TOP = SIDE.floor - (DEEPEST_M + 0.01) * SIDE.px;
/** How much thicker the cut draws the floor's layer than it is: at 30 turns a minute 0.57 mm, 11 px. */
export const LAYER_DRAWN = 20;
/** The flakes' colours, as the exhibit's coloured flakes, and the flow's. */
const FLAKE_HUES = [0, 2, 3, 5] as const;
const FLOOR_HUE = 1;
const CORE_HUE = 4;
/** The arrows' longest, px, for the flow the speed set starts with. */
const ARROW_PX = 26;

/** The flow the cup shows `t` after the press: the water's turn over the floor, the rate that sets the layer. */
function flowNow(cup: Cup, spin: Spin, t: number) {
  const water = waterRate(cup, spin, t);
  return { water, lag: water - spin.cup_rad_s, rate: frameRate(spin, water) };
}

/** An arrow from `(x1, y1)` to `(x2, y2)`, its head drawn as a path; nothing if it is too short to see. */
function Arrow({
  x1,
  y1,
  x2,
  y2,
  color,
  dashed = false,
}: Record<"x1" | "y1" | "x2" | "y2", number> & { color: string; dashed?: boolean }) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 2) return null;
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const head = Math.min(5, length / 2);
  const back = [x2 - ux * head, y2 - uy * head];
  return (
    <g stroke={color} fill={color} strokeWidth={1.6} strokeLinecap="round">
      <line x1={x1} y1={y1} x2={back[0]} y2={back[1]} strokeDasharray={dashed ? "3 3" : undefined} />
      <path
        d={`M ${x2} ${y2} L ${back[0] - uy * head * 0.6} ${back[1] + ux * head * 0.6} L ${back[0] + uy * head * 0.6} ${back[1] - ux * head * 0.6} Z`}
        stroke="none"
      />
    </g>
  );
}

const onTop = (r: number, angle: number): [number, number] => [
  TOP.c + r * TOP_PX * Math.cos(angle),
  TOP.c - r * TOP_PX * Math.sin(angle),
];

/** The water at the flakes' height over the floor, at `FLOOR_ARROWS` places 70 % out, turned with the floor. */
const FLOOR_ARROWS = 8;
const FLOOR_AT = 0.7 * CUP_RADIUS_M;

function FloorArrows({ cup, spin, tea }: { cup: Cup; spin: Spin; tea: Tea }) {
  const hue = useChartHue();
  const { lag, rate } = flowNow(cup, spin, tea.t_s);
  const omega = rateRadS(cup.speed_rpm);
  const [o0, a0] = layerFlow(omega, omega, FLOOR_AT, FLAKE_LIFT_M);
  const reference = Math.hypot(o0, a0);
  const [out, along] = layerFlow(lag, rate, FLOOR_AT, FLAKE_LIFT_M);
  const speed = Math.hypot(out, along);
  if (speed <= SLIP_M_S) return null;
  const scale = (ARROW_PX * Math.min(1.5, speed / reference)) / speed;
  return (
    <g aria-hidden>
      {Array.from({ length: FLOOR_ARROWS }, (_, k) => {
        const angle = tea.cup_rad + (2 * Math.PI * k) / FLOOR_ARROWS;
        const [x, y] = onTop(FLOOR_AT, angle);
        // Outwards and along the turn, on the screen (y up the page is minus).
        const dx = (out * Math.cos(angle) - along * Math.sin(angle)) * scale;
        const dy = -(out * Math.sin(angle) + along * Math.cos(angle)) * scale;
        return <Arrow key={k} x1={x} y1={y} x2={x + dx} y2={y + dy} color={hue(FLOOR_HUE)} />;
      })}
    </g>
  );
}

/** The cup from above: its floor and rim with marks that turn with it, specks on
 *  the water that turn with the water, the floor's flow and the flakes. */
export function TopView({ cup, spin, tea }: { cup: Cup; spin: Spin; tea: Tea }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.teacup.view.top")}
      className={`${VIEW_FRAME} ${STAGE.wide} aspect-square select-none`}
    >
      <circle cx={TOP.c} cy={TOP.c} r={TOP.r} className="fill-current" fillOpacity={0.06} />
      <circle cx={TOP.c} cy={TOP.c} r={TOP.r} fill="none" stroke="currentColor" strokeWidth={3} />
      <g stroke="currentColor" strokeWidth={2} aria-hidden>
        {Array.from({ length: 12 }, (_, k) => {
          const angle = tea.cup_rad + (2 * Math.PI * k) / 12;
          const [x1, y1] = onTop(CUP_RADIUS_M, angle);
          const [x2, y2] = onTop(CUP_RADIUS_M * 1.07, angle);
          return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      <g className="fill-current" fillOpacity={0.3} aria-hidden>
        {[0.35, 0.6, 0.85].map((share, k) => {
          const [x, y] = onTop(share * CUP_RADIUS_M, tea.water_rad + (2 * Math.PI * k) / 3);
          return <circle key={share} cx={x} cy={y} r={4} />;
        })}
      </g>
      <FloorArrows cup={cup} spin={spin} tea={tea} />
      <g aria-hidden>
        {tea.r_m.map((r, k) => {
          const [x, y] = onTop(r, tea.theta[k]);
          const turn = (-tea.theta[k] * 180) / Math.PI + k * 47;
          return (
            <ellipse
              key={k}
              cx={x}
              cy={y}
              rx={4.5}
              ry={2.2}
              fill={hue(FLAKE_HUES[k % FLAKE_HUES.length])}
              transform={`rotate(${turn} ${x} ${y})`}
            />
          );
        })}
      </g>
    </svg>
  );
}

/** Where the cut's arrows stand, as shares of the radius out and of the depth up. */
const CORE_X = [0.3, 0.6, 0.85] as const;
const CORE_Z = [0.3, 0.6, 0.85] as const;
const LAYER_X = [0.3, 0.6, 0.9] as const;

function sideX(share: number, side: number): number {
  return SIDE.width / 2 + side * share * CUP_RADIUS_M * SIDE.px;
}

/** The cut's arrows: the floor's layer, in or out; the water above it, up and out or down and in;
 *  and at each wall the way back, dashed: the model does not compute the wall's layer. */
function CutArrows({ cup, spin, t }: { cup: Cup; spin: Spin; t: number }) {
  const hue = useChartHue();
  const { lag, rate } = flowNow(cup, spin, t);
  const omega = rateRadS(cup.speed_rpm);
  const inflowRef = PEAK_INFLOW * omega * CUP_RADIUS_M;
  const coreRef = upflowMS(omega, omega);
  const top = SIDE.floor - cup.depth_m * SIDE.px;
  const band = Math.min(rate > 0 ? layerM(rate) * LAYER_DRAWN * SIDE.px : 0, 0.3 * cup.depth_m * SIDE.px);
  const arrows = [];
  for (const side of [-1, 1]) {
    for (const share of LAYER_X) {
      const inflow = PEAK_INFLOW * lag * share * CUP_RADIUS_M;
      const dx = -side * ARROW_PX * Math.min(1.5, inflow / inflowRef);
      const x = sideX(share, side);
      const y = SIDE.floor - band / 2;
      arrows.push(<Arrow key={`l${side}${share}`} x1={x} y1={y} x2={x + dx} y2={y} color={hue(FLOOR_HUE)} />);
    }
    for (const xs of CORE_X) {
      for (const zs of CORE_Z) {
        const [u, w] = coreFlow(cup.depth_m, lag, rate, xs * CUP_RADIUS_M, zs * cup.depth_m);
        const k = (ARROW_PX * 0.8) / coreRef;
        const x = sideX(xs, side);
        const y = SIDE.floor - zs * cup.depth_m * SIDE.px;
        arrows.push(
          <Arrow key={`c${side}${xs}${zs}`} x1={x} y1={y} x2={x + side * u * k} y2={y - w * k} color={hue(CORE_HUE)} />,
        );
      }
    }
    const back = (ARROW_PX * Math.min(1.5, lag / omega)) / 1.2;
    const x = sideX(0.96, side);
    const y = (top + SIDE.floor) / 2;
    arrows.push(
      <Arrow key={`w${side}`} x1={x} y1={y - back / 2} x2={x} y2={y + back / 2} color={hue(CORE_HUE)} dashed />,
    );
  }
  return (
    <g aria-hidden>
      <rect
        x={sideX(1, -1)}
        y={SIDE.floor - band}
        width={2 * CUP_RADIUS_M * SIDE.px}
        height={band}
        fill={hue(FLOOR_HUE)}
        fillOpacity={0.2}
      />
      {arrows}
    </g>
  );
}

/** The cup cut through its middle, from the side: the glass, the water, the floor's layer drawn
 *  `LAYER_DRAWN` times thicker, the secondary flow, and the flakes on the floor seen through the glass. */
export function SideView({ cup, spin, tea }: { cup: Cup; spin: Spin; tea: Tea }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const left = sideX(1, -1);
  const right = sideX(1, 1);
  const top = SIDE.floor - cup.depth_m * SIDE.px;
  const glass = GLASS_TOP;
  return (
    <svg
      viewBox={`0 0 ${SIDE.width} ${SIDE.height}`}
      role="img"
      aria-label={t("experiments.teacup.view.side")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <rect
        x={left}
        y={top}
        width={right - left}
        height={SIDE.floor - top}
        className="fill-current"
        fillOpacity={0.06}
      />
      <line x1={left} y1={top} x2={right} y2={top} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} />
      <path
        d={`M ${left} ${glass} L ${left} ${SIDE.floor} L ${right} ${SIDE.floor} L ${right} ${glass}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <line
        x1={SIDE.width / 2}
        y1={top - 6}
        x2={SIDE.width / 2}
        y2={SIDE.floor}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeDasharray="2 4"
      />
      <CutArrows cup={cup} spin={spin} t={tea.t_s} />
      <g aria-hidden>
        {tea.r_m.map((r, k) => {
          const x = SIDE.width / 2 + r * Math.cos(tea.theta[k]) * SIDE.px;
          return (
            <rect
              key={k}
              x={x - 3}
              y={SIDE.floor - 3}
              width={6}
              height={2}
              fill={hue(FLAKE_HUES[k % FLAKE_HUES.length])}
            />
          );
        })}
      </g>
    </svg>
  );
}
