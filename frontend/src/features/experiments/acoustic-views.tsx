/**
 * The drawings of floating in sound: `SceneView` (the column between the two
 * arrays beside the bead's energy at the same heights) and `TrickView` (the
 * sound's push round one node against the bead's weight).
 *
 * Apart from `acoustic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `acoustic-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/acoustic.ts`); the
 * wave's swing is the engine's `p₀·cos(kz)` drawn at a slowed-down moment.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GAP_M,
  nodesM,
  potentialJ,
  pressurePa,
  pushN,
  wavelengthM,
  weightN,
  type AcousticFigures,
  type Levitator,
} from "./simulate/acoustic";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the column between the arrays, its middle, the energy's panel. */
const SCENE = { width: 560, height: 324, left: 44, right: 256, top: 46, foot: 294, potLeft: 300, potRight: 540 };
const CX = (SCENE.left + SCENE.right) / 2;
/** Half the widest the wave's band is drawn, in the scene's units. */
const BAND = 78;
/** The transducers drawn in each array. */
const TRANSDUCERS = 9;
/** The heights the wave and the energy are drawn at. */
const SAMPLES = 160;
const WAVE_HUE = 2;
const BEAD_HUE = 4;
const ENERGY_HUE = 1;
/** The smallest radius a bead is drawn with, so a fifth of a millimetre still shows. */
const LEAST_R = 2.2;

/** The scene's units for a metre of the column's height. */
const PER_M = (SCENE.foot - SCENE.top) / GAP_M;
/** The scene's y for a height above the column's middle. */
const yOf = (zM: number) => (SCENE.top + SCENE.foot) / 2 - zM * PER_M;
/** The heights from the bottom array to the top one. */
const HEIGHTS = Array.from({ length: SAMPLES + 1 }, (_, i) => -GAP_M / 2 + (i * GAP_M) / SAMPLES);
/** A bead's drawn radius: its own, at the column's scale. */
const drawnR = (dM: number) => Math.max(LEAST_R, (dM / 2) * PER_M);

/** One array of small loudspeakers: a bar and its transducers' faces, turned
 *  towards the gap whose edge is at `edge` (above it for the top array). */
function ArrayBar({ edge, top }: { edge: number; top: boolean }) {
  const step = (SCENE.right - SCENE.left) / TRANSDUCERS;
  const [faces, bar] = top ? [edge - 5, edge - 19] : [edge, edge + 5];
  return (
    <g aria-hidden>
      <rect
        x={SCENE.left}
        y={bar}
        width={SCENE.right - SCENE.left}
        height={14}
        rx={3}
        className="fill-current"
        fillOpacity={0.35}
      />
      {Array.from({ length: TRANSDUCERS }, (_, i) => (
        <rect
          key={i}
          x={SCENE.left + i * step + 3}
          y={faces}
          width={step - 6}
          height={5}
          rx={1.5}
          className="fill-current"
          fillOpacity={0.6}
        />
      ))}
    </g>
  );
}

/** The standing wave: how far the pressure swings at each height (the band) and
 *  its swing at this moment (the line), the nodes dashed. */
function Wave({ lev, phase }: { lev: Levitator; phase: number }) {
  const hue = useChartHue();
  const p0 = Math.abs(pressurePa(lev, 0));
  const share = HEIGHTS.map((z) => pressurePa(lev, z) / p0);
  const band = [
    ...HEIGHTS.map((z, i) => `${(CX + BAND * Math.abs(share[i])).toFixed(1)},${yOf(z).toFixed(1)}`),
    ...HEIGHTS.map((z, i) => `${(CX - BAND * Math.abs(share[i])).toFixed(1)},${yOf(z).toFixed(1)}`).reverse(),
  ].join(" ");
  const line = HEIGHTS.map((z, i) => `${(CX + BAND * share[i] * Math.cos(phase)).toFixed(1)},${yOf(z).toFixed(1)}`);
  return (
    <g>
      <polygon points={band} fill={hue(WAVE_HUE)} fillOpacity={0.14} />
      <polyline points={line.join(" ")} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={1.6} />
      {nodesM(lev).map((z) => (
        <line
          key={z}
          x1={SCENE.left}
          y1={yOf(z)}
          x2={SCENE.right}
          y2={yOf(z)}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="3 3"
        />
      ))}
    </g>
  );
}

/** Where each bead is drawn: under its node while it floats, lying side by side on the bottom array once it falls. */
function placesOf(lev: Levitator, shown: AcousticFigures): Array<[number, number]> {
  const r = drawnR(lev.diameter_m);
  if (shown.floats) return shown.beads_m.map((z) => [CX, yOf(z)]);
  const room = Math.floor((SCENE.right - SCENE.left - 8) / (2 * r + 1));
  const count = Math.max(1, Math.min(nodesM(lev).length, room));
  return Array.from({ length: count }, (_, i) => [CX + (i - (count - 1) / 2) * (2 * r + 1), SCENE.foot - r]);
}

/** The beads; a bead that falls slides to its place on the bottom array, except
 *  for a reader who asked for reduced motion. */
function Beads({ lev, shown }: { lev: Levitator; shown: AcousticFigures }) {
  const hue = useChartHue();
  const r = drawnR(lev.diameter_m);
  return (
    <g>
      {placesOf(lev, shown).map(([x, y], i) => (
        <g
          key={i}
          className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-in"
          style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }}
        >
          <circle r={r} fill={hue(BEAD_HUE)} fillOpacity={0.85} stroke="currentColor" strokeWidth={0.8} />
        </g>
      ))}
    </g>
  );
}

/** The spacing of two neighbouring nodes, marked left of the column. */
function Spacing({ lev }: { lev: Levitator }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const half = wavelengthM(lev) / 2;
  const [y1, y2] = [yOf(half / 2), yOf(-half / 2)];
  const x = SCENE.left - 12;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke="currentColor" strokeWidth={1.2} />
      <line x1={x - 4} y1={y1} x2={x + 4} y2={y1} stroke="currentColor" strokeWidth={1.2} />
      <line x1={x - 4} y1={y2} x2={x + 4} y2={y2} stroke="currentColor" strokeWidth={1.2} />
      <text
        x={x - 6}
        y={(y1 + y2) / 2}
        fontSize={10}
        textAnchor="middle"
        transform={`rotate(-90 ${x - 6} ${(y1 + y2) / 2})`}
        className="fill-current"
      >
        {`${t("experiments.acoustic.play.spacing_short")} ${formatNumber(1000 * half, 2, locale)} mm`}
      </text>
    </g>
  );
}

/** The bead's energy at every height between the arrays, Gor'kov's and its
 *  weight's, the lowest at the left: the beads sit in its hollows. */
function Energy({ lev, shown }: { lev: Levitator; shown: AcousticFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const energy = HEIGHTS.map((z) => potentialJ(lev, z));
  const low = Math.min(...energy);
  const span = Math.max(Math.max(...energy) - low, 1e-30);
  const xOf = (u: number) => SCENE.potLeft + ((u - low) / span) * (SCENE.potRight - SCENE.potLeft);
  const line = HEIGHTS.map((z, i) => `${xOf(energy[i]).toFixed(1)},${yOf(z).toFixed(1)}`).join(" ");
  return (
    <g>
      <line x1={SCENE.potLeft} y1={SCENE.top} x2={SCENE.potLeft} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.potLeft} y1={SCENE.foot} x2={SCENE.potRight} y2={SCENE.foot} stroke="currentColor" />
      <polyline points={line} fill="none" stroke={hue(ENERGY_HUE)} strokeWidth={1.8} />
      {shown.beads_m.map((z) => (
        <circle key={z} cx={xOf(potentialJ(lev, z))} cy={yOf(z)} r={3.5} fill={hue(BEAD_HUE)} />
      ))}
      <text x={SCENE.potLeft} y={SCENE.top - 10} fontSize={11} className="fill-current">
        {t("experiments.acoustic.play.energy")}
      </text>
      <text x={SCENE.potRight} y={SCENE.foot + 16} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.acoustic.play.energy_axis")}
      </text>
    </g>
  );
}

/**
 * The levitator from the side, to scale: the two arrays 40 mm apart, the
 * standing wave between them as the band of how far the pressure swings and
 * its swing now, the nodes dashed, half a wavelength marked, and the beads
 * under their nodes or fallen onto the bottom array; beside it, on the same
 * heights, the bead's energy, whose hollows hold the beads.
 */
export function SceneView({ lev, shown, phase }: { lev: Levitator; shown: AcousticFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.acoustic.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ArrayBar edge={SCENE.top - 1} top />
      <ArrayBar edge={SCENE.foot + 1} top={false} />
      <Wave lev={lev} phase={phase} />
      <Spacing lev={lev} />
      <Beads lev={lev} shown={shown} />
      <Energy lev={lev} shown={shown} />
      <text x={SCENE.left} y={14} fontSize={11} className="fill-current">
        {`${formatNumber(lev.frequency_hz / 1000, 1, locale)} kHz · ${formatNumber(lev.level_db, 1, locale)} dB`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 196, left: 40, right: 306, top: 22, base: 164 };
const WATER_HUE = 3;

/**
 * Why the beads hang where they hang: the sound's push on the page's foam bead
 * round one node, from a quarter wavelength under it to a quarter above (up
 * below the node, down above it, strongest an eighth of a wavelength away), and
 * the weights of the foam bead and of a water drop as large: the foam bead
 * hangs where the push meets its weight, the water drop's weight is above any
 * push. The numbers are the port's for the page's start.
 */
export function TrickView({ lev, shown }: { lev: Levitator; shown: AcousticFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const quarter = wavelengthM(lev) / 4;
  const node = quarter;
  const water = weightN({ ...lev, material: "water" });
  const most = shown.most_push_n;
  const topN = Math.max(most, water) * 1.12;
  const bottomN = -most * 1.12;
  const x = (dz: number) => CHART.left + ((dz + quarter) / (2 * quarter)) * (CHART.right - CHART.left);
  const y = (f: number) => CHART.top + ((topN - f) / (topN - bottomN)) * (CHART.base - CHART.top);
  const points = Array.from({ length: 121 }, (_, i) => -quarter + (i * 2 * quarter) / 120)
    .map((dz) => `${x(dz).toFixed(1)},${y(pushN(lev, node + dz)).toFixed(1)}`)
    .join(" ");
  const un = (f: number) => formatNumber(1e6 * f, 2, locale);
  const sag = shown.sag_m ?? 0;
  const label = (key: string, f: number) => `${t(`experiments.acoustic.trick.${key}`)} ${un(f)} µN`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.acoustic.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <line x1={x(0)} y1={CHART.top} x2={x(0)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <line x1={x(-quarter / 2)} y1={y(0) - 3} x2={x(-quarter / 2)} y2={y(0) + 3} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2} />
      <line
        x1={CHART.left}
        y1={y(shown.weight_n)}
        x2={CHART.right}
        y2={y(shown.weight_n)}
        stroke={hue(BEAD_HUE)}
        strokeWidth={1.6}
      />
      <line
        x1={CHART.left}
        y1={y(water)}
        x2={CHART.right}
        y2={y(water)}
        stroke={hue(WATER_HUE)}
        strokeWidth={1.6}
        strokeDasharray="5 3"
      />
      {shown.floats && <circle cx={x(-sag)} cy={y(shown.weight_n)} r={4.5} fill={hue(BEAD_HUE)} />}
      <text x={CHART.right} y={y(water) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {label("water_line", water)}
      </text>
      <text x={CHART.right} y={y(shown.weight_n) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {label("foam_line", shown.weight_n)}
      </text>
      <text x={x(-quarter / 2)} y={y(0) + 13} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.acoustic.trick.eighth")}
      </text>
      <text x={x(0) + 3} y={CHART.base - 3} fontSize={9} className="fill-current">
        {t("experiments.acoustic.trick.node")}
      </text>
      <text x={CHART.left} y={CHART.height - 6} fontSize={9} className="fill-current">
        {t("experiments.acoustic.trick.below")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.acoustic.trick.above")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.acoustic.trick.axis_push")}
      </text>
    </svg>
  );
}
