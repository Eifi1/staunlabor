/**
 * The drawings of the noise wall's page: `WaveView`, `BandChart`, `DetourChart`, and how a length is written
 * (`lengthText`).
 *
 * Apart from `noisewall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `noisewall-sections.tsx` the text below it, and this file the drawings. Every way and
 * every decibel drawn is the port's (`simulate/noisewall.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BANDS_HZ,
  LIGHT_M,
  MOST_DB,
  SOUND_M_S,
  SOURCE_M,
  lossDb,
  waysM,
  type NoisewallFigures,
  type Setup,
} from "./simulate/noisewall";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 0;
const WAY_HUE = 1;

/** A length in the unit that suits it: centimetres under a metre. */
export function lengthText(metres: number, locale: string): string {
  if (metres >= 1) return `${formatNumber(metres, 2, locale)} m`;
  return `${formatNumber(100 * metres, metres < 0.1 ? 1 : 0, locale)} cm`;
}

/** The scene: 14 units a metre both ways, the wall's foot, and how far the waves are drawn, m. */
const SCENE = { width: 588, height: 234, unit: 14, wall: 210, ground: 206, far: 46 } as const;
/** The least room between two crests drawn, m; shorter waves have only every second, fourth … crest drawn. */
const LEAST_GAP_M = 1.3;
/** Into how many fans the shadow is cut, each as faint as its middle. */
const FANS = 6;
const CREST = 0.8;

const sx = (metres: number) => SCENE.wall + metres * SCENE.unit;
const sy = (metres: number) => SCENE.ground - metres * SCENE.unit;

/** Every how many crests one is drawn for a tone. */
export function crestStep(hz: number): number {
  let step = 1;
  while ((step * SOUND_M_S) / hz < LEAST_GAP_M) step *= 2;
  return step;
}

interface Arc {
  key: string;
  d: string;
  opacity: number;
}

/** The crests behind the wall: arcs round its edge from the shadow's border downwards, fainter the deeper. */
function shadowArcs(setup: Setup, hz: number, radii: readonly number[]): Arc[] {
  const wave = SOUND_M_S / hz;
  const border = Math.atan2(setup.wall_m - SOURCE_M, setup.road_m);
  const fan = (border + Math.PI / 2) / FANS;
  const at = (r: number, angle: number) => [r * Math.cos(angle), setup.wall_m + r * Math.sin(angle)] as const;
  return radii.flatMap((r) =>
    Array.from({ length: FANS }, (_, k): Arc => {
      const [behind, up] = at(r, border - (k + 0.5) * fan);
      const [over, straight] = waysM({ ...setup, behind_m: behind, ear_m: up });
      const [x1, y1] = at(r, border - k * fan);
      const [x2, y2] = at(r, border - (k + 1) * fan);
      const radius = (r * SCENE.unit).toFixed(1);
      return {
        key: `${r.toFixed(3)} ${k}`,
        d: `M${sx(x1).toFixed(1)},${sy(y1).toFixed(1)} A${radius},${radius} 0 0 1 ${sx(x2).toFixed(1)},${sy(y2).toFixed(1)}`,
        opacity: CREST * 10 ** (-lossDb(over - straight, wave) / 20),
      };
    }),
  );
}

/** The tone's crests: circles round the road where the way is free, arcs round the edge where it is not. */
function Waves({ setup, hz, phase }: { setup: Setup; hz: number; phase: number }) {
  const id = useId();
  const hue = useChartHue();
  const gap = (crestStep(hz) * SOUND_M_S) / hz;
  const ways = Array.from({ length: Math.ceil(SCENE.far / gap) }, (_, n) => (n + phase) * gap).filter((w) => w > 0);
  const toEdge = Math.hypot(setup.road_m, setup.wall_m - SOURCE_M);
  const edgeY = sy(setup.wall_m);
  const borderY = edgeY - ((SCENE.width - SCENE.wall) * (setup.wall_m - SOURCE_M)) / setup.road_m;
  const lit = `0,-2000 0,${SCENE.ground} ${SCENE.wall},${SCENE.ground} ${SCENE.wall},${edgeY} ${SCENE.width},${borderY} ${SCENE.width},-2000`;
  return (
    <g fill="none" stroke={hue(WAVE_HUE)} strokeWidth={1.8} data-testid="waves">
      <clipPath id={`${id}-lit`}>
        <polygon points={lit} />
      </clipPath>
      <clipPath id={`${id}-air`}>
        <rect x={0} y={0} width={SCENE.width} height={SCENE.ground} />
      </clipPath>
      <g clipPath={`url(#${id}-lit)`} strokeOpacity={CREST}>
        {ways.map((way) => (
          <circle key={way.toFixed(3)} cx={sx(-setup.road_m)} cy={sy(SOURCE_M)} r={way * SCENE.unit} />
        ))}
      </g>
      <g clipPath={`url(#${id}-air)`}>
        {shadowArcs(
          setup,
          hz,
          ways.map((way) => way - toEdge).filter((r) => r > 0),
        ).map(({ key, d, opacity }) => (
          <path key={key} d={d} strokeOpacity={opacity} />
        ))}
      </g>
    </g>
  );
}

/** The lorry or the car from behind, over the point the noise comes from. */
function VehicleDrawn({ setup }: { setup: Setup }) {
  const x = sx(-setup.road_m);
  const [wide, high] = setup.vehicle === "lorry" ? [27, 50] : [24, 18];
  return (
    <g stroke="currentColor" strokeWidth={1.4} fill="var(--bg-surface-2)">
      <rect x={x - wide / 2} y={SCENE.ground - 5 - high} width={wide} height={high} rx={3} fillOpacity={0.85} />
      <rect x={x - wide / 2 + 2} y={SCENE.ground - 8} width={6} height={8} fill="currentColor" />
      <rect x={x + wide / 2 - 8} y={SCENE.ground - 8} width={6} height={8} fill="currentColor" />
    </g>
  );
}

/** Up to this height the ear is a standing person's, over it one at a house's window, m. */
const STANDING_M = 2;

/** The ear and who it belongs to. */
function Listener({ setup }: { setup: Setup }) {
  const x = sx(setup.behind_m);
  const y = sy(setup.ear_m);
  const wide = Math.min(56, SCENE.width - x - 7);
  return (
    <g stroke="currentColor" strokeWidth={1.4} fill="var(--bg-surface-2)">
      {setup.ear_m <= STANDING_M ? (
        <line x1={x} y1={y} x2={x} y2={SCENE.ground} strokeWidth={4} strokeLinecap="round" />
      ) : (
        <>
          <rect x={x + 6} y={y - 16} width={wide} height={SCENE.ground - y + 16} />
          <rect x={x + 6} y={y - 7} width={5} height={14} fill="currentColor" />
        </>
      )}
      <circle cx={x} cy={y} r={5} />
    </g>
  );
}

/** Road, wall and ear from the side: a tone's crests, the way over the edge and the straight one. */
export function WaveView({ setup, hz, phase }: { setup: Setup; hz: number; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [road, ear] = [sx(-setup.road_m), sx(setup.behind_m)];
  const labels = [
    { x: (road + SCENE.wall) / 2, text: `${formatNumber(setup.road_m, 1, locale)} m` },
    { x: (SCENE.wall + ear) / 2, text: `${formatNumber(setup.behind_m, 1, locale)} m` },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.noisewall.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Waves setup={setup} hz={hz} phase={phase} />
      <line x1={0} y1={SCENE.ground} x2={SCENE.width} y2={SCENE.ground} stroke="currentColor" strokeWidth={1.5} />
      <VehicleDrawn setup={setup} />
      <Listener setup={setup} />
      <rect
        x={SCENE.wall - 3}
        y={sy(setup.wall_m)}
        width={6}
        height={setup.wall_m * SCENE.unit}
        className="fill-current"
      />
      <line
        x1={road}
        y1={sy(SOURCE_M)}
        x2={ear}
        y2={sy(setup.ear_m)}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <polyline
        points={`${road},${sy(SOURCE_M)} ${SCENE.wall},${sy(setup.wall_m)} ${ear},${sy(setup.ear_m)}`}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={2.4}
      />
      {labels.map(({ x, text }) => (
        <text key={x} x={x} y={SCENE.ground + 20} fontSize={15} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
    </svg>
  );
}

/** The chart of the octaves in its own units; its height goes from 50 to 115 dB. */
const BANDS = { width: 360, height: 214, left: 34, right: 354, top: 34, base: 172, low: 50, high: 115 } as const;
const bandY = (db: number) => BANDS.base - ((db - BANDS.low) / (BANDS.high - BANDS.low)) * (BANDS.base - BANDS.top);
const bandWide = (BANDS.right - BANDS.left) / BANDS_HZ.length;

/** What the vehicle gives off in each octave, and what of it comes over the wall; the drawn tone in bold. */
export function BandChart({ shown, band }: { shown: NoisewallFigures; band: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.noisewall.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${BANDS.width} ${BANDS.height}`}
      role="img"
      aria-label={t("experiments.noisewall.view_bands")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("level")}
      </text>
      <path d={`M${BANDS.left},${BANDS.top} V${BANDS.base} H${BANDS.right}`} fill="none" stroke="currentColor" />
      {[60, 80, 100].map((db) => (
        <text key={db} x={BANDS.left - 5} y={bandY(db) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {db}
        </text>
      ))}
      {BANDS_HZ.map((hz, i) => {
        const x = BANDS.left + i * bandWide + 5;
        const [before, loss] = [shown.source_db[i], shown.losses_db[i]];
        return (
          <g key={hz}>
            <rect
              x={x}
              y={bandY(before)}
              width={bandWide - 10}
              height={BANDS.base - bandY(before)}
              fill="none"
              stroke="currentColor"
            />
            <rect
              x={x}
              y={bandY(before - loss)}
              width={bandWide - 10}
              height={BANDS.base - bandY(before - loss)}
              fill={hue(WAVE_HUE)}
              fillOpacity={i === band ? 1 : 0.6}
            />
            <text
              x={x + bandWide / 2 - 5}
              y={bandY(before) - 5}
              fontSize={11}
              fontWeight={i === band ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {loss < 0.5 ? "0" : `−${formatNumber(loss, 0, locale)}`}
            </text>
            <text
              x={x + bandWide / 2 - 5}
              y={BANDS.base + 15}
              fontSize={11}
              fontWeight={i === band ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {hz}
            </text>
          </g>
        );
      })}
      <text x={BANDS.right} y={BANDS.base + 33} fontSize={11} textAnchor="end" className="fill-current">
        {c("octave")}
      </text>
    </svg>
  );
}

/** The chart of the detour in its own units, along by powers of ten from a tenth of a thousandth of a millimetre to 30 m. */
const DETOUR = { width: 360, height: 214, left: 30, right: 344, top: 38, base: 172 } as const;
const REACH = [1e-7, 30] as const;
const detourX = (m: number) =>
  DETOUR.left + (Math.log(m / REACH[0]) / Math.log(REACH[1] / REACH[0])) * (DETOUR.right - DETOUR.left);
const detourY = (db: number) => DETOUR.base - (db / MOST_DB) * (DETOUR.base - DETOUR.top);
const POINTS = 160;
/** The detour, in waves, from which the formula is held at its 20 dB. */
const FULL = 97 / 40;

/** What an edge takes over the detour, for light and three tones, and the detour behind the wall now shown. */
export function DetourChart({ shown }: { shown: NoisewallFigures | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.noisewall.chart.${key}`);
  const waves = [
    { key: "light", wave: LIGHT_M, text: c("light") },
    ...[8000, 1000, 63].map((hz) => ({ key: `${hz}`, wave: SOUND_M_S / hz, text: `${hz}` })),
  ];
  const line = (wave: number) =>
    Array.from({ length: POINTS + 1 }, (_, k) => {
      const m = REACH[0] * (REACH[1] / REACH[0]) ** (k / POINTS);
      return `${detourX(m).toFixed(1)},${detourY(lossDb(m, wave)).toFixed(1)}`;
    }).join(" ");
  const here = shown && shown.detour_m > REACH[0] ? detourX(shown.detour_m) : null;
  return (
    <svg
      viewBox={`0 0 ${DETOUR.width} ${DETOUR.height}`}
      role="img"
      aria-label={t("experiments.noisewall.view_detour")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("loss")}
      </text>
      <path d={`M${DETOUR.left},${DETOUR.top} V${DETOUR.base} H${DETOUR.right}`} fill="none" stroke="currentColor" />
      {[0, 10, 20].map((db) => (
        <text key={db} x={DETOUR.left - 5} y={detourY(db) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {db}
        </text>
      ))}
      {here !== null && (
        <line x1={here} y1={DETOUR.top} x2={here} y2={DETOUR.base} stroke="currentColor" strokeDasharray="4 3" />
      )}
      {waves.map(({ key, wave, text }, i) => (
        <g key={key}>
          <polyline points={line(wave)} fill="none" stroke={hue(i)} strokeWidth={2.2} />
          <text x={detourX(FULL * wave)} y={DETOUR.top - 7} fontSize={11} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {(
        [
          [1e-6, "1 µm"],
          [1e-3, "1 mm"],
          [1, "1 m"],
        ] as const
      ).map(([m, text]) => (
        <text key={text} x={detourX(m)} y={DETOUR.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
      <text x={DETOUR.right} y={DETOUR.base + 33} fontSize={11} textAnchor="end" className="fill-current">
        {c("detour")}
      </text>
    </svg>
  );
}
