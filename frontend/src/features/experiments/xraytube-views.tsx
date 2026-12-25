/**
 * The drawings of the X-ray tube's page: `TubeView` (the tube, the filter, the limb and the picture under it),
 * `SpectrumChart` (which energies leave the anode and which are left behind the filter) and `VoltagesChart`, the trick's.
 *
 * Apart from `xraytube-page.tsx` from the first line (the size limits). Every number drawn is the port's
 * (`simulate/xraytube.ts`); how many electrons and rays are drawn is the picture's own.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { channels, figures, LEAST_KEV, type Channel, type Setup, type XraytubeFigures } from "./simulate/xraytube";
import { STAGE, VIEW_FRAME } from "./stage";

const RAY_HUE = 0;
const HEAT_HUE = 1;
const ELECTRON_HUE = 2;
const HUES = [2, 4, 0] as const;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, o?: Record<string, string>) => t(`experiments.xraytube.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The scene in its own units: the electrons' way, the spot they hit, the tube's wall, the
 *  filter's top, the limb's foot and the film. */
const SCENE = { width: 430, height: 276, wire: 52, spot: 184, beam: 62, wall: 98, plate: 124, foot: 236, film: 244 };
/** The limb's cross-section: its middle, half its width and the bone's radius. */
const LIMB = { x: 184, half: 52, bone: 12 };
/** The picture under the limb, seen from above. */
const PICTURE = { x: 292, y: 104, width: 118, height: 132 };
const ELECTRONS = 9;
const ELECTRON_S = 1.1;
const RAYS = 16;
const RAY_S = 1.9;
/** How bright the flesh stands in the picture: the exposure is set so that it is always the same. */
const FLESH_LIGHT = 0.28;

const frac = (v: number) => v - Math.floor(v);
const limbHeight = (cm: number) => 26 + 2 * cm;

/** A ray's way at one moment: where it is, and where it ends (in the filter, in the limb or on the film). */
interface Ray {
  x: number;
  y: number;
  /** How far it has come between the spot and the film, 0 to 1. */
  at: number;
  /** How far it gets at most. */
  end: number;
}

/** The rays under way after `seconds`: each in turn takes its own direction, and as many are stopped by the filter and
 *  by the limb as the port's shares of the energy say. */
function raysAt(setup: Setup, shown: XraytubeFigures, seconds: number): Ray[] {
  const { spot, beam, plate, foot, film } = SCENE;
  const way = film - beam;
  // Without a filter what is missing are the softest rays, which stay in the tube's own wall.
  const stopped = setup.filter_mm > 0 ? plate + 0.6 * setup.filter_mm : SCENE.wall;
  return Array.from({ length: RAYS }, (_, k) => {
    const turn = seconds / RAY_S + k / RAYS;
    const number = Math.floor(turn) * RAYS + k;
    const aside = (2 * frac(number * 0.7548776662) - 1) * 62;
    const luck = frac(number * 0.6180339887);
    const depth = frac(number * 0.5698402909);
    const behindBone = Math.abs(aside) < LIMB.bone;
    const share = shown.filter_share * (behindBone ? shown.bone_share : shown.flesh_share);
    const height = limbHeight(setup.limb_cm);
    const end =
      luck < share
        ? 1
        : luck < shown.filter_share
          ? (foot - height * (0.9 - 0.8 * depth) - beam) / way
          : (stopped - beam) / way;
    const at = frac(turn);
    return { x: spot + aside * at, y: beam + way * at, at, end };
  });
}

/** One ray as a short wave along its way. */
function Wavelet({ ray, colour }: { ray: Ray; colour: string }) {
  const { spot, beam } = SCENE;
  const length = Math.hypot(ray.x - spot, ray.y - beam) || 1;
  const [ux, uy] = [(ray.x - spot) / length, (ray.y - beam) / length];
  const points = Array.from({ length: 13 }, (_, i) => {
    const back = i * 1.2;
    const side = 2.2 * Math.sin((i * Math.PI) / 3);
    return `${(ray.x - ux * back - uy * side).toFixed(1)},${(ray.y - uy * back + ux * side).toFixed(1)}`;
  }).join(" ");
  return <polyline points={points} fill="none" stroke={colour} strokeWidth={1.5} />;
}

/** The tube: the glowing wire, the electrons on their way, faster and faster, the slanted anode and its hot spot. */
function Tube({ metal, seconds }: { metal: string; seconds: number }) {
  const { w } = useWords();
  const hue = useChartHue();
  const { wire, spot, beam } = SCENE;
  return (
    <g>
      <rect x={20} y={26} width={222} height={74} rx={20} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M${wire - 6},${beam - 14} l6,4 l-6,4 l6,4 l-6,4 l6,4 l-6,4 l6,4`}
        fill="none"
        stroke={hue(HEAT_HUE)}
        strokeWidth={2.4}
      />
      <path
        d={`M${spot - 13},${beam - 24} L242,${beam - 24} L242,${beam + 22} L${spot + 10},${beam + 22} Z`}
        fill="currentColor"
      />
      <circle cx={spot} cy={beam} r={6.5} fill={hue(HEAT_HUE)} />
      {Array.from({ length: ELECTRONS }, (_, k) => {
        const p = frac(seconds / ELECTRON_S + k / ELECTRONS);
        const y = beam + ((k % 3) - 1) * 3.4 * (1 - p);
        return <circle key={k} cx={wire + 8 + (spot - wire - 14) * p * p} cy={y} r={2.3} fill={hue(ELECTRON_HUE)} />;
      })}
      <text x={20} y={17} fontSize={11} className="fill-current">
        {w("view.wire")}
      </text>
      <text x={242} y={17} fontSize={11} textAnchor="end" className="fill-current">
        {w("view.anode", { metal: w(`play.metals.${metal}`) })}
      </text>
    </g>
  );
}

/** What the film shows, seen from above: the flesh dark, the bone lighter by as much as the port's contrast says. */
function Picture({ contrast }: { contrast: number }) {
  const { w, n } = useWords();
  const { x, y, width, height } = PICTURE;
  const grey = (light: number) => {
    const level = Math.round(255 * light);
    return `rgb(${level},${level},${level})`;
  };
  const middle = x + width / 2;
  const bone = 13;
  const knob = 8;
  return (
    <g>
      <text x={x} y={y - 8} fontSize={11} fontWeight={600} className="fill-current">
        {w("view.picture")}
      </text>
      <rect x={x} y={y} width={width} height={height} fill="#000000" />
      <rect x={x + 18} y={y} width={width - 36} height={height} fill={grey(FLESH_LIGHT)} />
      <g fill={grey(1 - (1 - FLESH_LIGHT) * (1 - contrast))}>
        <rect x={middle - bone} y={y} width={2 * bone} height={52} />
        <circle cx={middle - 7} cy={y + 52} r={knob} />
        <circle cx={middle + 7} cy={y + 52} r={knob} />
        <rect x={middle - 15} y={y + 66} width={30} height={7} rx={3.5} />
        <rect x={middle - bone} y={y + 70} width={2 * bone} height={height - 70} />
      </g>
      <text x={x + width + 6} y={y + height + 16} fontSize={11} textAnchor="end" className="fill-current">
        {w("view.contrast", { share: n(100 * contrast, 0) })}
      </text>
    </g>
  );
}

/**
 * The tube at work: electrons run from the wire to the anode, whose spot glows; rays go down through the aluminium and
 * the limb on to the film; beside it the energy's fate and the picture seen from above.
 */
export function TubeView({ setup, shown, seconds }: { setup: Setup; shown: XraytubeFigures; seconds: number }) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const { plate, foot, film } = SCENE;
  const height = limbHeight(setup.limb_cm);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={w("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Tube metal={setup.metal} seconds={seconds} />
      <text x={256} y={44} fontSize={11} className="fill-current">
        {w("view.heat", { heat: n(shown.heat_j, 1) })}
      </text>
      <text x={256} y={60} fontSize={11} className="fill-current">
        {w("view.rays", { rays: n(shown.brake_j + shown.line_j, 1) })}
      </text>
      {setup.filter_mm > 0 && (
        <rect x={132} y={plate} width={104} height={1.2 * setup.filter_mm} fill="currentColor" fillOpacity={0.65} />
      )}
      <ellipse
        cx={LIMB.x}
        cy={foot - height / 2}
        rx={LIMB.half}
        ry={height / 2}
        fill={hue(HEAT_HUE)}
        fillOpacity={0.22}
        stroke="currentColor"
      />
      <circle
        cx={LIMB.x}
        cy={foot - height / 2}
        r={LIMB.bone}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line x1={112} y1={film} x2={256} y2={film} stroke="currentColor" strokeWidth={4} />
      {raysAt(setup, shown, seconds)
        .filter((ray) => ray.at < ray.end && ray.at > 0.08)
        .map((ray) => (
          <Wavelet key={`${ray.x.toFixed(2)} ${ray.y.toFixed(2)}`} ray={ray} colour={hue(RAY_HUE)} />
        ))}
      <text x={8} y={plate + 9} fontSize={11} className="fill-current">
        {w("view.filter", { mm: n(setup.filter_mm, 1) })}
      </text>
      <text x={8} y={foot - 14} fontSize={11} className="fill-current">
        {w("view.limb", { cm: n(setup.limb_cm, 0) })}
      </text>
      <text x={8} y={film + 16} fontSize={11} className="fill-current">
        {w("view.film")}
      </text>
      <Picture contrast={shown.contrast} />
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 340, height: 184, left: 14, right: 328, base: 156, top: 38 };

/** The channels as a flight of steps from their first keV on, `top` the height of the frame. */
function steps(values: readonly number[], x: (kev: number) => number, top: number): string {
  const y = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  const flight = values.map((v, k) => `V${y(v).toFixed(1)} H${x(LEAST_KEV + k + 1).toFixed(1)}`).join(" ");
  return `M${x(LEAST_KEV).toFixed(1)},${CHART.base} ${flight} V${CHART.base}`;
}

/** The chart's axis from naught to `most` keV, its ticks and its name, and what stands in it. */
function Axis({ most, label, children }: { most: number; label: string; children: ReactNode }) {
  const { w, n } = useWords();
  const step = most / 5;
  const x = (kev: number) => CHART.left + (kev / most) * (CHART.right - CHART.left);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {children}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <g key={k}>
          <line x1={x(k * step)} y1={CHART.base} x2={x(k * step)} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x(k * step)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {n(k * step, 0)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {w("chart.axis")}
      </text>
    </svg>
  );
}

/** An upright dashed line at the end of a spectrum, its words above the frame, inside the drawing at either edge. */
function EndMark({ x, row, colour, words }: { x: number; row: number; colour: string; words: string }) {
  return (
    <g>
      <line x1={x} y1={CHART.top - 6} x2={x} y2={CHART.base} stroke={colour} strokeWidth={1.3} strokeDasharray="4 3" />
      <text
        x={x + 3}
        y={row}
        fontSize={9.5}
        textAnchor={x > CHART.width / 2 ? "end" : "start"}
        className="fill-current"
      >
        {words}
      </text>
    </g>
  );
}

/** The spectrum: each channel's energy as made in the anode (line) and as left behind the filter (filled), the end the
 *  voltage sets, and the anode's strongest line where there is one. A line taller than the frame is cut off. */
export function SpectrumChart({
  setup,
  shown,
  seen,
}: {
  setup: Setup;
  shown: XraytubeFigures;
  seen: readonly Channel[];
}) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const most = [50, 100, 150].find((end) => setup.voltage_kv <= end) ?? 150;
  const x = (kev: number) => CHART.left + (kev / most) * (CHART.right - CHART.left);
  // The braking rays' first and tallest channel, without a line in it, and half as much again.
  const top = 1.5 * seen[0].made;
  const end = x(setup.voltage_kv);
  return (
    <Axis most={most} label={w("view_chart")}>
      <path
        d={steps(
          seen.map((c) => c.filtered),
          x,
          top,
        )}
        fill={hue(RAY_HUE)}
        fillOpacity={0.45}
      />
      <path
        d={steps(
          seen.map((c) => c.made),
          x,
          top,
        )}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.3}
      />
      <EndMark x={end} row={12} colour={hue(HEAT_HUE)} words={w("chart.end", { kev: n(setup.voltage_kv, 0) })} />
      {shown.line_rays >= 1 && (
        <text x={x(shown.line_kev)} y={CHART.top - 9} fontSize={9.5} textAnchor="middle" className="fill-current">
          {w("chart.line", { kev: n(shown.line_kev, 1) })}
        </text>
      )}
    </Axis>
  );
}

/** The trick's three voltages, kV. */
const VOLTAGES = [60, 100, 140] as const;

/** Tungsten at three voltages, as made: the end moves with the voltage, the lines stand where they are, and are missing
 *  at 60 kV although some braking rays there have as much energy. */
export function VoltagesChart() {
  const { w, n } = useWords();
  const hue = useChartHue();
  const x = (kev: number) => CHART.left + (kev / 150) * (CHART.right - CHART.left);
  const runs = useMemo(
    () =>
      VOLTAGES.map((voltage_kv) => {
        const setup: Setup = { metal: "tungsten", voltage_kv, filter_mm: 0, limb_cm: 5 };
        const seen = channels(setup);
        return { voltage_kv, seen, line: figures(setup, seen).line_kev };
      }),
    [],
  );
  const top = Math.max(...runs.flatMap(({ seen }) => seen.map((c) => c.made)));
  return (
    <Axis most={150} label={w("view_trick")}>
      {runs.map(({ voltage_kv, seen }, k) => (
        <g key={voltage_kv}>
          <path
            d={steps(
              seen.map((c) => c.made),
              x,
              top,
            )}
            fill="none"
            stroke={hue(HUES[k])}
            strokeWidth={1.7}
          />
          <EndMark x={x(voltage_kv)} row={26} colour={hue(HUES[k])} words={`${n(voltage_kv, 0)} kV`} />
        </g>
      ))}
      <text x={x(runs[0].line)} y={12} fontSize={9.5} textAnchor="middle" className="fill-current">
        {w("chart.line", { kev: n(runs[0].line, 1) })}
      </text>
    </Axis>
  );
}
