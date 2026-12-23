/**
 * The drawings of the dance that shows the way: `DanceView` (the comb with the dancing
 * bee and the map beside it), `RunChart` (the time of a waggle run over the distance) and
 * `TurnView` (the trick: how fast the dance turns through the day).
 *
 * Apart from `waggle-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `waggle-sections.tsx` the text
 * below it. Every angle, time and distance drawn is the port's (`simulate/waggle.ts`).
 */

import { useMemo, useRef, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  course,
  FIRST_CLOCK_H,
  LAST_CLOCK_H,
  LEAST_M,
  MOST_M,
  runS,
  runSdS,
  SPREAD_DEG,
  type DanceFigures,
} from "./simulate/waggle";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hive is dark and the meadow green in both themes; the sun is yellow and the way to the
 *  flowers pink on either side, so that the eye finds the same angle twice. */
const HIVE = { ground: "#2f2114", cell: "#4d3820", ink: "#f3e4c4", sun: "#ffd24a", way: "#ff9ccf" } as const;
const MEADOW = { ground: "#dbe8c8", night: "#8f9bab", ring: "#7d9166", ink: "#26331a", way: "#b0156b" } as const;
const SUN = { fill: "#ffd24a", edge: "#a86f00" } as const;
const BEE = { body: "#e9a23b", stripe: "#3a2410", wing: "#fff6e0" } as const;
const FLAG = "#1c4fa3";

const SCENE = { width: 560, height: 300 };
const COMB = { x: 6, y: 28, width: 268, height: 266, cx: 140, cy: 165, r: 104 };
const MAP = { cx: 420, cy: 165, r: 108 };
/** The angle's arc, the same size on the comb and on the map. */
const ARC_R = 34;
/** The run is drawn as long as this, and so much longer for every second. */
const RUN = { least: 26, perS: 18 } as const;

const RAD = Math.PI / 180;
/** A point `r` from the centre at an angle clockwise from straight up. */
const at = (cx: number, cy: number, r: number, deg: number) =>
  [cx + r * Math.sin(deg * RAD), cy - r * Math.cos(deg * RAD)] as const;
const xy = ([x, y]: readonly [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** An arc round the centre from one angle on by `by` degrees, either way. */
function arc(cx: number, cy: number, r: number, from: number, by: number): string {
  const sweep = `A${r.toFixed(1)},${r.toFixed(1)} 0 ${Math.abs(by) > 180 ? 1 : 0} ${by > 0 ? 1 : 0}`;
  return `M${xy(at(cx, cy, r, from))}${sweep} ${xy(at(cx, cy, r, from + by))}`;
}

/** A place on the map. */
export interface Spot {
  distance_m: number;
  bearing_deg: number;
}

function SunSign({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} stroke={SUN.edge}>
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} y1={-8.5} y2={-11.5} strokeWidth={1.6} transform={`rotate(${45 * i})`} />
      ))}
      <circle r={6.5} fill={SUN.fill} strokeWidth={1} />
    </g>
  );
}

/** Where the bee is in her circuit: how far along the figure of eight, which way she heads, and
 *  whether she waggles. `beat` counts the circuits; the loops go right and left in turn. */
function beeAt(beat: number, run: number, back: number, length: number) {
  const circuit = Math.floor(beat);
  const second = (beat - circuit) * (run + back);
  if (second < run) return { x: 0, y: length * (0.5 - second / run), heading: 0, second, waggling: true };
  const u = (second - run) / back;
  const side = circuit % 2 ? -1 : 1;
  const [wide, half] = [14 + 0.42 * length, length / 2];
  const [dx, dy] = [side * wide * Math.cos(Math.PI * u), half * Math.sin(Math.PI * u)];
  return {
    x: side * wide * Math.sin(Math.PI * u),
    y: -half * Math.cos(Math.PI * u),
    heading: Math.atan2(dx, -dy) / RAD,
    second: run,
    waggling: false,
  };
}

function Bee({ x, y, heading, swing }: { x: number; y: number; heading: number; swing: number }) {
  return (
    <g data-bee transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${heading.toFixed(0)}) scale(1.25)`}>
      <g transform={`rotate(${swing.toFixed(0)})`}>
        <ellipse cy={7} rx={4.6} ry={8} fill={BEE.body} />
        <path d="M-4.3,4.5h8.6M-4.5,8h9M-3.6,11.5h7.2" stroke={BEE.stripe} strokeWidth={1.7} />
      </g>
      <ellipse cx={-5} cy={3} rx={2.6} ry={7} fill={BEE.wing} fillOpacity={0.6} transform="rotate(24 -5 3)" />
      <ellipse cx={5} cy={3} rx={2.6} ry={7} fill={BEE.wing} fillOpacity={0.6} transform="rotate(-24 5 3)" />
      <circle cy={-3} r={4} fill={BEE.stripe} />
      <ellipse cy={-8.5} rx={3.3} ry={2.7} fill={BEE.body} />
      <path d="M-1.5,-11l-2,-3.5M1.5,-11l2,-3.5" stroke={BEE.body} strokeWidth={0.9} />
    </g>
  );
}

/** A tick every ten degrees round the dance, a long one every thirty. */
const TICKS = Array.from({ length: 36 }, (_, i) => {
  const [from, to] = [COMB.r, COMB.r - (i % 3 ? 4 : 9)];
  return `M${xy(at(COMB.cx, COMB.cy, from, 10 * i))}L${xy(at(COMB.cx, COMB.cy, to, 10 * i))}`;
}).join("");

/** The upright comb in the dark: straight up stands for the sun. */
function Comb({ shown, beat, running, told }: { shown: DanceFigures; beat: number; running: boolean; told: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.waggle.scene.${key}`);
  const { cx, cy } = COMB;
  const up = shown.altitude_deg > 0;
  const length = RUN.least + RUN.perS * shown.run_s;
  const bee = beeAt(beat, shown.run_s, shown.back_s, length);
  // Ten swings a second to the eye; a real bee's are quicker than a screen shows.
  const swing = bee.waggling && running ? 15 * Math.sin(2 * Math.PI * 10 * bee.second) : 0;
  const seconds = running && bee.waggling ? formatNumber(bee.second, 1, locale) : formatNumber(shown.run_s, 2, locale);
  return (
    <g fontSize={14} fill={HIVE.ink}>
      <rect {...{ x: COMB.x, y: COMB.y, width: COMB.width, height: COMB.height }} rx={8} fill={HIVE.ground} />
      <rect {...{ x: COMB.x, y: COMB.y, width: COMB.width, height: COMB.height }} rx={8} fill="url(#waggle-cells)" />
      <path d={TICKS} stroke={HIVE.ink} strokeOpacity={0.75} />
      <line x1={cx} y1={cy} x2={cx} y2={cy - COMB.r + 12} stroke={HIVE.sun} strokeWidth={2} strokeDasharray="5 4" />
      <SunSign x={cx} y={cy - COMB.r - 14} />
      {up && (
        <g>
          <path d={arc(cx, cy, ARC_R, 0, shown.dance_deg)} fill="none" stroke={HIVE.way} strokeWidth={3} />
          <g transform={`translate(${cx} ${cy}) rotate(${shown.dance_deg.toFixed(2)})`}>
            <line y1={length / 2} y2={-length / 2 - 12} stroke={HIVE.way} strokeWidth={2.4} />
            <path d={`M-5,${-length / 2 - 11}h10l-5,-10z`} fill={HIVE.way} />
            <Bee {...bee} swing={swing} />
          </g>
          <text x={COMB.x + 8} y={COMB.y + COMB.height - 9} data-run>
            {`${seconds} s`}
          </text>
          {told && (
            <text x={COMB.x + COMB.width - 8} y={COMB.y + COMB.height - 9} textAnchor="end">
              {`${formatNumber(Math.abs(shown.dance_deg), 0, locale)}°`}
            </text>
          )}
        </g>
      )}
      {!up && (
        <text x={cx} y={cy + 5} textAnchor="middle">
          {s("no_dance")}
        </text>
      )}
    </g>
  );
}

const mapR = (metres: number) => (metres / MOST_M) * MAP.r;

function Blossom({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} data-flowers>
      {Array.from({ length: 6 }, (_, i) => (
        <circle key={i} cy={-4.6} r={3.3} fill={MEADOW.way} transform={`rotate(${60 * i})`} />
      ))}
      <circle r={2.8} fill={SUN.fill} />
    </g>
  );
}

function Flag({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} data-flag>
      <line y2={-19} stroke={FLAG} strokeWidth={2} />
      <path d="M0,-19l13,4.5l-13,4.5z" fill={FLAG} />
      <circle r={2.4} fill={FLAG} />
    </g>
  );
}

/** The patch about half of all dances for these flowers point into, `turn` the map's own turn. */
function Patch({ flowers, shown, turn }: { flowers: Spot; shown: DanceFigures; turn: number }) {
  const [near, far] = [mapR(shown.from_m), mapR(Math.min(shown.to_m, 1.06 * MOST_M))];
  const from = flowers.bearing_deg - turn - SPREAD_DEG;
  const outer = arc(MAP.cx, MAP.cy, far, from, 2 * SPREAD_DEG);
  const inner = arc(MAP.cx, MAP.cy, near, from + 2 * SPREAD_DEG, -2 * SPREAD_DEG);
  return <path data-patch d={`${outer}${inner.replace("M", "L")}Z`} fill={MEADOW.way} fillOpacity={0.28} />;
}

/** The country round the hive, north up or, `turn` degrees round, the sun up. */
function Country({
  shown,
  flowers,
  flag,
  patch,
  turn,
}: {
  shown: DanceFigures;
  flowers: Spot | null;
  flag: Spot | null;
  patch: boolean;
  turn: number;
}) {
  const { t } = useTranslation();
  const { cx, cy, r } = MAP;
  const up = shown.altitude_deg > 0;
  const sun = shown.azimuth_deg - turn;
  const spot = (p: Spot) => at(cx, cy, mapR(p.distance_m), p.bearing_deg - turn);
  const far = flowers && spot(flowers);
  const flagAt = flag && spot(flag);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 6} fill={up ? MEADOW.ground : MEADOW.night} />
      {[1, 2, 3, 4].map((km) => (
        <circle key={km} cx={cx} cy={cy} r={mapR(1000 * km)} fill="none" stroke={MEADOW.ring} strokeOpacity={0.6} />
      ))}
      {[2, 4].map((km) => (
        <text key={km} x={cx + 3} y={cy + mapR(1000 * km) - 3} fontSize={11} fill={MEADOW.ink}>
          {`${km} km`}
        </text>
      ))}
      {(["north", "east", "south", "west"] as const).map((name, i) => {
        const [x, y] = at(cx, cy, r - 5, 90 * i - turn);
        return (
          <text key={name} x={x} y={y + 5} fontSize={14} fontWeight={600} textAnchor="middle" fill={MEADOW.ink}>
            {t(`experiments.waggle.scene.${name}`)}
          </text>
        );
      })}
      {patch && flowers && <Patch flowers={flowers} shown={shown} turn={turn} />}
      {up && (
        <path d={`M${cx},${cy}L${xy(at(cx, cy, r, sun))}`} stroke={SUN.edge} strokeWidth={2} strokeDasharray="5 4" />
      )}
      {up && far && (
        <g>
          <path d={arc(cx, cy, ARC_R, sun, shown.dance_deg)} fill="none" stroke={MEADOW.way} strokeWidth={3} />
          <path d={`M${cx},${cy}L${xy(far)}`} stroke={MEADOW.way} strokeWidth={2.4} />
        </g>
      )}
      {up && <SunSign x={at(cx, cy, r + 13, sun)[0]} y={at(cx, cy, r + 13, sun)[1]} />}
      <path d={`M${cx - 6},${cy + 6}v-8l6,-5l6,5v8z`} fill={BEE.body} stroke={MEADOW.ink} />
      {far && <Blossom x={far[0]} y={far[1]} />}
      {flagAt && <Flag x={flagAt[0]} y={flagAt[1]} />}
    </g>
  );
}

/**
 * The comb and the map side by side: the angle from straight up on the one is the angle
 * from the sun on the other. `flowers` is null while the reader has yet to find them;
 * `flag` is the reader's guess. `onSpot` takes a press on the map, or the flowers (or the
 * flag) dragged.
 */
export function DanceView({
  shown,
  beat,
  running,
  flowers,
  flag = null,
  patch = false,
  sunUp = false,
  onSpot,
}: {
  shown: DanceFigures;
  beat: number;
  running: boolean;
  flowers: Spot | null;
  flag?: Spot | null;
  patch?: boolean;
  sunUp?: boolean;
  onSpot?: (spot: Spot) => void;
}) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.waggle.scene.${key}`);
  const turn = sunUp ? shown.azimuth_deg : 0;
  const holding = useRef(false);
  const place = (svg: SVGSVGElement, clientX: number, clientY: number, anywhere: boolean) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onSpot) return;
    const [dx, dy] = [p[0] - MAP.cx, p[1] - MAP.cy];
    const metres = (Math.hypot(dx, dy) / MAP.r) * MOST_M;
    if (!anywhere && metres > 1.06 * MOST_M) return;
    onSpot({
      distance_m: Math.min(MOST_M, Math.max(LEAST_M, 10 * Math.round(metres / 10))),
      bearing_deg: (((Math.round(Math.atan2(dx, -dy) / RAD + turn) % 360) + 360) % 360) as number,
    });
  };
  const release = () => {
    holding.current = false;
  };
  const handle = flag ?? flowers;
  const handleAt = handle && at(MAP.cx, MAP.cy, mapR(handle.distance_m), handle.bearing_deg - turn);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.waggle.view_dance")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onClick={(e: MouseEvent<SVGSVGElement>) => place(e.currentTarget, e.clientX, e.clientY, false)}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <pattern id="waggle-cells" width={20} height={34.6} patternUnits="userSpaceOnUse">
          <path
            d="M10,0V5.8L0,11.5V23.1L10,28.9V34.6M10,5.8L20,11.5V23.1L10,28.9"
            fill="none"
            stroke={HIVE.cell}
            strokeWidth={1.4}
          />
        </pattern>
      </defs>
      <g fontSize={15} className="fill-current">
        <text x={COMB.x + 2} y={19}>
          {s("comb")}
        </text>
        <text x={SCENE.width - 8} y={19} textAnchor="end">
          {s("map")}
        </text>
      </g>
      <Comb shown={shown} beat={beat} running={running} told={flowers !== null} />
      <Country {...{ shown, flowers, flag, patch, turn }} />
      {onSpot && handleAt && (
        <circle
          ref={holdTouch}
          cx={handleAt[0]}
          cy={handleAt[1]}
          r={20}
          fill="transparent"
          className="cursor-grab"
          onPointerDown={(e: PointerEvent<SVGCircleElement>) => {
            e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
            holding.current = true;
          }}
        />
      )}
    </svg>
  );
}

const RUN_HUE = 0;
const JUNE_HUE = 1;
const AUTUMN_HUE = 0;
/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 26, right: 310, base: 160, top: 24 };
const points = (line: readonly (readonly [number, number])[]) => line.map(xy).join(" ");

/** The two axes with their words. */
function Axes({
  up,
  along,
  yTicks,
  xTicks,
}: {
  up: string;
  along: string;
  yTicks: readonly { y: number; text: string }[];
  xTicks: readonly { x: number; text: string }[];
}) {
  return (
    <g fontSize={9} className="fill-current">
      <path
        d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {yTicks.map(({ y, text }) => (
        <text key={text} x={CHART.left - 4} y={y + 3} textAnchor="end">
          {text}
        </text>
      ))}
      {xTicks.map(({ x, text }) => (
        <text key={text} x={x} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const MOST_S = 4.5;
const kmX = (metres: number) => CHART.left + (metres / MOST_M) * (CHART.right - CHART.left);
const secondY = (s: number) => CHART.base - (s / MOST_S) * (CHART.base - CHART.top);
const STEPS_M = Array.from({ length: 45 }, (_, i) => LEAST_M * (i + 1));

/** How long the waggle run is for flowers so far away, with the band dances scatter in. The run
 *  measured is a level line; where it meets the curve is marked once the place is `told`. */
export function RunChart({ run, told }: { run: number; told: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.waggle.chart.${key}`);
  const edge = (sign: number) => STEPS_M.map((m) => [kmX(m), secondY(runS(m) + sign * runSdS(m))] as const);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.waggle.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.18}>
        {[1, 2, 3, 4].map((n) => (
          <path key={n} d={`M${kmX(1000 * n)},${CHART.top}V${CHART.base}M${CHART.left},${secondY(n)}H${CHART.right}`} />
        ))}
      </g>
      <Axes
        up={c("axis_run")}
        along={c("axis_distance")}
        yTicks={[0, 1, 2, 3, 4].map((n) => ({ y: secondY(n), text: formatNumber(n, 0, locale) }))}
        xTicks={[1, 2, 3, 4].map((n) => ({ x: kmX(1000 * n), text: formatNumber(n, 0, locale) }))}
      />
      <polygon points={points([...edge(1), ...edge(-1).reverse()])} fill={hue(RUN_HUE)} fillOpacity={0.22} />
      <polyline
        points={points(STEPS_M.map((m) => [kmX(m), secondY(runS(m))] as const))}
        fill="none"
        stroke={hue(RUN_HUE)}
        strokeWidth={2.2}
      />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={secondY(run)}
        y2={secondY(run)}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      {told !== null && (
        <g>
          <line
            x1={kmX(told)}
            x2={kmX(told)}
            y1={secondY(run)}
            y2={CHART.base}
            stroke="currentColor"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          <circle cx={kmX(told)} cy={secondY(run)} r={4.2} fill={hue(RUN_HUE)} />
        </g>
      )}
    </svg>
  );
}

/** 21 June and 23 September. */
const TURN_DAYS = [
  { key: "june", day: 172, hue: JUNE_HUE },
  { key: "autumn", day: 266, hue: AUTUMN_HUE },
] as const;
const MOST_TURN = 40;
const EVEN_TURN = 15;
const hourX = (h: number) =>
  CHART.left + ((h - FIRST_CLOCK_H) / (LAST_CLOCK_H - FIRST_CLOCK_H)) * (CHART.right - CHART.left);
const turnY = (deg: number) => CHART.base - (deg / MOST_TURN) * (CHART.base - CHART.top);

/** How far the dance for one place turns in an hour, through a day in June and one in September;
 *  the dashed line is the even pace of the hands of a clock with 24 hours. */
export function TurnView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.waggle.turn.${key}`);
  const lines = useMemo(() => TURN_DAYS.map((d) => ({ ...d, line: course(d.day) })), []);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.waggle.view_turn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_turn")}
        along={c("axis_clock")}
        yTicks={[0, 10, 20, 30, 40].map((n) => ({ y: turnY(n), text: formatNumber(n, 0, locale) }))}
        xTicks={[6, 9, 12, 15, 18, 21].map((n) => ({ x: hourX(n), text: formatNumber(n, 0, locale) }))}
      />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={turnY(EVEN_TURN)}
        y2={turnY(EVEN_TURN)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={CHART.right} y={turnY(EVEN_TURN) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("even")}
      </text>
      {lines.map(({ key, line, hue: which }) => (
        <polyline
          key={key}
          points={points(line.map(([h, deg]) => [hourX(h), turnY(deg)] as const))}
          fill="none"
          stroke={hue(which)}
          strokeWidth={2.2}
        />
      ))}
      <g fontSize={9.5} className="fill-current">
        <text x={hourX(14.9)} y={turnY(31)}>
          {c("june")}
        </text>
        <text x={hourX(11.2)} y={turnY(21.5)} textAnchor="end">
          {c("autumn")}
        </text>
      </g>
    </svg>
  );
}
