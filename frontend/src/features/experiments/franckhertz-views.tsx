/**
 * The drawings of the page of Franck and Hertz's tube: `TubeView`, `ShareChart`, `LeftView`.
 *
 * Apart from `franckhertz-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `franckhertz-sections.tsx` the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/franckhertz.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COUNTED,
  GAP_MM,
  MOST_V,
  SLICES,
  STEPS_EV,
  arrivedOf,
  flights,
  leftEv,
  share,
  type Flight,
  type Tube,
  type TubeFigures,
} from "./simulate/franckhertz";
import { STAGE, VIEW_FRAME } from "./stage";

const ELECTRON_HUE = 2;
const LIGHT_HUE = 4;

/** The tube and the energy under it, in their own units: the wire, the mesh and the plate, the glass, the energy's axis. */
const SCENE = {
  width: 560,
  height: 306,
  wire: 50,
  mesh: 430,
  plate: 510,
  glass: 30,
  floor: 134,
  top: 180,
  base: 276,
} as const;
/** The electrons drawn at once, each in a lane of its own, how long one is on its way, s, and its share of that in the gas. */
const SHOWN = 12;
const TRIP_S = 5;
const IN_GAS = 0.82;
/** The gas's atoms, scattered once by the golden ratio. */
const ATOMS = Array.from({ length: 60 }, (_, i) => ({
  x: SCENE.wire + 14 + ((i * 0.618034) % 1) * (SCENE.mesh - SCENE.wire - 28),
  y: SCENE.glass + 10 + (((i + 0.5) / 60) % 1) * (SCENE.floor - SCENE.glass - 20),
}));

const across = (mm: number) => SCENE.wire + (mm / GAP_MM) * (SCENE.mesh - SCENE.wire);
/** An electron's energy `mm` from the wire, eV. */
const energyAt = (tube: Tube, flight: Flight, mm: number) =>
  (tube.volts * mm) / GAP_MM - flight.hits_mm.filter((hit) => hit <= mm).length * STEPS_EV[tube.gas];

/** One electron on its way: through the gas, bouncing, then over to the plate or back onto the mesh. */
function Electron({
  tube,
  flight,
  lane,
  part,
  colour,
}: {
  tube: Tube;
  flight: Flight;
  lane: number;
  part: number;
  colour: string;
}) {
  const mm = Math.min(1, part / IN_GAS) * GAP_MM;
  const after = Math.max(0, (part - IN_GAS) / (1 - IN_GAS));
  // Past the mesh it reaches the plate, or turns round at the most two thirds of the way over.
  const over = flight.arrives ? after * (SCENE.plate - SCENE.mesh - 4) : 46 * 4 * after * (1 - after);
  const x = across(mm) + over;
  const zigzag = tube.gas === "empty" ? 0 : 3 * Math.sin(mm * 9 + lane);
  const y = SCENE.glass + 12 + (lane / (SHOWN - 1)) * (SCENE.floor - SCENE.glass - 24) + (after > 0 ? 0 : zigzag);
  const tail = 5 * Math.sqrt(Math.max(0, energyAt(tube, flight, mm)));
  return (
    <g>
      <line
        x1={Math.max(SCENE.wire, x - tail)}
        y1={y}
        x2={x}
        y2={y}
        stroke={colour}
        strokeWidth={2}
        strokeOpacity={0.5}
      />
      <circle cx={x} cy={y} r={3} fill={colour} />
    </g>
  );
}

/** One electron's energy along its way, and at its end what it has left at the mesh. */
function EnergyLine({ tube, flight, colour }: { tube: Tube; flight: Flight; colour: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => `${formatNumber(v, 1, locale)}\u00a0eV`;
  const step = STEPS_EV[tube.gas];
  // Room for a step, and for an electron that hits late; all of the voltage where nothing is hit.
  const peak = Math.max(0, ...flight.hits_mm.map((hit, k) => (tube.volts * hit) / GAP_MM - k * step), flight.left_ev);
  const most = step ? Math.max(1.2 * step + (1.5 * tube.way_mm * MOST_V) / GAP_MM, peak) : MOST_V;
  const y = (ev: number) => SCENE.base - (ev / most) * (SCENE.base - SCENE.top);
  const corners: [mm: number, ev: number][] = [[0, 0]];
  flight.hits_mm.forEach((hit, k) => {
    const before = (tube.volts * hit) / GAP_MM - k * step;
    corners.push([hit, before], [hit, Math.max(0, before - step)]);
  });
  corners.push([GAP_MM, flight.left_ev]);
  const line = corners.map(([mm, ev]) => `${across(mm).toFixed(1)},${y(ev).toFixed(1)}`).join(" ");
  const end = y(flight.left_ev);
  // The step's words keep their place; the electron's give way to them, upwards or downwards.
  const gap = end - y(step);
  const words = step && Math.abs(gap) < 16 ? y(step) + (gap < 0 ? -16 : 16) : end;
  return (
    <g>
      <path
        d={`M${SCENE.wire},${SCENE.top - 4} V${SCENE.base} H${SCENE.mesh}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {step > 0 && (
        <g>
          <line
            x1={SCENE.wire}
            y1={y(step)}
            x2={SCENE.mesh}
            y2={y(step)}
            stroke={colour}
            strokeDasharray="5 4"
            strokeWidth={1.2}
          />
          <text x={SCENE.mesh + 10} y={y(step) + 4} fontSize={14} className="fill-current">
            {n(step)}
          </text>
        </g>
      )}
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={SCENE.mesh} cy={end} r={3.5} className="fill-current" />
      <text x={SCENE.mesh + 10} y={words + 4} fontSize={14} fontWeight={700} className="fill-current">
        {n(flight.left_ev)}
      </text>
      <text x={SCENE.wire} y={171} fontSize={14} className="fill-current">
        {t("experiments.franckhertz.scene.energy")}
      </text>
    </g>
  );
}

/** The wire, the mesh, the plate, the glass round them, and their names. */
function Electrodes({ tube, colour }: { tube: Tube; colour: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { glass, floor, wire, mesh, plate } = SCENE;
  const names = [
    { key: "wire", x: 14, anchor: "start" },
    { key: "mesh", x: mesh, anchor: "middle" },
    { key: "plate", x: 548, anchor: "end" },
  ] as const;
  const volts = (v: number) => `${formatNumber(v, 1, locale)}\u00a0V`;
  return (
    <g>
      <rect x={14} y={glass - 6} width={534} height={floor - glass + 12} rx={16} fill="none" stroke="currentColor" />
      <line x1={wire - 4} y1={glass + 4} x2={wire - 4} y2={floor - 4} stroke={colour} strokeWidth={4} />
      <line x1={mesh} y1={glass} x2={mesh} y2={floor} stroke="currentColor" strokeWidth={2.5} strokeDasharray="5 4" />
      <line x1={plate} y1={glass + 4} x2={plate} y2={floor - 4} stroke="currentColor" strokeWidth={5} />
      <g fontSize={14} className="fill-current">
        {names.map(({ key, x, anchor }) => (
          <text key={key} x={x} y={16} textAnchor={anchor}>
            {t(`experiments.franckhertz.scene.${key}`)}
          </text>
        ))}
        <text x={(wire + mesh) / 2} y={155} textAnchor="middle" fontWeight={700}>
          {volts(tube.volts)}
        </text>
        <text x={(mesh + plate) / 2} y={155} textAnchor="middle">
          {`\u2212${volts(tube.hold_v)}`}
        </text>
      </g>
    </g>
  );
}

/**
 * The tube from the side, `clock` seconds after the page opened: twelve electrons on their way from the wire to the mesh,
 * the bands where the atoms glow, and past the mesh those that reach the plate and those that turn back; under it, on the
 * same way, the energy of the first of them. All go equally fast in the drawing; a tail shows their energy.
 */
export function TubeView({
  tube,
  shown,
  seed,
  clock,
}: {
  tube: Tube;
  shown: TubeFigures;
  seed: number;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const drawn = flights(tube, seed, SHOWN);
  const slice = (SCENE.mesh - SCENE.wire) / SLICES;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.franckhertz.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.glow.map(
        (hits, i) =>
          hits > 0.01 && (
            <rect
              key={i}
              x={SCENE.wire + i * slice}
              y={SCENE.glass}
              width={slice + 0.3}
              height={SCENE.floor - SCENE.glass}
              fill={hue(LIGHT_HUE)}
              fillOpacity={0.75 * Math.min(1, hits)}
            />
          ),
      )}
      {tube.gas !== "empty" &&
        ATOMS.map(({ x, y }) => (
          <circle key={x} cx={x} cy={y} r={3.5} fill="none" stroke="currentColor" strokeOpacity={0.45} />
        ))}
      {tube.volts > 0 &&
        drawn.map((flight, i) => (
          <Electron
            key={i}
            tube={tube}
            flight={flight}
            lane={(i * 5) % SHOWN}
            part={(clock / TRIP_S + i / SHOWN + 0.05) % 1}
            colour={hue(ELECTRON_HUE)}
          />
        ))}
      <Electrodes tube={tube} colour={hue(LIGHT_HUE)} />
      <EnergyLine tube={tube} flight={drawn[0]} colour={hue(LIGHT_HUE)} />
      <g fontSize={14} className="fill-current">
        <text x={SCENE.wire} y={296}>
          {t("experiments.franckhertz.scene.way")}
        </text>
        <text x={548} y={296} textAnchor="end">
          {t("experiments.franckhertz.scene.counted", { n: formatNumber(shown.arrived, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 212, left: 34, right: 348, top: 40, base: 172 } as const;
/** The voltages counted at, one every fifth of a volt, and those the line is worked out at, one every tenth. */
const COUNTS = Array.from({ length: MOST_V * 5 + 1 }, (_, i) => i / 5);
const LINE = Array.from({ length: MOST_V * 10 + 1 }, (_, i) => i / 10);
const chartX = (volts: number) => CHART.left + (volts / MOST_V) * (CHART.right - CHART.left);
const chartY = (part: number) => CHART.base - part * (CHART.base - CHART.top);

/**
 * The share of the electrons that reach the plate against the voltage, as far as it has been turned up (`reached`): a dot
 * for every 200 counted, the line worked out, dashed the voltages from which the share drops, and where the voltage is.
 */
export function ShareChart({
  tube,
  seed,
  reached,
  drops,
}: {
  tube: Tube;
  seed: number;
  reached: number;
  drops: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { gas, hold_v, way_mm } = tube;
  // Two hundred electrons at two hundred voltages: not again at every frame.
  const { dots, line } = useMemo(() => {
    const at = (volts: number): Tube => ({ gas, hold_v, way_mm, volts });
    return {
      dots: COUNTS.map((volts) => ({ volts, part: arrivedOf(at(volts), seed) / COUNTED })),
      line: LINE.map((volts) => ({
        volts,
        point: `${chartX(volts).toFixed(1)},${chartY(share(at(volts))).toFixed(1)}`,
      })),
    };
  }, [gas, hold_v, way_mm, seed]);
  const c = (key: string) => t(`experiments.franckhertz.chart.${key}`);
  const seen = reached + 1e-9;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.franckhertz.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top - 4} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {drops
        .filter((volts) => volts <= seen)
        .map((volts) => (
          <g key={volts}>
            <line
              x1={chartX(volts)}
              y1={CHART.top - 6}
              x2={chartX(volts)}
              y2={CHART.base}
              stroke={hue(LIGHT_HUE)}
              strokeDasharray="3 3"
            />
            <text x={chartX(volts)} y={CHART.top - 9} fontSize={9.5} textAnchor="middle" className="fill-current">
              {formatNumber(volts, 1, locale)}
            </text>
          </g>
        ))}
      <polyline
        points={line
          .filter(({ volts }) => volts <= seen)
          .map(({ point }) => point)
          .join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {dots
        .filter(({ volts }) => volts <= seen)
        .map(({ volts, part }) => (
          <circle key={volts} cx={chartX(volts)} cy={chartY(part)} r={1.7} fill={hue(ELECTRON_HUE)} />
        ))}
      <path d={`M${chartX(tube.volts)},${CHART.base} l-4,7 h8 Z`} className="fill-current" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("axis_share")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CHART.left - 5} y={chartY(part) + 3} textAnchor="end">
            {formatNumber(100 * part, 0, locale)}
          </text>
        ))}
        {[0, 10, 20, 30, 40].map((volts) => (
          <text key={volts} x={chartX(volts)} y={CHART.base + 19} textAnchor="middle">
            {formatNumber(volts, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 34} textAnchor="end">
          {c("axis_volts")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units, for mercury up to 20 V, as the page starts. */
const LEFT = {
  width: 360,
  height: 196,
  left: 30,
  right: 344,
  top: 44,
  base: 160,
  volts: 20,
  energy: 5,
  hold: 1.5,
} as const;

/** What an electron has left at the mesh once every portion due is paid, against the voltage: up with it, and down by a
 *  whole portion again and again; shaded, what does not take it to the plate. */
export function LeftView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.franckhertz.trick.${key}`);
  const x = (volts: number) => LEFT.left + (volts / LEFT.volts) * (LEFT.right - LEFT.left);
  const y = (ev: number) => LEFT.base - (ev / LEFT.energy) * (LEFT.base - LEFT.top);
  const step = STEPS_EV.mercury;
  const corners = [
    `${x(0)},${y(0)}`,
    ...[1, 2, 3, 4].map((k) => `${x(k * step)},${y(step)} ${x(k * step)},${y(0)}`),
    `${x(LEFT.volts)},${y(leftEv({ gas: "mercury", volts: LEFT.volts, hold_v: LEFT.hold, way_mm: 1 }))}`,
  ];
  return (
    <svg
      viewBox={`0 0 ${LEFT.width} ${LEFT.height}`}
      role="img"
      aria-label={t("experiments.franckhertz.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={LEFT.left}
        y={y(LEFT.hold)}
        width={LEFT.right - LEFT.left}
        height={LEFT.base - y(LEFT.hold)}
        fill={hue(LIGHT_HUE)}
        fillOpacity={0.3}
      />
      <polyline points={corners.join(" ")} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${LEFT.left},${LEFT.top - 6} V${LEFT.base} H${LEFT.right}`} fill="none" stroke="currentColor" />
      <rect x={LEFT.left} y={21} width={14} height={9} fill={hue(LIGHT_HUE)} fillOpacity={0.3} />
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("axis_left")}
        </text>
        <text x={LEFT.left + 19} y={29}>
          {c("too_little")}
        </text>
        {[0, step].map((ev) => (
          <text key={ev} x={LEFT.left - 4} y={y(ev) + 3} textAnchor="end">
            {formatNumber(ev, ev ? 1 : 0, locale)}
          </text>
        ))}
        {[1, 2, 3, 4].map((k) => (
          <text key={k} x={x(k * step)} y={LEFT.base + 14} textAnchor="middle">
            {formatNumber(k * step, 1, locale)}
          </text>
        ))}
        <text x={LEFT.right} y={LEFT.base + 30} textAnchor="end">
          {t("experiments.franckhertz.chart.axis_volts")}
        </text>
      </g>
    </svg>
  );
}
