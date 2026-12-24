/**
 * The drawings of silence from two sounds: `SceneView` (the headphone's cup, and beside it
 * the noise, the counter sound and what the ear gets), `LevelChart` (how much quieter each
 * pitch gets) and `TrickView` (the quiet patches in a room beside a head, to scale).
 *
 * Apart from `silence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `silence-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/silence.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COUNTERS,
  HEAD_M,
  figures,
  levelDb,
  patchHalfM,
  pressure,
  residue,
  type Kind,
  type Phones,
  type SilenceFigures,
} from "./simulate/silence";
import { STAGE, VIEW_FRAME } from "./stage";

const NOISE_HUE = 0;
const COUNTER_HUE = 1;
const EAR_HUE = 2;

/** The scene in its own units: the cup on the left, the three waves on the right, each about its line. */
const SCENE = { width: 400, height: 312, left: 112, right: 390 };
const LANES = { noise: 54, counter: 144, ear: 242 };
/** A pressure of 1 drawn so high; the waves over so many swings; a point every so many of them. */
const HIGH = 17;
const SWINGS = 4;
const STEP = 1 / 60;
/** One knock in so many swings, and where the first crest stands before the clock runs. */
const EVERY = 8;
const FIRST = 2;
/** The lateness is marked from here on: further left its line would run through the words. */
const CLEAR = 1.4;

const xOf = (swings: number) => SCENE.left + (swings / SWINGS) * (SCENE.right - SCENE.left);

/** The noise `u` swings after the picture's left edge, the clock at `clock` swings: a knock comes again every eighth. */
function noiseAt(kind: Kind, u: number, clock: number): number {
  const since = u + clock - FIRST;
  return pressure(kind, kind === "tone" ? since : since - EVERY * Math.floor(since / EVERY + 0.5));
}

/** The crest whose lateness is marked: the tone's first one two swings or more from the left edge, or the knock's. */
function crestAt(kind: Kind, clock: number): number {
  if (kind === "tone") return 3 - (clock - Math.floor(clock));
  const gone = (((clock - FIRST) % EVERY) + EVERY) % EVERY;
  return EVERY - gone;
}

/** The cup cut open, the head below it: the microphone outside, the box that turns the noise over, loudspeaker and ear. */
function Cup({ phones }: { phones: Phones }) {
  const locale = useLocale();
  const factor = COUNTERS[phones.counter] * phones.strength;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
      <path d="M8,274 V112 Q8,82 50,82 Q92,82 92,112 V274" strokeWidth={3} />
      <circle cx={50} cy={54} r={8} />
      <path d="M50,62 V96 M42,58 H58" />
      <rect x={22} y={96} width={56} height={22} rx={4} className="fill-[var(--bg-surface-1)]" />
      <text x={50} y={111} fontSize={11} textAnchor="middle" className="fill-current" stroke="none">
        {`× ${formatNumber(factor, 2, locale)}`}
      </text>
      <path d="M50,118 V134 M40,134 H60 V146 L74,164 H26 L40,146 Z" />
      {phones.counter !== "off" && <path d="M34,174 Q50,182 66,174 M28,184 Q50,195 72,184" strokeOpacity={0.6} />}
      <path d="M2,278 H98" strokeWidth={3} />
      <path d="M36,278 C28,254 38,234 54,236 C70,238 70,256 60,262 C54,266 56,272 54,278 M46,262 C42,250 50,244 58,250" />
    </g>
  );
}

/** One wave about its line, its words above it. */
function Lane({ at, words, high, hue, wave }: LaneProps) {
  const points = Array.from({ length: Math.round(SWINGS / STEP) + 1 }, (_, i) => {
    const u = i * STEP;
    return `${xOf(u).toFixed(1)},${(at - HIGH * wave(u)).toFixed(1)}`;
  }).join(" ");
  return (
    <g>
      <line x1={SCENE.left} y1={at} x2={SCENE.right} y2={at} stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={points} fill="none" stroke={hue} strokeWidth={2.4} strokeLinejoin="round" />
      <text x={SCENE.left} y={at - high} fontSize={11} className="fill-current">
        {words}
      </text>
    </g>
  );
}
interface LaneProps {
  at: number;
  words: string;
  /** How far above the line the words stand. */
  high: number;
  hue: string;
  wave: (swings: number) => number;
}

/** From a crest of the noise to what the loudspeaker makes of it: as slanted as it is late. */
function Lateness({ phones, late, clock }: { phones: Phones; late: number; clock: number }) {
  const from = crestAt(phones.kind, clock);
  if (phones.counter === "off" || from < CLEAR || from + late > SWINGS) return null;
  const foot = LANES.counter - HIGH * COUNTERS[phones.counter] * phones.strength;
  return (
    <g data-testid="lateness">
      <line
        x1={xOf(from)}
        y1={LANES.noise - HIGH}
        x2={xOf(from + late)}
        y2={foot}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <circle cx={xOf(from)} cy={LANES.noise - HIGH} r={3.5} className="fill-current" />
      <circle cx={xOf(from + late)} cy={foot} r={3.5} className="fill-current" />
    </g>
  );
}

/**
 * The headphone's cup and its three waves over four swings: the noise at the microphone,
 * the counter sound from the loudspeaker, both together at the ear with how much quieter it is.
 */
export function SceneView({ phones, shown, clock }: { phones: Phones; shown: SilenceFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.silence.scene.${key}`, o);
  const sign = COUNTERS[phones.counter] * phones.strength;
  const late = shown.late_swings;
  const noise = (u: number) => noiseAt(phones.kind, u, clock);
  const counter = (u: number) => sign * noiseAt(phones.kind, u - late, clock);
  const db = shown.level_db;
  const level =
    db === null
      ? s("silent")
      : Math.abs(db) < 0.05
        ? s("even")
        : s(db < 0 ? "quieter" : "louder", { db: formatNumber(Math.abs(db), 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.silence.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cup phones={phones} />
      <Lane at={LANES.noise} words={s("noise")} high={34} hue={hue(NOISE_HUE)} wave={noise} />
      <Lane at={LANES.counter} words={s("counter")} high={34} hue={hue(COUNTER_HUE)} wave={counter} />
      <Lane at={LANES.ear} words={s("ear")} high={48} hue={hue(EAR_HUE)} wave={(u) => noise(u) + counter(u)} />
      <Lateness phones={phones} late={late} clock={clock} />
      <text
        x={SCENE.right}
        y={LANES.ear - 47}
        fontSize={15}
        fontWeight={600}
        textAnchor="end"
        className="fill-current"
        data-testid="level"
      >
        {level}
      </text>
      <path d={`M${xOf(0)},292 v8 M${xOf(0)},296 H${xOf(1)} M${xOf(1)},292 v8`} stroke="currentColor" fill="none" />
      <text x={xOf(1) + 6} y={300} fontSize={11} className="fill-current">
        {s("swing", { ms: formatNumber(shown.swing_ms, shown.swing_ms < 1 ? 2 : 1, locale) })}
      </text>
    </svg>
  );
}

/** The chart of every pitch: its frame, its ends in hertz (a logarithmic track) and in decibels. */
const CHART = { width: 400, height: 220, left: 40, right: 388, top: 14, foot: 178 };
const HZ = { low: 50, high: 20_000 };
const DB = { low: -40, high: 8 };
const PITCHES = 700;

const hzX = (hz: number) =>
  CHART.left + (Math.log(hz / HZ.low) / Math.log(HZ.high / HZ.low)) * (CHART.right - CHART.left);
const dbY = (db: number | null) =>
  CHART.foot - ((Math.max(DB.low, db ?? DB.low) - DB.low) / (DB.high - DB.low)) * (CHART.foot - CHART.top);

/** The ground behind words a late bang's curve runs through. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** How much quieter or louder every pitch gets with the delay and the strength set, the pitch set as a dot. */
export function LevelChart({ phones }: { phones: Phones }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.silence.chart.${key}`);
  const at = (hz: number) => levelDb(residue({ ...phones, pitch_hz: hz }));
  const points = Array.from({ length: PITCHES + 1 }, (_, i) => {
    const hz = HZ.low * (HZ.high / HZ.low) ** (i / PITCHES);
    return `${hzX(hz).toFixed(1)},${dbY(at(Math.min(hz, HZ.high))).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.silence.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, -10, -20, -30, -40].map((db) => (
        <g key={db}>
          <line
            x1={CHART.left}
            y1={dbY(db)}
            x2={CHART.right}
            y2={dbY(db)}
            stroke="currentColor"
            strokeOpacity={db === 0 ? 0.9 : 0.18}
          />
          <text x={CHART.left - 6} y={dbY(db) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.left - 6} y={CHART.top + 3} fontSize={10} textAnchor="end" className="fill-current">
        dB
      </text>
      {[100, 1000, 10_000].map((hz) => (
        <g key={hz}>
          <line x1={hzX(hz)} y1={CHART.top} x2={hzX(hz)} y2={CHART.foot} stroke="currentColor" strokeOpacity={0.18} />
          <text x={hzX(hz)} y={CHART.foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.foot + 32} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
      <polyline points={points} fill="none" stroke={hue(EAR_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      <text x={CHART.left + 6} y={dbY(0) + 13} fontSize={10} {...HALO} className="fill-current">
        {c("alone")}
      </text>
      <circle
        cx={hzX(phones.pitch_hz)}
        cy={dbY(figures(phones).level_db)}
        r={5}
        fill={hue(EAR_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The room from above, so many units a centimetre; the head's middle, and the three pitches of the patches. */
const ROOM = { width: 440, height: 250, cm: 9, x: 116, y: 122 };
const ROOM_HZ = [300, 1000, 3000] as const;
const DIRECTIONS = 72;

/**
 * The trick in space: the head from above, a loudspeaker to its right that makes silence at
 * the ear, and how far the ten decibels reach round it at three pitches, all to one scale.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tr = (key: string, o?: Record<string, string>) => t(`experiments.silence.trick.${key}`, o);
  const half = (HEAD_M * 100 * ROOM.cm) / 2;
  const ear = ROOM.x + half;
  const rim = (hz: number) =>
    Array.from({ length: DIRECTIONS }, (_, i) => {
      const phi = (2 * Math.PI * i) / DIRECTIONS;
      const far = patchHalfM(hz, Math.cos(phi)) * 100 * ROOM.cm;
      return `${(ear + far * Math.cos(phi)).toFixed(1)},${(ROOM.y - far * Math.sin(phi)).toFixed(1)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t("experiments.silence.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="none" stroke="currentColor" strokeWidth={1.6}>
        <ellipse cx={ROOM.x} cy={ROOM.y} rx={half - 5} ry={half * 1.12} />
        <path
          d={`M${ROOM.x - 9},${ROOM.y - half * 1.115} L${ROOM.x},${ROOM.y - half * 1.24} L${ROOM.x + 9},${ROOM.y - half * 1.115}`}
        />
        <path
          d={`M${ear - 6},${ROOM.y - 14} q9,-2 8,14 q0,12 -8,14 M${2 * ROOM.x - ear + 6},${ROOM.y - 14} q-9,-2 -8,14 q0,12 8,14`}
        />
        <path d={`M424,${ROOM.y - 10} h10 v20 h-10 l-14,12 v-44 Z`} />
      </g>
      {ROOM_HZ.map((hz, i) => {
        const y = [44, 84, 164][i];
        const x = ear + 56;
        const far = patchHalfM(hz, Math.SQRT1_2) * 100 * ROOM.cm * Math.SQRT1_2;
        return (
          <g key={hz}>
            <polygon points={rim(hz)} fill={hue(i)} fillOpacity={0.28} stroke={hue(i)} strokeWidth={1.6} />
            <line
              x1={ear + far}
              y1={ROOM.y + (i === 2 ? far : -far)}
              x2={x - 4}
              y2={y - 4}
              stroke="currentColor"
              strokeWidth={0.8}
            />
            <text x={x} y={y} fontSize={11} className="fill-current">
              {tr("patch", {
                hz: formatNumber(hz, 0, locale),
                cm: formatNumber(200 * patchHalfM(hz, 1), 0, locale),
              })}
            </text>
          </g>
        );
      })}
      <text x={436} y={ROOM.y + 62} fontSize={11} textAnchor="end" className="fill-current">
        {tr("speaker")}
      </text>
      <path
        d={`M${ear + 60},226 v8 M${ear + 60},230 h${10 * ROOM.cm} M${ear + 60 + 10 * ROOM.cm},226 v8`}
        stroke="currentColor"
        fill="none"
      />
      <text x={ear + 60 + 5 * ROOM.cm} y={222} fontSize={11} textAnchor="middle" className="fill-current">
        {`${formatNumber(10, 0, locale)} cm`}
      </text>
    </svg>
  );
}
