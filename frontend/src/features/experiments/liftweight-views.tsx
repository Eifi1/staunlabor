/**
 * The drawings of the lift's page: `SceneView` (the car, the counterweight, the wheel, the motor's power and the meter),
 * `PowerChart` (the power over the load, up and down) and `WorstChart` (the hardest ride over the counterweight).
 *
 * Apart from `liftweight-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `liftweight-sections.tsx` the text. Every number drawn is the port's (`simulate/liftweight.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CAR_KG,
  figures,
  LOAD_KG,
  WEIGHT_KG,
  worstW,
  type Ride,
  type RideFigures,
  type Way,
} from "./simulate/liftweight";
import { STAGE, VIEW_FRAME } from "./stage";

/** Power taken and given back, the car, its people and the counterweight: the same in both themes. */
const TAKES = "rgb(222 98 48)";
const GIVES = "rgb(46 150 92)";
const CAR = "rgb(120 164 208)";
const PEOPLE = "rgb(38 62 92)";
const IRON = "rgb(128 128 134)";
/** Below this the motor has as good as nothing to do, W. */
export const IDLE_W = 50;

/** The page's words and the language numbers are written in. */
export function useLiftWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.liftweight.${key}`, values);
  return { say, locale };
}

/** Kilowatts without their sign: whether they are taken or given is said beside them. */
export const kwText = (watts: number, locale: string) => formatNumber(Math.abs(watts) / 1000, 1, locale);

/** The wheel, its ropes and what hangs on them, in the drawing's units; the car's way up its shaft. */
const WHEEL = { x: 104, y: 50, r: 36 } as const;
const BOX = { wide: 64, high: 52, top: 106, way: 122 } as const;
/** How many people a full car shows, and what each stands for, kg. */
const PERSON_KG = 80;

/** One of the people, feet at `y`. */
function Person({ x, y, faint }: { x: number; y: number; faint: boolean }) {
  return (
    <g fill={PEOPLE} opacity={faint ? 0.6 : 1}>
      <circle cx={x} cy={y - 21} r={3.4} />
      <rect x={x - 4.2} y={y - 17} width={8.4} height={17} rx={3} />
    </g>
  );
}

/** The car with its people, five in front and five behind. */
function Car({ y, load }: { y: number; load: number }) {
  const people = Math.round(load / PERSON_KG);
  const left = WHEEL.x - WHEEL.r - BOX.wide / 2;
  return (
    <g>
      <rect x={left} y={y} width={BOX.wide} height={BOX.high} rx={3} fill={CAR} stroke="currentColor" />
      {Array.from({ length: people }, (_, i) => people - 1 - i).map((i) => (
        <Person key={i} x={left + 8 + 12 * (i % 5)} y={y + (i < 5 ? 50 : 33)} faint={i >= 5} />
      ))}
    </g>
  );
}

/** The wheel, turned as far as the rope has run over it, the ropes, the car and the counterweight in their shaft. */
function Shaft({ ride, height, holds }: { ride: Ride; height: number; holds: boolean }) {
  const car = BOX.top + BOX.way * (1 - height);
  const weight = BOX.top + BOX.way * height;
  const [left, right] = [WHEEL.x - WHEEL.r, WHEEL.x + WHEEL.r];
  const turn = ((BOX.way * height) / WHEEL.r) * (180 / Math.PI);
  const tall = (BOX.high * ride.weight_kg) / WEIGHT_KG[1];
  const tip = ride.way === "up" ? 176 : 210;
  const tail = ride.way === "up" ? 210 : 176;
  const barb = ride.way === "up" ? 7 : -7;
  return (
    <g>
      <rect x={26} y={98} width={140} height={186} fill="var(--bg-surface)" stroke="currentColor" />
      <path
        d={`M${left} ${car}V${WHEEL.y}A${WHEEL.r} ${WHEEL.r} 0 0 1 ${right} ${WHEEL.y}V${weight}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <g transform={`rotate(${turn.toFixed(1)} ${WHEEL.x} ${WHEEL.y})`}>
        <circle
          cx={WHEEL.x}
          cy={WHEEL.y}
          r={WHEEL.r - 3}
          fill="var(--bg-surface)"
          stroke={holds ? IRON : TAKES}
          strokeWidth={5}
        />
        <path d={`M${WHEEL.x - 28} ${WHEEL.y}h56M${WHEEL.x} ${WHEEL.y - 28}v56`} stroke={IRON} strokeWidth={4} />
        <circle cx={WHEEL.x} cy={WHEEL.y - 20} r={4} fill="currentColor" />
      </g>
      <Car y={car} load={ride.load_kg} />
      {tall > 0 && <rect x={right - 15} y={weight} width={30} height={tall} rx={2} fill={IRON} stroke="currentColor" />}
      <path
        d={`M112 ${tail}V${tip}m-6 ${barb}l6 ${-barb}l6 ${barb}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** The power bar's middle and its scale, units a kilowatt: no ride whose rope holds takes or gives 10 kW. */
const BAR = { x: 286, y: 92, perKw: 10 } as const;

/** What the motor does, as words and as a bar: to the right it takes, to the left it gives back. */
function Motor({ f }: { f: RideFigures }) {
  const { say, locale } = useLiftWords();
  const power = f.power_w;
  const words =
    power === null
      ? say("scene.slips")
      : Math.abs(power) < IDLE_W
        ? say("scene.idle")
        : say(power > 0 ? "scene.takes" : "scene.gives", { kw: kwText(power, locale) });
  const long = ((power ?? 0) / 1000) * BAR.perKw;
  return (
    <g className="fill-current">
      <text x={184} y={80} fontSize={14} fontWeight={600}>
        {words}
      </text>
      <rect x={BAR.x - 102} y={BAR.y} width={204} height={16} rx={2} fill="var(--bg-surface)" stroke="currentColor" />
      <rect
        x={Math.min(BAR.x, BAR.x + long)}
        y={BAR.y + 1}
        width={Math.abs(long)}
        height={14}
        fill={long > 0 ? TAKES : GIVES}
      />
      <line x1={BAR.x} y1={BAR.y - 4} x2={BAR.x} y2={BAR.y + 20} stroke="currentColor" strokeWidth={2} />
      <text x={184} y={BAR.y + 32} fontSize={11}>
        {say("scene.bar_gives")}
      </text>
      <text x={388} y={BAR.y + 32} fontSize={11} textAnchor="end">
        {say("scene.bar_takes")}
      </text>
    </g>
  );
}

/** The lift `at` (naught to one) of its ride, and what the meter has counted, Wh. */
export function SceneView({ ride, f, at, meter }: { ride: Ride; f: RideFigures; at: number; meter: number }) {
  const { say, locale } = useLiftWords();
  const kg = (value: number) => ({ kg: formatNumber(value, 0, locale) });
  return (
    <svg viewBox="0 0 400 290" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <Shaft ride={ride} height={ride.way === "up" ? at : 1 - at} holds={f.holds} />
      <rect x={184} y={13} width={11} height={11} fill={CAR} stroke="currentColor" />
      <rect x={184} y={35} width={11} height={11} fill={IRON} stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        <text x={202} y={23}>
          {say("scene.car", kg(CAR_KG + ride.load_kg))}
        </text>
        <text x={202} y={45}>
          {say("scene.weight", kg(ride.weight_kg))}
        </text>
        <text x={184} y={164}>
          {say("scene.meter")}
        </text>
      </g>
      <Motor f={f} />
      <rect x={184} y={172} width={130} height={34} rx={4} fill="var(--bg-surface)" stroke="currentColor" />
      <text x={304} y={196} fontSize={20} fontWeight={600} textAnchor="end" className="fill-current">
        {`${formatNumber(meter, 1, locale)}\u00a0Wh`}
      </text>
    </svg>
  );
}

/** The charts' frame in their own units, and what its axes run over. */
const CHART = { width: 330, height: 216, left: 42, right: 312, top: 58, base: 174 } as const;
interface Range {
  x: readonly [number, number];
  y: readonly [number, number];
}

const scale = ({ x, y }: Range) => ({
  across: (v: number) => CHART.left + ((v - x[0]) / (x[1] - x[0])) * (CHART.right - CHART.left),
  up: (v: number) => CHART.base - ((v - y[0]) / (y[1] - y[0])) * (CHART.base - CHART.top),
});

/** Both axes with their figures and what stands along each; the line across is where the power is naught. */
function Axes({ range, xs, ys, along, above }: AxesProps) {
  const { locale } = useLiftWords();
  const { across, up } = scale(range);
  return (
    <g className="fill-current" fontSize={11}>
      <text x={8} y={46}>
        {above}
      </text>
      <line x1={CHART.left} y1={up(0)} x2={CHART.right} y2={up(0)} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ys.map((v) => (
        <text key={v} x={CHART.left - 5} y={up(v) + 4} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {xs.map((v) => (
        <text key={v} x={across(v)} y={CHART.base + 15} textAnchor="middle">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 33} textAnchor="middle">
        {along}
      </text>
    </g>
  );
}

interface AxesProps {
  range: Range;
  xs: readonly number[];
  ys: readonly number[];
  along: string;
  above: string;
}

/** A line's name above the chart, beside a piece of what it names. */
function Key({ row, name, children }: { row: number; name: string; children: ReactNode }) {
  return (
    <g transform={`translate(10 ${12 + 15 * row})`}>
      {children}
      <text x={26} y={4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

const POWER: Range = { x: LOAD_KG, y: [-6, 10] };
const STEP_KG = 10;

/** The power for every load one way, in pieces: where the rope slips there is none. */
function pieces(weight: number, way: Way): string[] {
  const { across, up } = scale(POWER);
  const out: string[][] = [[]];
  for (let load = LOAD_KG[0]; load <= LOAD_KG[1]; load += STEP_KG) {
    const { power_w } = figures({ load_kg: load, weight_kg: weight, way });
    if (power_w === null) out.push([]);
    else out[out.length - 1].push(`${across(load).toFixed(1)},${up(power_w / 1000).toFixed(1)}`);
  }
  return out.filter((piece) => piece.length > 0).map((piece) => piece.join(" "));
}

/** What the motor takes or gives over the load, up and down; the dot is this ride. */
export function PowerChart({ ride, f }: { ride: Ride; f: RideFigures }) {
  const { say } = useLiftWords();
  const hue = useChartHue();
  const { across, up } = scale(POWER);
  const ways: readonly { way: Way; dash?: string }[] = [{ way: "up" }, { way: "down", dash: "6 3" }];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_power")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        range={POWER}
        xs={[0, 200, 400, 600, 800]}
        ys={[-5, 0, 5, 10]}
        along={say("power.along")}
        above={say("power.up")}
      />
      {ways.map(({ way, dash }, i) => (
        <g key={way}>
          <Key row={i} name={say(`power.${way}ward`)}>
            <line x1={0} x2={20} stroke={hue(i)} strokeWidth={2.5} strokeDasharray={dash} />
          </Key>
          {pieces(ride.weight_kg, way).map((line) => (
            <polyline key={line} points={line} fill="none" stroke={hue(i)} strokeWidth={2.5} strokeDasharray={dash} />
          ))}
        </g>
      ))}
      {f.power_w !== null && (
        <circle
          cx={across(ride.load_kg)}
          cy={up(f.power_w / 1000)}
          r={4.5}
          fill={hue(ride.way === "up" ? 0 : 1)}
          stroke="currentColor"
        />
      )}
    </svg>
  );
}

const WORST: Range = { x: WEIGHT_KG, y: [0, 25] };

/** The hardest ride over the counterweight: two straight lines that meet at the easiest; shaded where the rope holds. */
export function WorstChart({ weight }: { weight: number }) {
  const { say } = useLiftWords();
  const hue = useChartHue();
  const { across, up } = scale(WORST);
  // The full car needs the heaviest counterweight at least, the empty one bears the least at most.
  const from = across(figures({ load_kg: LOAD_KG[1], weight_kg: weight, way: "up" }).lightest_kg);
  const to = across(figures({ load_kg: LOAD_KG[0], weight_kg: weight, way: "up" }).heaviest_kg);
  const line = Array.from({ length: 91 }, (_, i) => i * 20)
    .map((kg) => `${across(kg).toFixed(1)},${up(worstW(kg) / 1000).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={from} y={CHART.top} width={to - from} height={CHART.base - CHART.top} fill={GIVES} opacity={0.25} />
      <Key row={0} name={say("trick.worst")}>
        <line x1={0} x2={20} stroke={hue(0)} strokeWidth={2.5} />
      </Key>
      <Key row={1} name={say("trick.holds")}>
        <rect y={-5} width={20} height={10} fill={GIVES} opacity={0.25} />
      </Key>
      <Axes
        range={WORST}
        xs={[0, 600, 1200, 1800]}
        ys={[0, 10, 20]}
        along={say("trick.along")}
        above={say("trick.up")}
      />
      <polyline points={line} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <circle cx={across(weight)} cy={up(worstW(weight) / 1000)} r={4.5} fill={hue(0)} stroke="currentColor" />
    </svg>
  );
}
