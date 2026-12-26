/**
 * The drawings of the heavy wall's page: `WallView`, `PitchChart`, `MassChart`.
 *
 * Apart from `heavywall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `heavywall-sections.tsx` the text below it, and this file the drawings. Every decibel drawn is the port's
 * (`simulate/heavywall.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FALLS_DB,
  HIGH_M,
  MASS_KG_M2,
  SOUND_M_S,
  TONE_HZ,
  lossDb,
  type HeavywallFigures,
  type Setup,
} from "./simulate/heavywall";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 0;
const SLIT_HUE = 1;
const TWO_HUE = 2;

/** The scene: 72 units a metre, the ceiling and the floor 2.5 m apart, the wall in the middle. */
const SCENE = { width: 480, height: 212, unit: 72, middle: 240, top: 18, floor: 198 } as const;
/** The least room between two crests drawn, m; shorter waves have only every second, fourth … crest drawn. */
const LEAST_GAP_M = 0.3;
const CREST = 0.9;
/** The thinnest a leaf or a gap is drawn, and how much taller than it is a slit is drawn, so that both are seen. */
const THINNEST = 3;
const SLIT = { least: 4, per_mm: 0.9 } as const;

/** Every how many crests one is drawn for a tone. */
export function crestStep(hz: number): number {
  let step = 1;
  while ((step * SOUND_M_S) / hz < LEAST_GAP_M) step *= 2;
  return step;
}

/** How dark a crest is drawn: full for the 80 dB that fall on the wall, not at all at 0 dB. */
const shade = (taken: number) => CREST * Math.min(1, Math.max(0, 1 - taken / FALLS_DB));

/** The crests that run to the wall, those the wall passes on, and those out of the slit. */
function Crests({
  shown,
  hz,
  phase,
  left,
  right,
}: {
  shown: HeavywallFigures;
  hz: number;
  phase: number;
  left: number;
  right: number;
}) {
  const id = useId();
  const hue = useChartHue();
  const gap = ((crestStep(hz) * SOUND_M_S) / hz) * SCENE.unit;
  const count = Math.ceil(SCENE.width / gap) + 1;
  const ways = Array.from({ length: count }, (_, n) => (n + phase) * gap);
  const upright = (x: number, key: string) => (
    <line key={key} x1={x} y1={SCENE.top} x2={x} y2={SCENE.floor} strokeWidth={2.2} />
  );
  return (
    <g fill="none" stroke={hue(WAVE_HUE)} data-testid="crests">
      <clipPath id={`${id}-behind`}>
        <rect x={right} y={SCENE.top} width={SCENE.width - right} height={SCENE.floor - SCENE.top} />
      </clipPath>
      <g strokeOpacity={CREST}>
        {ways.map((_, n) => {
          const x = left - (n + 1 - phase) * gap;
          return x > 0 && upright(x, `${n}`);
        })}
      </g>
      <g clipPath={`url(#${id}-behind)`}>
        <g strokeOpacity={shade(shown.wall_db)}>{ways.map((way, n) => upright(right + way, `${n}`))}</g>
        {shown.limit_db !== null && (
          <g stroke={hue(SLIT_HUE)} strokeOpacity={shade(shown.limit_db)} strokeWidth={2.2} data-testid="slit">
            {ways.map((way, n) => (
              <circle key={n} cx={right} cy={SCENE.floor} r={way} />
            ))}
          </g>
        )}
      </g>
    </g>
  );
}

/** A loudspeaker on the left, an ear on the right. */
function Rooms() {
  return (
    <g stroke="currentColor" strokeWidth={1.5} fill="var(--bg-surface-2)">
      <rect x={10} y={SCENE.floor - 62} width={34} height={62} rx={3} />
      <circle cx={27} cy={SCENE.floor - 22} r={12} />
      <circle cx={27} cy={SCENE.floor - 48} r={6} />
      <line x1={446} y1={SCENE.floor - 108} x2={446} y2={SCENE.floor} strokeWidth={5} strokeLinecap="round" />
      <circle cx={446} cy={SCENE.floor - 114} r={10} />
    </g>
  );
}

/** How loud it is, on a ground of its own over the crests. */
function Level({ x, text }: { x: number; text: string }) {
  return (
    <g>
      <rect x={x - 62} y={30} width={124} height={26} rx={5} fill="var(--bg-surface-2)" stroke="currentColor" />
      <text x={x} y={49} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
        {text}
      </text>
    </g>
  );
}

/** Two rooms and the wall between them, cut through: the crests before it, and as pale as they are quiet behind it. */
export function WallView({ setup, shown, phase }: { setup: Setup; shown: HeavywallFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const units = (mm: number) => Math.max(THINNEST, (mm / 1000) * SCENE.unit);
  const leaf = units(shown.concrete_mm / setup.leaves);
  const thick = setup.leaves === 1 ? leaf : 2 * leaf + units(setup.gap_mm);
  const [left, right] = [SCENE.middle - thick / 2, SCENE.middle + thick / 2];
  const open = setup.slit_mm > 0 ? SLIT.least + SLIT.per_mm * setup.slit_mm : 0;
  const high = HIGH_M * SCENE.unit - open;
  const behind =
    shown.behind_db < 0
      ? t("experiments.heavywall.scene.silent")
      : t("experiments.heavywall.scene.level", { db: formatNumber(shown.behind_db, 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.heavywall.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Crests shown={shown} hz={setup.tone_hz} phase={phase} left={left} right={right} />
      <path
        d={`M0,${SCENE.top} H${SCENE.width} M0,${SCENE.floor} H${SCENE.width}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <Rooms />
      {(setup.leaves === 1 ? [left] : [left, right - leaf]).map((x) => (
        <rect key={x} x={x} y={SCENE.top} width={leaf} height={high} className="fill-current" data-testid="leaf" />
      ))}
      <Level
        x={SCENE.middle / 2}
        text={t("experiments.heavywall.scene.level", { db: formatNumber(FALLS_DB, 0, locale) })}
      />
      <Level x={SCENE.middle * 1.5} text={behind} />
    </svg>
  );
}

/** Both charts in their own units: 0 to 80 dB up, along by powers of ten. */
const CHART = { width: 360, height: 214, left: 30, right: 340, base: 172 } as const;
const POINTS = 240;
const along = (value: number, [low, high]: readonly [number, number]) =>
  CHART.left + (Math.log(value / low) / Math.log(high / low)) * (CHART.right - CHART.left);
const up = (db: number, top: number) =>
  CHART.base - (Math.min(FALLS_DB, Math.max(0, db)) / FALLS_DB) * (CHART.base - top);

/** A curve over a range; from 80 dB on it runs along the chart's upper edge. */
function curve(range: readonly [number, number], top: number, taken: (value: number) => number): string {
  return Array.from({ length: POINTS + 1 }, (_, k) => {
    const value = range[0] * (range[1] / range[0]) ** (k / POINTS);
    return `${along(value, range).toFixed(1)},${up(taken(value), top).toFixed(1)}`;
  }).join(" ");
}

/** The axes: decibels upwards, the ticks and the name of what runs along. */
function Axes({
  range,
  ticks,
  top,
  name,
}: {
  range: readonly [number, number];
  ticks: readonly number[];
  top: number;
  name: string;
}) {
  const locale = useLocale();
  return (
    <g className="fill-current">
      <path d={`M${CHART.left},${top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 20, 40, 60, 80].map((db) => (
        <text key={db} x={CHART.left - 5} y={up(db, top) + 4} fontSize={11} textAnchor="end">
          {db}
        </text>
      ))}
      {ticks.map((value) => (
        <text key={value} x={along(value, range)} y={CHART.base + 15} fontSize={11} textAnchor="middle">
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 33} fontSize={11} textAnchor="end">
        {name}
      </text>
    </g>
  );
}

const PITCH_TOP = 32;

/** What this wall takes from every pitch, and what one tight leaf of the same mass takes. */
export function PitchChart({ setup, shown }: { setup: Setup; shown: HeavywallFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.heavywall.chart.${key}`);
  const plain = { ...setup, leaves: 1, slit_mm: 0 };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heavywall.view_pitch")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("takes")}
      </text>
      <Axes range={TONE_HZ} ticks={[50, 100, 200, 500, 1000, 2000, 5000]} top={PITCH_TOP} name={c("tone")} />
      <polyline
        points={curve(TONE_HZ, PITCH_TOP, (hz) => lossDb(plain, setup.mass_kg_m2, hz))}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <polyline
        points={curve(TONE_HZ, PITCH_TOP, (hz) => lossDb(setup, setup.mass_kg_m2, hz))}
        fill="none"
        stroke={hue(WAVE_HUE)}
        strokeWidth={2.4}
      />
      <circle
        cx={along(setup.tone_hz, TONE_HZ)}
        cy={up(shown.loss_db, PITCH_TOP)}
        r={5}
        fill={hue(WAVE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

const MASS_TOP = 68;
/** The slit of the trick's middle curve, mm. */
const TRICK_SLIT_MM = 1;

/** Three ways to spend a wall's mass, for the reader's tone and gap: one tight leaf, the same with a slit, and two leaves. */
export function MassChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.heavywall.chart.${key}`);
  const ways = [
    { key: "one", hue: WAVE_HUE, wall: { ...setup, leaves: 1, slit_mm: 0 } },
    { key: "slit", hue: SLIT_HUE, wall: { ...setup, leaves: 1, slit_mm: TRICK_SLIT_MM } },
    { key: "two", hue: TWO_HUE, wall: { ...setup, leaves: 2, slit_mm: 0 } },
  ];
  const here = along(setup.mass_kg_m2, MASS_KG_M2);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heavywall.view_mass")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ways.map((way, i) => (
        <g key={way.key}>
          <line
            x1={CHART.left}
            y1={11 + 14 * i}
            x2={CHART.left + 18}
            y2={11 + 14 * i}
            stroke={hue(way.hue)}
            strokeWidth={3}
          />
          <text x={CHART.left + 24} y={15 + 14 * i} fontSize={11} className="fill-current">
            {c(way.key)}
          </text>
        </g>
      ))}
      <text x={6} y={57} fontSize={11} className="fill-current">
        {c("takes")}
      </text>
      <Axes range={MASS_KG_M2} ticks={[5, 10, 20, 50, 100, 200, 500, 1000]} top={MASS_TOP} name={c("mass")} />
      <line x1={here} y1={MASS_TOP} x2={here} y2={CHART.base} stroke="currentColor" strokeDasharray="2 4" />
      {ways.map((way) => (
        <polyline
          key={way.key}
          points={curve(MASS_KG_M2, MASS_TOP, (mass) => lossDb(way.wall, mass, setup.tone_hz))}
          fill="none"
          stroke={hue(way.hue)}
          strokeWidth={2.4}
        />
      ))}
    </svg>
  );
}
