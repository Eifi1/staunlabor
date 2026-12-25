/**
 * The drawings of the tucked somersault: `DiveView`, the diver in the chosen posture beside the same diver stretched,
 * the camera falling along, with the tower at the side; `TurnChart`, how far both have turned over the flight;
 * `PostureView`, the three postures to one scale with their moment of inertia and their turning.
 *
 * The page holds the state and the play, `somersault-sections.tsx` the text. Where the pieces of the body are comes
 * from the port (`simulate/somersault.ts`); head, hands, feet and the water are the drawing's own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  centre,
  figures,
  flightS,
  FOLD_S,
  G_M_S2,
  moment,
  pieces,
  TUCK_AT_S,
  UP_M_S,
  type Diver,
  type Posture,
} from "./simulate/somersault";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 0;
const ARMS_HUE = 2;
const STRAIGHT_HUE = 3;
const WATER_HUE = 0;
const TURN = 2 * Math.PI;

/** What the pieces leave out, m: the head's middle above the shoulders and its radius, feet and hands beyond ankle and
 *  wrist. */
const HEAD = { above: 0.18, radius: 0.115 };
const FOOT_M = 0.15;
const HAND_M = 0.13;

type Point = readonly [number, number];

/** One diver from the side, in flight towards the right: the pieces about the centre of gravity, turned with the
 *  trunk. `scale` is in pixels to a metre. */
function Body({
  posture,
  folded,
  trunk,
  at,
  scale,
  colour,
}: {
  posture: Posture;
  folded: number;
  trunk: number;
  at: Point;
  scale: number;
  colour: string;
}) {
  const hue = useChartHue();
  const body = pieces(posture, folded);
  const [cx, cz] = centre(body);
  const [c, s] = [Math.cos(trunk), Math.sin(trunk)];
  const place = ([x, z]: Point): Point => [
    at[0] + scale * (c * (x - cx) + s * (z - cz)),
    at[1] - scale * (c * (z - cz) - s * (x - cx)),
  ];
  /** A piece's end moved on along it. */
  const beyond = ({ start, end }: { start: Point; end: Point }, more: number): Point => {
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    return [end[0] + ((end[0] - start[0]) / length) * more, end[1] + ((end[1] - start[1]) / length) * more];
  };
  const way = (points: readonly Point[]) =>
    points.map((p, i) => `${i ? "L" : "M"}${place(p).map((v) => v.toFixed(1))}`).join("");
  const head = place(beyond(body.trunk, HEAD.above));
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle
        cx={head[0]}
        cy={head[1]}
        r={HEAD.radius * scale}
        fill="var(--bg-surface-2)"
        stroke={colour}
        strokeWidth={2}
      />
      <path d={way([body.trunk.start, body.trunk.end])} stroke={colour} strokeWidth={0.19 * scale} />
      <path
        d={way([body.thigh.start, body.thigh.end, beyond(body.shank, FOOT_M)])}
        stroke={colour}
        strokeWidth={0.12 * scale}
      />
      <path
        d={way([body.upper.start, body.upper.end, beyond(body.fore, HAND_M)])}
        stroke={hue(ARMS_HUE)}
        strokeWidth={0.08 * scale}
      />
    </g>
  );
}

/** The view: its size, the two divers' middles, pixels to a metre, and the foot of the picture above the words. */
const VIEW = { width: 360, height: 238, left: 88, right: 244, cy: 108, scale: 66, foot: 192 };
/** The tower at the side: its column, the water's line and pixels to a metre. */
const TOWER = { x: 332, water: 192, scale: 14 };
/** The centre of gravity stands about a metre over the platform, as it is about a metre over the water at the end. */
const STANDS_M = 1;

/** The tower, the platform on it and both divers' centre of gravity on the way down. */
function Tower({ height, now, label }: { height: number; now: number; label: string }) {
  const hue = useChartHue();
  const y = (metres: number) => TOWER.water - TOWER.scale * metres;
  return (
    <g>
      <path
        d={`M${TOWER.x},${TOWER.water}V${y(height)}M${TOWER.x - 3},${y(height)}H${TOWER.x + 10}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <line x1={326} y1={TOWER.water} x2={354} y2={TOWER.water} stroke={hue(WATER_HUE)} strokeWidth={3} />
      <circle cx={TOWER.x + 15} cy={y(now)} r={4} fill={hue(STRAIGHT_HUE)} />
      <text x={352} y={16} fontSize={11} textAnchor="end" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** Both divers at one moment of the flight. */
export function DiveView({ diver, time }: { diver: Diver; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.somersault.drawing.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const over = diver.height_m + STANDS_M + UP_M_S * time - (G_M_S2 * time * time) / 2;
  const surface = VIEW.cy + VIEW.scale * over;
  const both = [
    { diver, x: VIEW.left, colour: hue(BODY_HUE) },
    { diver: { ...diver, posture: "straight" as const }, x: VIEW.right, colour: hue(STRAIGHT_HUE) },
  ].map((one) => ({ ...one, now: moment(one.diver, time) }));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.somersault.view_dive")}
    >
      {surface < VIEW.foot && (
        <rect x={0} y={surface} width={324} height={VIEW.foot - surface} fill={hue(WATER_HUE)} fillOpacity={0.25} />
      )}
      {both.map((one, i) => (
        <g key={i}>
          <Body
            posture={one.diver.posture}
            folded={one.now.folded}
            trunk={one.now.trunk}
            at={[one.x, VIEW.cy]}
            scale={VIEW.scale}
            colour={one.colour}
          />
          <g fontSize={11} textAnchor="middle" className="fill-current">
            <text x={one.x} y={210} fontWeight={600}>
              {d(one.diver.posture)}
            </text>
            <text x={one.x} y={226}>
              {d("turns", { count: n(one.now.turned / TURN, 2) })}
            </text>
          </g>
        </g>
      ))}
      <Tower height={diver.height_m} now={over} label={`${n(diver.height_m, diver.height_m % 1 ? 1 : 0)} m`} />
      <text x={8} y={16} fontSize={11} className="fill-current">
        {`${n(time, 2)} s`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 180, left: 34, right: 350, top: 28, base: 152 };
const CHART_STEPS = 80;

/** A line's name with its colour, above a chart. */
function Key({ x, colour, name, dashes }: { x: number; colour: string; name: string; dashes?: string }) {
  return (
    <g>
      <line
        x1={x}
        y1={12}
        x2={x + 14}
        y2={12}
        stroke={colour}
        strokeWidth={dashes ? 1.5 : 3}
        strokeDasharray={dashes}
      />
      <text x={x + 19} y={15.5} fontSize={10} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** How far both have turned over the flight, a dashed line wherever a body stands head first; grey while folding and
 *  opening. */
export function TurnChart({ diver, time }: { diver: Diver; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string) => t(`experiments.somersault.drawing.${key}`);
  const flight = flightS(diver.height_m);
  const lines = useMemo(() => {
    const end = flightS(diver.height_m);
    const turns = (one: Diver) =>
      Array.from({ length: CHART_STEPS + 1 }, (_, i) => moment(one, (end * i) / CHART_STEPS).turned / TURN);
    return { chosen: turns(diver), straight: turns({ ...diver, posture: "straight" }) };
  }, [diver]);
  const most = Math.max(1, Math.ceil(lines.chosen[CHART_STEPS]));
  const x = (s: number) => CHART.left + (Math.min(s, flight) / flight) * (CHART.right - CHART.left);
  const y = (turns: number) => CHART.base - (turns / most) * (CHART.base - CHART.top);
  const path = (turns: readonly number[]) =>
    turns.map((v, i) => `${i ? "L" : "M"}${x((flight * i) / CHART_STEPS).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const folds = diver.posture === "straight" ? [] : [TUCK_AT_S, diver.open_s].filter((from) => from < flight);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.somersault.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {folds.map((from) => (
        <rect
          key={from}
          x={x(from)}
          y={CHART.top}
          width={x(from + FOLD_S) - x(from)}
          height={CHART.base - CHART.top}
          fill="currentColor"
          fillOpacity={0.12}
        />
      ))}
      {Array.from({ length: most }, (_, i) => (
        <line
          key={i}
          x1={CHART.left}
          y1={y(i + 0.5)}
          x2={CHART.right}
          y2={y(i + 0.5)}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="4 4"
        />
      ))}
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <path d={path(lines.straight)} fill="none" stroke={hue(STRAIGHT_HUE)} strokeWidth={2.5} />
      {diver.posture !== "straight" && (
        <path d={path(lines.chosen)} fill="none" stroke={hue(BODY_HUE)} strokeWidth={2.5} />
      )}
      <line x1={x(time)} y1={CHART.top} x2={x(time)} y2={CHART.base} stroke="currentColor" />
      <Key x={CHART.left} colour={hue(STRAIGHT_HUE)} name={d("straight")} />
      {diver.posture !== "straight" && <Key x={CHART.left + 104} colour={hue(BODY_HUE)} name={d(diver.posture)} />}
      <Key x={CHART.left + 208} colour="currentColor" name={d("head_first")} dashes="4 3" />
      <g fontSize={10} className="fill-current">
        <text x={CHART.left - 5} y={CHART.top + 7} textAnchor="end">
          {formatNumber(most, 0, locale)}
        </text>
        <text x={CHART.left - 5} y={CHART.base} textAnchor="end">
          0
        </text>
        <text x={CHART.left} y={CHART.base + 16}>
          0 s
        </text>
        <text x={CHART.right} y={CHART.base + 16} textAnchor="end">
          {`${formatNumber(flight, 2, locale)} s`}
        </text>
      </g>
    </svg>
  );
}

const THREE = { width: 360, height: 196, cy: 74, scale: 48, columns: [60, 180, 300] };
const ORDER: readonly Posture[] = ["straight", "pike", "tuck"];

/** The three postures to one scale, the trunk upright, with what they weigh against turning and how fast they turn. */
export function PostureView({ diver }: { diver: Diver }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.somersault.drawing.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${THREE.width} ${THREE.height}`}
      role="img"
      aria-label={t("experiments.somersault.view_postures")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ORDER.map((posture, i) => {
        const f = figures({ ...diver, posture });
        return (
          <g key={posture}>
            <Body
              posture={posture}
              folded={1}
              trunk={0}
              at={[THREE.columns[i], THREE.cy]}
              scale={THREE.scale}
              colour={hue(posture === "straight" ? STRAIGHT_HUE : BODY_HUE)}
            />
            <circle cx={THREE.columns[i]} cy={THREE.cy} r={3} fill="var(--bg-surface)" stroke="currentColor" />
            <g fontSize={11} textAnchor="middle" className="fill-current">
              <text x={THREE.columns[i]} y={150} fontWeight={600}>
                {d(posture)}
              </text>
              <text x={THREE.columns[i]} y={167}>{`${n(f.folded_kg_m2, 1)} kg·m²`}</text>
              <text x={THREE.columns[i]} y={184}>
                {d("rate", { count: n(f.folded_per_s, 2) })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
