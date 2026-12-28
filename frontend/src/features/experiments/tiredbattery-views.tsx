/**
 * The drawings of the tired battery's page: `SceneView`, `PowerChart` and `VoltageChart`.
 *
 * Apart from `tiredbattery-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tiredbattery-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/tiredbattery.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CLOCK_END,
  TORCH_V,
  figures,
  loadedVolts,
  restVolts,
  type Setup,
  type TiredbatteryFigures,
} from "./simulate/tiredbattery";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The torch's light and the clock that goes, the same in the light and the dark appearance. */
const LIGHT = "#facc15";
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;
const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** The scene in its own units: the torch at the left, the battery in the middle, the clock at the right, two lines of words below. */
const SCENE = { width: 360, height: 256, torch: 66, battery: 180, clock: 294, names: 224, states: 244 } as const;
const CELL = { top: 62, high: 134, wide: 48 } as const;
const DIAL = { y: 128, r: 52 } as const;
/** How often the minute hand goes round while the battery is used up: a sign that the clock goes, not its real pace. */
const TURNS = 8;

/** A torch standing on its end, its beam upwards. */
function Torch({ lit }: { lit: boolean }) {
  const x = SCENE.torch;
  return (
    <g>
      {lit && (
        <path
          data-testid="beam"
          d={`M${x - 22},98 L${x - 54},16 H${x + 54} L${x + 22},98 Z`}
          fill={LIGHT}
          opacity={0.45}
        />
      )}
      <path d={`M${x - 24},98 H${x + 24} L${x + 14},124 V200 H${x - 14} V124 Z M${x - 14},124 H${x + 14}`} {...LINE} />
      <path d={`M${x - 22},98 q22,-14 44,0 Z`} {...LINE} fill={lit ? LIGHT : "none"} />
      <rect x={x - 4} y={142} width={8} height={16} rx={4} {...LINE} />
    </g>
  );
}

/** The battery, filled as far as its charge goes. */
function Cell({ charge, colour }: { charge: number; colour: string }) {
  const [left, high] = [SCENE.battery - CELL.wide / 2, CELL.high * charge];
  return (
    <g>
      <rect
        data-testid="charge"
        x={left}
        y={CELL.top + CELL.high - high}
        width={CELL.wide}
        height={high}
        fill={colour}
        fillOpacity={0.55}
      />
      <rect x={left} y={CELL.top} width={CELL.wide} height={CELL.high} rx={4} {...LINE} />
      <path d={`M${SCENE.battery - 9},${CELL.top} v-8 h18 v8`} {...LINE} />
    </g>
  );
}

function hand(turns: number, length: number): string {
  const angle = 2 * Math.PI * turns;
  const [x, y] = [SCENE.clock + length * Math.sin(angle), DIAL.y - length * Math.cos(angle)];
  return `M${SCENE.clock},${DIAL.y} L${x.toFixed(2)},${y.toFixed(2)}`;
}

/** A wall clock; its hands stop with the charge at which it stops. */
function Clock({ charge }: { charge: number }) {
  const turns = TURNS * (1 - Math.max(charge, CLOCK_END));
  return (
    <g>
      <circle cx={SCENE.clock} cy={DIAL.y} r={DIAL.r} {...LINE} />
      {Array.from({ length: 12 }, (_, k) => (
        <path
          key={k}
          d="M0,-46 V-41"
          transform={`translate(${SCENE.clock},${DIAL.y}) rotate(${30 * k})`}
          stroke="currentColor"
          strokeWidth={k % 3 ? 1 : 2.5}
        />
      ))}
      <path d={hand(10 / 12 + turns / 12, 24)} {...LINE} strokeWidth={4} />
      <path data-testid="minutes" d={hand(turns, 37)} {...LINE} strokeWidth={2.5} />
      <circle cx={SCENE.clock} cy={DIAL.y} r={3} fill="currentColor" />
    </g>
  );
}

/** The same battery beside a torch and a clock: which of the two it still drives. */
export function SceneView({ setup, shown }: { setup: Setup; shown: TiredbatteryFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.tiredbattery.scene.${key}`);
  const words = [
    { x: SCENE.torch, name: s("torch"), state: s(shown.lit ? "lit" : "dark") },
    {
      x: SCENE.battery,
      name: `${formatNumber(100 * setup.charge, 0, locale)}${NBSP}%`,
      state: `${formatNumber(shown.rest_v, 2, locale)}${NBSP}V`,
    },
    { x: SCENE.clock, name: s("clock"), state: s(shown.clock_runs ? "runs" : "stopped") },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tiredbattery.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Torch lit={shown.lit} />
      <Cell charge={setup.charge} colour={hue(0)} />
      <Clock charge={setup.charge} />
      {words.map(({ x, name, state }) => (
        <g key={x} textAnchor="middle" fontSize={14}>
          <text x={x} y={SCENE.names} className="fill-current">
            {name}
          </text>
          <text x={x} y={SCENE.states} fontWeight={600} fill="var(--text-primary)">
            {state}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Both charts' box in their own units. */
const BOX = { width: 360, height: 270, left: 48, right: 344, top: 34, base: 214 } as const;

interface Tick {
  at: number;
  text: string;
}

/** The axes with their numbers and names. */
function Axes({ across, up, along, high }: { across: Tick[]; up: Tick[]; along: string; high: string }) {
  return (
    <g fontSize={12} className="fill-current">
      {up.map(({ at, text }) => (
        <g key={text}>
          <path d={`M${BOX.left},${at} H${BOX.right}`} stroke="currentColor" strokeOpacity={0.15} />
          <text x={BOX.left - 6} y={at + 4} textAnchor="end">
            {text}
          </text>
        </g>
      ))}
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={BOX.base + 17} textAnchor="middle">
          {text}
        </text>
      ))}
      <path d={`M${BOX.left},${BOX.top} V${BOX.base} H${BOX.right}`} fill="none" stroke="currentColor" />
      <text x={8} y={18}>
        {high}
      </text>
      <text x={(BOX.left + BOX.right) / 2} y={BOX.base + 40} textAnchor="middle">
        {along}
      </text>
    </g>
  );
}

const pathOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
const evenly = (from: number, to: number, parts: number) =>
  Array.from({ length: parts + 1 }, (_, k) => from + ((to - from) * k) / parts);

/** The power chart's ends, A and W. */
const MOST = { amps: 3, watts: 2.2 } as const;
const ampX = (amps: number) => BOX.left + (amps / MOST.amps) * (BOX.right - BOX.left);
const wattY = (watts: number) => BOX.base - (watts / MOST.watts) * (BOX.base - BOX.top);

/** What the battery gives at each current, and the line of what the torch needs. */
export function PowerChart({ setup, shown }: { setup: Setup; shown: TiredbatteryFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.tiredbattery.power.${key}`, values);
  const { rest_v: rest, inner_ohm: ohm } = shown;
  const point = (amps: number) => [ampX(amps), wattY(amps * (rest - ohm * amps))] as const;
  // Where the voltage is down to 0.8 V: beyond it the torch's electronics give up.
  const limit = Math.min(MOST.amps, (rest - TORCH_V) / ohm);
  const last = Math.min(MOST.amps, rest / ohm);
  const need = wattY(setup.power_w);
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.tiredbattery.view_power")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={[0, 1, 2, 3].map((a) => ({ at: ampX(a), text: `${formatNumber(a, 0, locale)}${NBSP}A` }))}
        up={[0.5, 1, 1.5, 2].map((w) => ({ at: wattY(w), text: `${formatNumber(w, 1, locale)}${NBSP}W` }))}
        along={c("along")}
        high={c("up")}
      />
      <path d={pathOf(evenly(limit, last, 40).map(point))} {...LINE} stroke={hue(0)} strokeOpacity={0.35} />
      <path data-testid="gives" d={pathOf(evenly(0, limit, 40).map(point))} {...LINE} stroke={hue(0)} strokeWidth={3} />
      <path d={`M${BOX.left},${need} H${BOX.right}`} {...LINE} stroke={hue(1)} strokeDasharray="6 5" />
      {shown.lit && (
        <circle
          data-testid="at-work"
          cx={ampX(shown.torch_a)}
          cy={need}
          r={6}
          fill={LIGHT}
          stroke="var(--text-primary)"
        />
      )}
      {/* Named above the axes: beside the line, the curve ran through the words. */}
      <path d="M156,14 h24" {...LINE} stroke={hue(1)} strokeDasharray="6 5" />
      <text x={BOX.right} y={18} fontSize={13} textAnchor="end" fill="var(--text-primary)">
        {c("need", { power: formatNumber(setup.power_w, 2, locale) })}
      </text>
    </svg>
  );
}

/** The voltage chart's ends, V. */
const VOLTS = { least: 0.7, most: 1.7 } as const;
/** The full battery at the left, the empty one at the right. */
const chargeX = (charge: number) => BOX.right - charge * (BOX.right - BOX.left);
const voltY = (volts: number) => BOX.base - ((volts - VOLTS.least) / (VOLTS.most - VOLTS.least)) * (BOX.base - BOX.top);

/** The voltage over the charge left: at rest, as the clock finds it, and under the torch of the page's start, up to where that goes out. */
export function VoltageChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tiredbattery.voltage.${key}`);
  const end = figures(setup).torch_end;
  const clockV = restVolts(CLOCK_END);
  // At the end itself rounding may already find the torch dark: its dot is drawn from the port's end and its 0.8 V.
  const under = evenly(1, end, 60)
    .map((charge) => [charge, loadedVolts(charge, setup.power_w, setup.celsius)] as const)
    .filter(([, volts]) => volts > 0)
    .map(([charge, volts]) => [chargeX(charge), voltY(volts)] as const);
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.tiredbattery.view_voltage")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={[1, 0.5, 0].map((q) => ({ at: chargeX(q), text: `${formatNumber(100 * q, 0, locale)}${NBSP}%` }))}
        up={[0.8, 1, 1.2, 1.4, 1.6].map((v) => ({ at: voltY(v), text: `${formatNumber(v, 1, locale)}${NBSP}V` }))}
        along={c("along")}
        high={c("up")}
      />
      <path d={`M${BOX.left},${voltY(TORCH_V)} H${BOX.right}`} {...LINE} stroke={hue(1)} strokeDasharray="6 5" />
      <path d={`M${BOX.left},${voltY(clockV)} H${BOX.right}`} {...LINE} stroke={hue(0)} strokeDasharray="6 5" />
      <path
        d={pathOf(evenly(1, 0, 10).map((q) => [chargeX(q), voltY(restVolts(q))] as const))}
        {...LINE}
        stroke={hue(0)}
        strokeWidth={3}
      />
      <path data-testid="under-torch" d={pathOf(under)} {...LINE} stroke={hue(1)} strokeWidth={3} />
      <circle cx={chargeX(end)} cy={voltY(TORCH_V)} r={5} fill={hue(1)} />
      <circle cx={chargeX(CLOCK_END)} cy={voltY(clockV)} r={5} fill={hue(0)} />
      <g fontSize={13} fill="var(--text-primary)" {...HALO}>
        <text x={chargeX(0.45)} y={voltY(1.29) - 20} textAnchor="middle">
          {c("clock")}
        </text>
        <text x={chargeX(end) + 11} y={voltY(0.92)}>
          {c("torch")}
        </text>
      </g>
    </svg>
  );
}
