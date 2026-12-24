/**
 * The drawings of water taken apart into two gases: `TubesView` (the two tubes
 * over their wires, the battery between them), `EnergyView` (what a kilogram of
 * hydrogen takes and where the work goes) and `TrickView` (four electrons at
 * each wire).
 *
 * Apart from `electrolysis-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `electrolysis-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/electrolysis.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HYDROGEN_ELECTRONS,
  kwhPerKg,
  LEAST_V,
  OXYGEN_ELECTRONS,
  THERMO_V,
  TUBE_ML,
  type Cell,
  type ElectrolysisFigures,
} from "./simulate/electrolysis";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const HYDROGEN_HUE = 1;
const OXYGEN_HUE = 2;
const HEAT_HUE = 3;

/** The scene in its own units: the tubes' tops, a millilitre's height, the tubes' and the wires' ends. */
const SCENE = { width: 480, height: 300, top: 40, perMl: 3.3, foot: 236, wire: 218 };
const GLASS = { left: 50, right: 430, rim: 196, water: 212, base: 290 };
/** A tube's half width; how many millilitres of hydrogen pass while a bubble rises. */
const HALF = 34;
const RISING_ML = 5;
/** The way of the electrons: the wire's floor under the tubes, the dots' distance on it. */
const FLOOR = 264;
const DOT_GAP = 22;

type Point = readonly [number, number];
interface Side {
  x: number;
  /** The wire, from the battery to its end under the tube. */
  wire: readonly Point[];
}
const LEFT: Side = {
  x: 150,
  wire: [
    [212, 110],
    [206, 110],
    [206, FLOOR],
    [150, FLOOR],
    [150, SCENE.wire],
  ],
};
const RIGHT: Side = {
  x: 330,
  wire: [
    [268, 110],
    [274, 110],
    [274, FLOOR],
    [330, FLOOR],
    [330, SCENE.wire],
  ],
};

const lengthOf = (way: readonly Point[]) =>
  way.slice(1).reduce((sum, [x, y], i) => sum + Math.abs(x - way[i][0]) + Math.abs(y - way[i][1]), 0);

/** The point `along` a way of level and upright pieces. */
function pointAt(way: readonly Point[], along: number): Point {
  let left = along;
  for (let i = 1; i < way.length; i += 1) {
    const [[x0, y0], [x1, y1]] = [way[i - 1], way[i]];
    const piece = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    if (left <= piece) return [x0 + ((x1 - x0) * left) / piece, y0 + ((y1 - y0) * left) / piece];
    left -= piece;
  }
  return way[way.length - 1];
}

/** A wire with its electrons, which move on by one gap for each that has passed;
 *  `away` for the wire they leave the water by. */
function Wire({ side, passed, away }: { side: Side; passed: number; away: boolean }) {
  const length = lengthOf(side.wire);
  const phase = (passed % 1) * DOT_GAP;
  const dots = Array.from({ length: Math.floor((length - phase) / DOT_GAP) + 1 }, (_, i) => phase + i * DOT_GAP);
  return (
    <g>
      <polyline
        points={side.wire.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {dots.map((d) => {
        const [x, y] = pointAt(side.wire, away ? length - d : d);
        return (
          <circle key={d} cx={x} cy={y} r={3.6} className="fill-surface" stroke="currentColor" strokeWidth={1.6} />
        );
      })}
    </g>
  );
}

/** One tube: its gas from the top down, the water under it, the lines every ten
 *  millilitres, and the bubbles, each a millilitre, on their way up. */
function Tube({ side, ml, rising, hue, bubbling }: TubeProps) {
  const colour = useChartHue();
  const { top, perMl, foot, wire } = SCENE;
  const [x0, x1] = [side.x - HALF, side.x + HALF];
  const surface = top + Math.min(ml, TUBE_ML) * perMl;
  const last = Math.floor(ml);
  const first = Math.max(0, Math.ceil(ml - rising + 1e-9));
  const bubbles = bubbling ? Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i) : [];
  const shape = `M${x0},${foot} L${x0},${top + 12} Q${x0},${top} ${x0 + 12},${top} L${x1 - 12},${top} Q${x1},${top} ${x1},${top + 12} L${x1},${foot}`;
  return (
    <g>
      <path d={`${shape} Z`} fill={colour(WATER_HUE)} fillOpacity={0.22} />
      <clipPath id={`electrolysis-tube-${side.x}`}>
        <path d={`${shape} Z`} />
      </clipPath>
      <g clipPath={`url(#electrolysis-tube-${side.x})`}>
        <rect x={x0} y={top} width={2 * HALF} height={surface - top} className="fill-surface" />
        <rect x={x0} y={top} width={2 * HALF} height={surface - top} fill={colour(hue)} fillOpacity={0.35} />
      </g>
      {bubbles.map((k) => {
        const part = (ml - k) / rising;
        const x = side.x + (((k * 0.618) % 1) - 0.5) * 2 * (HALF - 12) * Math.min(1, 0.4 + part);
        const y = wire - 4 - part * (wire - 8 - surface);
        return <circle key={k} cx={x} cy={y} r={5} fill={colour(hue)} fillOpacity={0.55} stroke={colour(hue)} />;
      })}
      {[10, 20, 30, 40, 50].map((mark) => (
        <line
          key={mark}
          x1={x0}
          x2={x0 + (mark === 50 ? 22 : 12)}
          y1={top + mark * perMl}
          y2={top + mark * perMl}
          stroke="currentColor"
          strokeWidth={1.2}
        />
      ))}
      <path d={shape} fill="none" stroke="currentColor" strokeWidth={2.4} />
    </g>
  );
}
interface TubeProps {
  side: Side;
  ml: number;
  /** How many of the tube's millilitres are made while a bubble rises. */
  rising: number;
  hue: number;
  bubbling: boolean;
}

/** The battery between the tubes: its minus towards the hydrogen, the current over it, the voltage under it. */
function Battery({ cell }: { cell: Cell }) {
  const locale = useLocale();
  return (
    <g>
      <rect
        x={212}
        y={94}
        width={50}
        height={32}
        rx={4}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={262} y={102} width={6} height={16} className="fill-current" />
      <g fontSize={18} textAnchor="middle" className="fill-current">
        <text x={223} y={116}>
          −
        </text>
        <text x={251} y={116}>
          +
        </text>
      </g>
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={240} y={86}>{`${formatNumber(cell.current_a, 2, locale)} A`}</text>
        <text x={240} y={144}>{`${formatNumber(cell.volts, 2, locale)} V`}</text>
        <text x={240} y={186}>
          e⁻
        </text>
      </g>
      <path d="M226,174 L226,190 M223,186 L226,191 L229,186" fill="none" stroke="currentColor" strokeWidth={1.4} />
      <path d="M254,190 L254,174 M251,178 L254,173 L257,178" fill="none" stroke="currentColor" strokeWidth={1.4} />
    </g>
  );
}

/**
 * Two tubes full of water standing upside down in a glass, a wire under each and
 * the battery between: the gas pushes the water out of the tubes, twice as fast
 * over the minus wire. A bubble of either gas stands for a millilitre; the dots on
 * the wires for the electrons, two to a bubble of hydrogen, four to one of oxygen.
 */
export function TubesView({ cell, shown }: { cell: Cell; shown: ElectrolysisFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, rim, water, base } = GLASS;
  const passed = shown.hydrogen_ml * HYDROGEN_ELECTRONS;
  const bubbling = shown.splits && !shown.full;
  const over = (key: string, ml: number) => `${t(`experiments.electrolysis.${key}`)} ${formatNumber(ml, 1, locale)} mL`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.electrolysis.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={water} width={right - left} height={base - water} fill={hue(WATER_HUE)} fillOpacity={0.22} />
      <path
        d={`M${left},${rim} L${left},${base} L${right},${base} L${right},${rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
      />
      <Tube side={LEFT} ml={shown.hydrogen_ml} rising={RISING_ML} hue={HYDROGEN_HUE} bubbling={bubbling} />
      <Tube
        side={RIGHT}
        ml={shown.oxygen_ml}
        rising={(RISING_ML * HYDROGEN_ELECTRONS) / OXYGEN_ELECTRONS}
        hue={OXYGEN_HUE}
        bubbling={bubbling}
      />
      <Wire side={LEFT} passed={passed} away={false} />
      <Wire side={RIGHT} passed={passed} away />
      <Battery cell={cell} />
      <g fontSize={15} className="fill-current" textAnchor="middle">
        <text x={LEFT.x - 22} y={26}>
          {over("hydrogen", shown.hydrogen_ml)}
        </text>
        <text x={RIGHT.x + 22} y={26}>
          {over("oxygen", shown.oxygen_ml)}
        </text>
      </g>
      <text
        x={LEFT.x - HALF - 6}
        y={SCENE.top + TUBE_ML * SCENE.perMl + 4}
        fontSize={12}
        textAnchor="end"
        className="fill-current"
      >
        {`${TUBE_ML} mL`}
      </text>
    </svg>
  );
}

/** The energy bar in its own units: kilowatt-hours a kilogram, from naught to the voltage slider's end. */
const BAR = { width: 360, height: 134, left: 12, right: 348, most: 80, y: 60, h: 30 };

/**
 * What a kilogram of hydrogen takes at the cell's voltage, as a bar: the part the
 * hydrogen holds and the heat in the water; under 1.48 V the part that comes as heat
 * from around the cell, dashed. The line: the least that would do.
 */
export function EnergyView({ cell, shown }: { cell: Cell; shown: ElectrolysisFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, most, y, h } = BAR;
  const x = (kwh: number) => left + (Math.min(kwh, most) / most) * (right - left);
  const [least, whole] = [kwhPerKg(LEAST_V), kwhPerKg(THERMO_V)];
  const spent = shown.splits ? kwhPerKg(cell.volts) : 0;
  const words = (key: string) => t(`experiments.electrolysis.energy.${key}`);
  const legend = [
    { key: "stored", fill: hue(HYDROGEN_HUE), dashed: false },
    spent > 0 && spent < whole
      ? { key: "drawn", fill: "none", dashed: true }
      : { key: "heat", fill: hue(HEAT_HUE), dashed: false },
  ];
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={t("experiments.electrolysis.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map(({ key, fill, dashed }, i) => (
        <g key={key}>
          <rect
            x={left}
            y={8 + i * 18}
            width={12}
            height={12}
            fill={fill}
            stroke="currentColor"
            strokeDasharray={dashed ? "3 2" : undefined}
          />
          <text x={left + 18} y={18 + i * 18} fontSize={12} className="fill-current">
            {words(key)}
          </text>
        </g>
      ))}
      <rect x={left} y={y} width={x(Math.min(spent, whole)) - left} height={h} fill={hue(HYDROGEN_HUE)} />
      {spent > whole && <rect x={x(whole)} y={y} width={x(spent) - x(whole)} height={h} fill={hue(HEAT_HUE)} />}
      {spent < whole && (
        <rect
          x={x(spent)}
          y={y}
          width={x(whole) - x(spent)}
          height={h}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      <line x1={x(least)} x2={x(least)} y1={y - 6} y2={y + h + 6} stroke="currentColor" strokeWidth={2.4} />
      <line x1={left} x2={right} y1={y + h + 6} y2={y + h + 6} stroke="currentColor" />
      {[0, 20, 40, 60, 80].map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} x2={x(tick)} y1={y + h + 6} y2={y + h + 11} stroke="currentColor" />
          <text
            x={x(tick)}
            y={y + h + 23}
            fontSize={11}
            textAnchor={tick === 0 ? "start" : tick === most ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={BAR.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {words("axis")}
      </text>
    </svg>
  );
}

/** The trick in its own units: the electrons' line, the boxes' tops and side. */
const TRICK = { width: 360, height: 190, dots: 44, box: 92, side: 56 };

/** Two atoms of a gas in a box, the room every molecule takes on average. */
function Molecule({ x, atom, hue }: { x: number; atom: "H" | "O"; hue: string }) {
  const { box, side } = TRICK;
  const r = atom === "H" ? 9 : 13;
  const cy = box + side / 2;
  return (
    <g>
      <rect x={x - side / 2} y={box} width={side} height={side} fill={hue} fillOpacity={0.18} stroke="currentColor" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <circle cx={x + s * r * 0.85} cy={cy} r={r} fill={hue} fillOpacity={0.45} stroke="currentColor" />
          <text x={x + s * r * 0.85} y={cy + 4} fontSize={11} textAnchor="middle" className="fill-current">
            {atom}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * Why two to one: four electrons at each wire. On the left they make two molecules of
 * hydrogen, two electrons each; on the right one molecule of oxygen leaves four behind.
 * Every molecule takes the same room, so the left has twice as much gas.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { dots, box, side } = TRICK;
  const words = (key: string) => t(`experiments.electrolysis.trick.${key}`);
  const electrons = [0, 1, 2, 3];
  const halves = [
    { key: "minus", mid: 94, boxes: [58, 130], atom: "H", per: HYDROGEN_ELECTRONS, hue: hue(HYDROGEN_HUE) },
    { key: "plus", mid: 266, boxes: [266], atom: "O", per: OXYGEN_ELECTRONS, hue: hue(OXYGEN_HUE) },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.electrolysis.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="electrolysis-head"
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={6}
          markerHeight={6}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" className="fill-current" />
        </marker>
      </defs>
      {halves.map(({ key, mid, boxes, atom, per, hue: fill }) => (
        <g key={key}>
          <text x={mid} y={20} fontSize={13} textAnchor="middle" className="fill-current">
            {words(key)}
          </text>
          {electrons.map((e) => {
            const x = mid - 54 + e * 36;
            const to = boxes[Math.floor(e / per)] + ((e % per) - (per - 1) / 2) * 10;
            const [down, up] = [[x, dots + 11, to, box - 3] as const, [to, box - 3, x, dots + 12] as const];
            const [x1, y1, x2, y2] = key === "minus" ? down : up;
            return (
              <g key={e}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeWidth={1.4}
                  markerEnd="url(#electrolysis-head)"
                />
                <circle cx={x} cy={dots} r={10} className="fill-surface" stroke="currentColor" strokeWidth={1.4} />
                <text x={x} y={dots + 4} fontSize={11} textAnchor="middle" className="fill-current">
                  e⁻
                </text>
              </g>
            );
          })}
          {boxes.map((x) => (
            <Molecule key={x} x={x} atom={atom} hue={fill} />
          ))}
          <text x={mid} y={box + side + 22} fontSize={13} textAnchor="middle" className="fill-current">
            {words(`${key}_gas`)}
          </text>
        </g>
      ))}
      <line x1={180} x2={180} y1={10} y2={TRICK.height - 10} stroke="currentColor" strokeOpacity={0.4} />
    </svg>
  );
}
