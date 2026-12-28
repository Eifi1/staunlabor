/**
 * The drawings of the four weights' page: `BalanceView` with its `LoadsKey`, and `StairView`.
 *
 * Apart from `fourweights-page.tsx` (the size limits): the page holds the state and the play, `fourweights-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/fourweights.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { ladder, type Reach, type Weighing, type WeighingFigures } from "./simulate/fourweights";
import { STAGE, VIEW_FRAME } from "./stage";

/** The heaviest load of the page, kg: the strip under the balance ends there. */
export const MOST_LOAD_KG = 40;
const LOADS = Array.from({ length: MOST_LOAD_KG }, (_, k) => k + 1);

/** The balance above, the weights that stand aside on a shelf, and the loads from 1 to 40 in two rows. */
const SCENE = { width: 400, height: 290, middle: 200 };
const BEAM = { y: 24, arm: 105, drop: 98, pan: 86, foot: 166 };
/** The least and the most the beam leans, degrees, and the surplus, kg, from which it leans no further. */
const LEAN = { least: 3, most: 9, full: 20 };
const TOTALS_Y = 174;
const SHELF = { y: 226, pitch: 50, first: 146 };
const STRIP = { left: 14, top: 238, pitch: 18.6, width: 17.4, height: 20, row: 24, perRow: 20 };
/** A weight of 1 kg is this wide and high; the others as their cube root. */
const UNIT = 13;
const GAP = 4;
const WEIGHT_HUE = 1;
const LOAD_HUE = 0;
const STAIR_HUE = 1;

const sizeOf = (kg: number) => UNIT * Math.cbrt(kg);

/** The beam's angle, degrees, the left end down where it is positive. */
function leanOf(over: number): number {
  const { least, most, full } = LEAN;
  return Math.sign(over) * (over === 0 ? 0 : least + (most - least) * Math.min(1, Math.abs(over) / full));
}

/** A block standing on `y`, its number in it: a weight with a knob, or the sack with its ears. */
function Block({ x, y, kg, sack = false, onClick }: BlockProps) {
  const hue = useChartHue();
  const size = sizeOf(kg);
  const colour = hue(sack ? LOAD_HUE : WEIGHT_HUE);
  const top = y - size;
  return (
    <g className={onClick ? "cursor-pointer" : undefined} onClick={onClick}>
      {sack ? (
        <path
          d={`M${x - 5},${top - 5} L${x},${top} L${x + 5},${top - 5}`}
          fill="none"
          stroke={colour}
          strokeWidth={2}
        />
      ) : (
        <circle cx={x} cy={top - 2} r={2.5} fill={colour} />
      )}
      <rect x={x - size / 2} y={top} width={size} height={size} rx={sack ? size / 4 : 2} fill="var(--bg-surface)" />
      <rect
        x={x - size / 2}
        y={top}
        width={size}
        height={size}
        rx={sack ? size / 4 : 2}
        fill={colour}
        fillOpacity={0.25}
        stroke={colour}
        strokeWidth={1.5}
      />
      <text x={x} y={y - size / 2 + 4.2} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {kg}
      </text>
    </g>
  );
}

interface BlockProps {
  /** The middle of its foot. */
  x: number;
  y: number;
  kg: number;
  sack?: boolean;
  onClick?: () => void;
}

/** The post, the beam at its angle and the two pans. */
function Frame({ ends }: { ends: readonly { x: number; y: number }[] }) {
  const { y, drop, pan, foot } = BEAM;
  const { middle } = SCENE;
  return (
    <g fill="none" stroke="currentColor">
      <path d={`M${middle},${y} V${foot} M${middle - 24},${foot} H${middle + 24}`} strokeWidth={4} />
      <line x1={ends[0].x} y1={ends[0].y} x2={ends[1].x} y2={ends[1].y} strokeWidth={4} strokeLinecap="round" />
      {ends.map((end, i) => (
        <g key={i === 0 ? "left" : "right"}>
          <path
            d={`M${end.x - pan},${end.y + drop} L${end.x},${end.y} L${end.x + pan},${end.y + drop}`}
            strokeOpacity={0.5}
          />
          <path
            d={`M${end.x - pan},${end.y + drop} H${end.x + pan} Q${end.x},${end.y + drop + 16} ${end.x - pan},${end.y + drop}`}
            fill="currentColor"
            fillOpacity={0.3}
          />
        </g>
      ))}
      <circle cx={middle} cy={y} r={5} fill="currentColor" />
    </g>
  );
}

type Kind = "right" | "both" | "none";
const KINDS: readonly Kind[] = ["right", "both", "none"];

/** How a load can be weighed: by a bar at the foot with the right pan alone, by bars at foot and head with both; without the colour too. */
function LoadCell({ x, y, kind }: { x: number; y: number; kind: Kind }) {
  const hue = useChartHue();
  const { width, height } = STRIP;
  const colour = hue(kind === "right" ? WEIGHT_HUE : LOAD_HUE);
  return (
    <>
      <rect x={x} y={y} width={width} height={height} rx={2} fill="var(--bg-surface)" />
      {kind !== "none" && (
        <>
          <rect x={x} y={y} width={width} height={height} rx={2} fill={colour} fillOpacity={0.2} />
          <rect x={x} y={y + height - 3} width={width} height={3} fill={colour} />
          {kind === "both" && <rect x={x} y={y} width={width} height={3} fill={colour} />}
        </>
      )}
    </>
  );
}

function kindOf(load: number, reached: Reach): Kind {
  if (reached.right_only.includes(load)) return "right";
  return reached.both.includes(load) ? "both" : "none";
}

/** The loads from 1 to 40, each marked by how it can be weighed, the one on the pan framed. */
function LoadStrip({ load, reached, onLoad }: { load: number; reached: Reach; onLoad?: (kg: number) => void }) {
  const cells = LOADS.map((kg) => {
    const x = STRIP.left + ((kg - 1) % STRIP.perRow) * STRIP.pitch;
    const y = STRIP.top + Math.floor((kg - 1) / STRIP.perRow) * STRIP.row;
    const kind = kindOf(kg, reached);
    return (
      <g key={kg} className={onLoad ? "cursor-pointer" : undefined} onClick={onLoad ? () => onLoad(kg) : undefined}>
        <LoadCell x={x} y={y} kind={kind} />
        {kg === load && (
          <rect
            x={x - 0.5}
            y={y - 0.5}
            width={STRIP.width + 1}
            height={STRIP.height + 1}
            rx={2}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
          />
        )}
        <text
          x={x + STRIP.width / 2}
          y={y + 14}
          fontSize={11}
          fontWeight={kg === load ? 700 : 400}
          textAnchor="middle"
          className="fill-current"
          fillOpacity={kind === "none" ? 0.65 : 1}
        >
          {kg}
        </text>
      </g>
    );
  });
  return <g>{cells}</g>;
}

/** The balance with the load and the weights, the weights that stand aside, and every load from 1 to 40; a click moves a weight or
 *  chooses a load. */
export function BalanceView({
  weighing,
  shown,
  reached,
  onWeight,
  onLoad,
}: {
  weighing: Weighing;
  shown: WeighingFigures;
  reached: Reach;
  onWeight?: (index: number) => void;
  onLoad?: (kg: number) => void;
}) {
  const { t } = useTranslation();
  const { load_kg, weights, places } = weighing;
  const turn = (leanOf(shown.over_kg) * Math.PI) / 180;
  const ends = [-1, 1].map((side) => ({
    x: SCENE.middle + side * BEAM.arm * Math.cos(turn),
    y: BEAM.y - side * BEAM.arm * Math.sin(turn),
  }));
  const move = (index: number) => (onWeight ? () => onWeight(index) : undefined);
  // On each pan side by side about its middle: the load first, then the weights as they are numbered.
  const pans = [-1, 1].map((side, i) => {
    const on = weights.flatMap((kg, index) => (places[index] === side ? [{ kg, index }] : []));
    const items = side === -1 ? [{ kg: load_kg, index: -1 }, ...on] : on;
    const width = items.reduce((total, item) => total + sizeOf(item.kg) + GAP, -GAP);
    return items.map((item, k) => ({
      ...item,
      x:
        items.slice(0, k).reduce((x, before) => x + sizeOf(before.kg) + GAP, ends[i].x - width / 2) +
        sizeOf(item.kg) / 2,
      y: ends[i].y + BEAM.drop,
    }));
  });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fourweights.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Frame ends={ends} />
      {pans.flat().map(({ kg, index, x, y }) => (
        <Block key={index} x={x} y={y} kg={kg} sack={index < 0} onClick={index < 0 ? undefined : move(index)} />
      ))}
      {[shown.left_kg, shown.right_kg].map((kg, i) => (
        <text
          key={i === 0 ? "left" : "right"}
          x={SCENE.middle + (i === 0 ? -1 : 1) * BEAM.arm}
          y={TOTALS_Y}
          fontSize={13}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {`${kg}\u00a0kg`}
        </text>
      ))}
      <text x={STRIP.left} y={SHELF.y - 4} fontSize={12} className="fill-current">
        {t("experiments.fourweights.scene.aside")}
      </text>
      <line
        x1={SHELF.first - SHELF.pitch / 2}
        x2={SHELF.first + 3.5 * SHELF.pitch}
        y1={SHELF.y}
        y2={SHELF.y}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {weights.map((kg, index) =>
        places[index] === 0 ? (
          <Block key={index} x={SHELF.first + index * SHELF.pitch} y={SHELF.y} kg={kg} onClick={move(index)} />
        ) : null,
      )}
      <LoadStrip load={load_kg} reached={reached} onLoad={onLoad} />
    </svg>
  );
}

/** What the marks on the loads mean. */
export function LoadsKey() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {KINDS.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <svg
            viewBox={`0 0 ${STRIP.width} ${STRIP.height}`}
            className="size-5 shrink-0 rounded-sm border border-subtle"
            aria-hidden="true"
            data-no-dock
          >
            <LoadCell x={0} y={0} kind={kind} />
          </svg>
          {t(`experiments.fourweights.key.${kind}`)}
        </li>
      ))}
    </ul>
  );
}

const STAIR = { width: 408, height: 214, left: 30, perKg: 9, top: 34, pitch: 36, bar: 12 };
const TICKS = [0, 10, 20, 30, 40];

/** The loads that each new weight adds, one bar under the other: together 1 to 40 without a gap. */
export function StairView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const steps = useMemo(() => ladder(4), []);
  const x = (kg: number) => STAIR.left + STAIR.perKg * kg;
  const foot = STAIR.top + steps.length * STAIR.pitch;
  const colour = hue(STAIR_HUE);
  return (
    <svg
      viewBox={`0 0 ${STAIR.width} ${STAIR.height}`}
      role="img"
      aria-label={t("experiments.fourweights.view_stair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={x(0) - 6} y={18} fontSize={12} className="fill-current">
        {t("experiments.fourweights.stair.axis")}
      </text>
      {TICKS.map((kg) => (
        <g key={kg}>
          <line x1={x(kg)} x2={x(kg)} y1={STAIR.top} y2={foot} stroke="currentColor" strokeOpacity={0.2} />
          <text x={x(kg)} y={foot + 18} fontSize={12} textAnchor="middle" className="fill-current">
            {kg}
          </text>
        </g>
      ))}
      <line x1={x(0)} x2={x(MOST_LOAD_KG)} y1={foot} y2={foot} stroke="currentColor" />
      {steps.map(({ weight_kg, least_kg, most_kg }, k) => {
        const y = STAIR.top + (k + 0.5) * STAIR.pitch;
        // Each load is as wide as a kilogram, so that bars that join meet at one line.
        const [from, to] = [x(least_kg - 0.5), x(most_kg + 0.5)];
        const range = least_kg === most_kg ? String(least_kg) : `${least_kg}–${most_kg}`;
        // Beside the bar, on the side that has room.
        const before = to > STAIR.width / 2;
        return (
          <g key={weight_kg}>
            <rect
              x={from}
              y={y - STAIR.bar / 2}
              width={to - from}
              height={STAIR.bar}
              fill={colour}
              fillOpacity={0.35}
              stroke={colour}
            />
            <circle cx={x(weight_kg)} cy={y} r={4} className="fill-current" />
            <text
              x={before ? from - 8 : to + 8}
              y={y + 4.5}
              fontSize={13}
              textAnchor={before ? "end" : "start"}
              className="fill-current"
              stroke="var(--bg-surface-2)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {`${weight_kg}\u00a0kg: ${range}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
