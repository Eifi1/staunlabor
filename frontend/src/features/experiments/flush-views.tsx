/**
 * The drawings of the flush's page: `ToiletView`, the toilet cut open, and `LevelChart`, the bowl's level over the time.
 *
 * The page (`flush-page.tsx`) holds the state and the play, `flush-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/flush.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aboveEdgeM,
  advance,
  begin,
  DEEP_M,
  LEG_M,
  MOUTH_M,
  SHAPE,
  STEP_S,
  TANK_M2,
  type Flush,
  type Moment,
} from "./simulate/flush";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The scene's scale, px a metre, and where things stand in it: the tube's edge, the bowl's middle, the tube's two legs, the tank. */
const SCALE = 500;
const EDGE_Y = 200;
const BOWL_X = 116;
const RISE_X = 245;
const FALL_X = 300;
const TANK = { left: 285, right: 385, floor: 104, top: 20, valve: 322 } as const;
/** The bowl's rim over its lowest point, m. */
const RIM_M = 0.25;
/** The pipe from the tank to the bowl, drawn wider than the water in it. */
const PIPE = { width: 22, y: 134, end: 206 } as const;
const PIPE_PATH = `M${TANK.valve},${TANK.floor} V${PIPE.y} H${PIPE.end}`;

const heightY = (aboveM: number) => EDGE_Y - SCALE * aboveM;

/** The bowl's half cut from its lowest point to `upM` over it, as a polygon: its surface is `2·SHAPE·x`, a round one. */
function bowlPoints(upM: number): string {
  const at = (k: number) => (upM * k) / 24;
  const half = (x: number) => SCALE * Math.sqrt((2 * SHAPE * x) / Math.PI);
  const side = (sign: 1 | -1) =>
    Array.from({ length: 25 }, (_, k) => {
      const x = at(sign === 1 ? k : 24 - k);
      return `${(BOWL_X + sign * half(x)).toFixed(2)},${heightY(x - DEEP_M).toFixed(2)}`;
    });
  return [...side(-1), ...side(1)].join(" ");
}

/** The tube's middle line: out of the bowl, up, over the edge and down to its outlet. */
function tubePath(bore: number): string {
  const low = heightY(-MOUTH_M) + bore / 2;
  const top = EDGE_Y - bore / 2;
  const bend = bore / 2 + 4;
  return (
    `M${BOWL_X},${low} H${RISE_X - bend} Q${RISE_X},${low} ${RISE_X},${low - bend} V${top + bend} ` +
    `Q${RISE_X},${top} ${RISE_X + bend},${top} H${FALL_X - bend} Q${FALL_X},${top} ${FALL_X},${top + bend} V${heightY(-LEG_M)}`
  );
}

/** The tube's round beginning under the bowl's lowest point: a square one would stick out of the bowl as a step. */
function TubeFoot({ bore, wall = 0, fill }: { bore: number; wall?: number; fill: string }) {
  return <circle cx={BOWL_X} cy={heightY(-MOUTH_M) + bore / 2} r={bore / 2 + wall} fill={fill} />;
}

/** The water in the tube: all of it while the siphon runs, else what stands before the edge and what runs over it. */
function TubeWater({ flush, now, colour }: { flush: Flush; now: Moment; colour: string }) {
  const clip = useId();
  const bore = (SCALE * flush.bore_mm) / 1000;
  const above = aboveEdgeM(now.bowl_m3);
  const level = heightY(above);
  const spills = !now.siphon && above > 0.0015;
  const stream = Math.max(2, 0.8 * bore * Math.min(1, (1000 * above) / flush.bore_mm));
  const path = (
    <>
      <path d={tubePath(bore)} fill="none" stroke={colour} strokeWidth={bore} />
      <TubeFoot bore={bore} fill={colour} />
    </>
  );
  if (now.siphon) return <g data-testid="full-tube">{path}</g>;
  return (
    <>
      <clipPath id={clip}>
        <rect x={0} y={level} width={272} height={200} />
        {spills && <rect x={272} y={level} width={FALL_X - 272} height={EDGE_Y - level} />}
      </clipPath>
      <g clipPath={`url(#${clip})`}>{path}</g>
      {spills && <path d={`M${FALL_X},${level} V${heightY(-LEG_M)}`} stroke={colour} strokeWidth={stream} />}
    </>
  );
}

/** The tank with its valve, its float and its tap; its width and its water to the scene's scale. */
function Tank({ flush, now, colour }: { flush: Flush; now: Moment; colour: string }) {
  const half = (SCALE * flush.valve_mm) / 2000;
  const surface = TANK.floor - SCALE * now.tank_m;
  // The float comes to rest just over the floor.
  const float = Math.min(surface, TANK.floor - 10);
  const wide = SCALE * Math.sqrt(TANK_M2);
  const open = now.valve_open && now.seconds > 0;
  const [from, to] = [TANK.valve - half, TANK.valve + half];
  return (
    <g fill="none" stroke="currentColor">
      <g opacity={0.6} stroke="none">
        <rect
          data-testid="tank-water"
          x={TANK.left}
          y={surface}
          width={wide}
          height={SCALE * now.tank_m}
          fill={colour}
        />
        {now.tap_m3_s > 0 && <rect x={371} y={24} width={3} height={surface - 24} fill={colour} />}
      </g>
      <path
        d={`M${from},${TANK.floor} H${TANK.left} V${TANK.top} M${TANK.right},${TANK.top} V${TANK.floor} H${to}`}
        strokeWidth={3}
      />
      <path d={open ? `M${from},${TANK.floor} l${half},${-half}` : `M${from},${TANK.floor} H${to}`} strokeWidth={5} />
      <path d={`M352,${float} L383,22`} strokeWidth={2} />
      <circle data-testid="float" cx={352} cy={float} r={8} fill="var(--bg-surface)" strokeWidth={2} />
      <path d="M366,18 h30 v7 h-30 z" fill="currentColor" />
    </g>
  );
}

/** What runs down from the tank into the bowl, as wide as it is strong. */
function Pouring({ now, colour }: { now: Moment; colour: string }) {
  const open = now.valve_open && now.seconds > 0;
  if (!open && now.tap_m3_s === 0) return null;
  const width = open ? 14 : 3;
  const surface = heightY(aboveEdgeM(now.bowl_m3));
  return (
    <path
      d={`${PIPE_PATH} Q${PIPE.end - 24},${PIPE.y} ${PIPE.end - 26},${surface}`}
      fill="none"
      stroke={colour}
      strokeWidth={width}
      opacity={0.6}
    />
  );
}

/** A number in a ring, and what it stands for. */
function Mark({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={8} fill="var(--bg-surface)" stroke="currentColor" />
      <text x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
        {n}
      </text>
    </g>
  );
}

/** The toilet cut open at one moment of its flush. */
export function ToiletView({ flush, now }: { flush: Flush; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(0);
  const p = (key: string) => t(`experiments.flush.${key}`);
  const bore = (SCALE * flush.bore_mm) / 1000;
  const tube = tubePath(bore);
  const marks = [
    { key: "full", y: EDGE_Y - bore },
    { key: "edge", y: EDGE_Y },
    { key: "mouth", y: heightY(-MOUTH_M) },
  ];
  return (
    <svg viewBox="0 0 400 345" role="img" aria-label={p("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <text x={14} y={26} fontSize={16} fontWeight={600} className="fill-current">
        {`${formatNumber(now.seconds, 1, locale)}${NBSP}s`}
      </text>
      <polyline points={bowlPoints(RIM_M)} fill="none" stroke="currentColor" strokeWidth={6} strokeLinejoin="round" />
      <path d={tube} fill="none" stroke="currentColor" strokeWidth={bore + 6} />
      <TubeFoot bore={bore} wall={3} fill="currentColor" />
      <path d={PIPE_PATH} fill="none" stroke="currentColor" strokeWidth={PIPE.width + 4} />
      <path d={PIPE_PATH} fill="none" stroke="var(--bg-surface)" strokeWidth={PIPE.width} />
      <polygon points={bowlPoints(RIM_M)} fill="var(--bg-surface)" />
      <path d={tube} fill="none" stroke="var(--bg-surface)" strokeWidth={bore} />
      <TubeFoot bore={bore} fill="var(--bg-surface)" />
      <g opacity={0.6}>
        <polygon points={bowlPoints(aboveEdgeM(now.bowl_m3) + DEEP_M)} fill={colour} />
        <TubeWater flush={flush} now={now} colour={colour} />
      </g>
      <Pouring now={now} colour={colour} />
      <Tank flush={flush} now={now} colour={colour} />
      {marks.map(({ key, y }, k) => (
        <g key={key}>
          <path d={`M22,${y} H${RISE_X - 6}`} stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 4" />
          <Mark x={13} y={y} n={k + 1} />
          <Mark x={20} y={284 + 21 * k} n={k + 1} />
          <text x={34} y={288 + 21 * k} fontSize={13} className="fill-current">
            {p(`view.${key}`)}
          </text>
        </g>
      ))}
      <text x={325} y={322} fontSize={13} className="fill-current">
        {p("view.drain")}
      </text>
    </svg>
  );
}

/** The level's chart in its own units: seconds along, millimetres over the tube's edge upwards. */
const CHART = {
  width: 360,
  height: 292,
  left: 46,
  right: 346,
  top: 66,
  base: 246,
  last_s: 6,
  low: -80,
  high: 70,
} as const;

/** The bowl's level over the first seconds, every twentieth of one. */
function levels(flush: Flush): { seconds: number; mm: number }[] {
  const every = Math.round(0.05 / STEP_S);
  const line = [];
  let now = begin(flush);
  for (let k = 0; k <= CHART.last_s / 0.05; k += 1) {
    line.push({ seconds: 0.05 * k, mm: 1000 * aboveEdgeM(now.bowl_m3) });
    now = advance(flush, now, every);
  }
  return line;
}

/** The same water let in quickly and slowly: the bowl's level, with the tube's top, its edge and its mouth. */
export function LevelChart({ quick, slow }: { quick: Flush; slow: Flush }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.flush.${key}`);
  const lines = useMemo(() => [levels(quick), levels(slow)], [quick, slow]);
  const x = (seconds: number) => CHART.left + (seconds / CHART.last_s) * (CHART.right - CHART.left);
  const y = (mm: number) => CHART.base - ((mm - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  const guides = [
    { key: "full", mm: quick.bore_mm, dy: -6 },
    { key: "edge", mm: 0, dy: 15 },
    { key: "mouth", mm: -1000 * MOUTH_M, dy: 15 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={p("view_levels")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["quick", "slow"] as const).map((key, k) => (
        <g key={key}>
          <path d={`M10,${14 + 18 * k} h20`} stroke={hue(k)} strokeWidth={3} />
          <text x={36} y={18 + 18 * k} fontSize={13} className="fill-current">
            {p(`chart.${key}`)}
          </text>
        </g>
      ))}
      <text x={8} y={56} fontSize={13} className="fill-current">
        {p("chart.level")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {guides.map(({ key, mm, dy }) => (
        <g key={key}>
          <path d={`M${CHART.left},${y(mm)} H${CHART.right}`} stroke="currentColor" strokeDasharray="4 4" />
          <text x={CHART.left - 6} y={y(mm) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
          <text x={CHART.right} y={y(mm) + dy} fontSize={12} textAnchor="end" className="fill-current">
            {p(`view.${key}`)}
          </text>
        </g>
      ))}
      {lines.map((line, k) => (
        <polyline
          key={k === 0 ? "quick" : "slow"}
          points={line.map(({ seconds, mm }) => `${x(seconds).toFixed(2)},${y(mm).toFixed(2)}`).join(" ")}
          fill="none"
          stroke={hue(k)}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((seconds) => (
        <text
          key={seconds}
          x={x(seconds)}
          y={CHART.base + 17}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(seconds, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 36} fontSize={13} textAnchor="end" className="fill-current">
        {p("chart.seconds")}
      </text>
    </svg>
  );
}
