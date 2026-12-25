/**
 * The drawings of the page "One voice in the crowd": `PartyView`, `AroundChart`, `PitchChart`.
 *
 * Apart from `cocktail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `cocktail-sections.tsx` the text below it, and this file the drawings. Every delay and gain is the port's
 * (`simulate/cocktail.ts`); the room, the head and the noise's own swings are drawn for the eye.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures as figuresOf,
  gainDb,
  MEASURED,
  PITCH_HZ,
  type CocktailFigures,
  type Party,
} from "./simulate/cocktail";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the voice and the noise, on every drawing; and the gain. */
const VOICE_HUE = 2;
const NOISE_HUE = 1;
const GAIN_HUE = 4;
const f1 = (v: number) => v.toFixed(1);

/** The scene at the left: the head's middle, its size and how far off the voice and the noise stand. */
const SCENE = { width: 560, height: 300, x: 146, y: 164, head: 34, voice: 82, noise: 116 } as const;
/** The traces at the right: their ends, both middle lines and the most they swing to either side. */
const TRACE = { left: 312, right: 548, one: 92, both: 226, half: 42 } as const;
/** The drawn noise: neighbouring tones round the voice's, by swings across the trace, and where each starts, radians. */
const SWINGS = 15;
const ROUND = [11.3, 12.1, 13.2, 13.9, 14.6, 15.7, 16.3, 17.4, 18.2] as const;
const STARTS = [0.4, 2.9, 5.1, 1.3, 3.8, 0.9, 4.6, 2.2, 5.9] as const;
/** The part of the trace in which the tone sounds. */
const SOUNDS = [0.34, 0.66] as const;

/** A place at `deg` clockwise from the nose, which points up. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [SCENE.x + r * Math.sin(a), SCENE.y - r * Math.cos(a)] as const;
};

/** Who talks: a head with two arcs before its mouth; and the noise, three heads together. */
function Source({ deg, r, hue, crowd }: { deg: number; r: number; hue: string; crowd: boolean }) {
  const [x, y] = at(deg, r);
  const heads = crowd
    ? [
        [-8, 5],
        [8, 5],
        [0, -8],
      ]
    : [[0, 0]];
  const inward = ((deg + 90) * Math.PI) / 180;
  const arcs = [14, 19].map((far) => {
    const end = (turn: number) => `${f1(x + far * Math.cos(inward + turn))},${f1(y + far * Math.sin(inward + turn))}`;
    return `M${end(-0.6)} A${far},${far} 0 0 1 ${end(0.6)}`;
  });
  return (
    <g aria-hidden>
      {heads.map(([dx, dy]) => (
        <circle key={dx} cx={f1(x + dx)} cy={f1(y + dy)} r={crowd ? 7 : 9} fill={hue} />
      ))}
      {!crowd && <path d={arcs.join(" ")} fill="none" stroke={hue} strokeWidth={2} />}
    </g>
  );
}

/** The listener from above, the nose up: the right ear, and the left one, open or plugged. */
function Listener({ both }: { both: boolean }) {
  const { x, y, head } = SCENE;
  const skin = { fill: "var(--bg-surface-2)", stroke: "currentColor", strokeWidth: 2 };
  return (
    <g aria-hidden>
      <polygon points={`${x - 7},${y - head + 1} ${x},${y - head - 9} ${x + 7},${y - head + 1}`} {...skin} />
      <circle cx={x} cy={y} r={head} {...skin} />
      <circle cx={x + head} cy={y} r={7} fill="currentColor" />
      {both ? (
        <circle cx={x - head} cy={y} r={7} fill="currentColor" />
      ) : (
        <g stroke="currentColor" strokeWidth={2}>
          <circle cx={x - head} cy={y} r={7} fill="var(--bg-surface-2)" />
          <path d={`M${x - head - 5},${y - 5} l10,10 m0,-10 l-10,10`} />
        </g>
      )}
    </g>
  );
}

/** What the headphones give each ear: the same noise, and the tone turned over at the right. */
function Phones() {
  const hue = useChartHue();
  const { x, y, head } = SCENE;
  const wave = (from: number, middle: number, size: number, noise: boolean) =>
    Array.from({ length: 41 }, (_, i) => {
      const share = i / 40;
      const swing = noise ? noiseAt(share * 0.4) / 3 : Math.sin(share * 6 * Math.PI);
      return `${f1(from + 72 * share)},${f1(middle - size * swing)}`;
    }).join(" ");
  const sides = [
    { from: 14, size: 11 },
    { from: 206, size: -11 },
  ];
  return (
    <g aria-hidden fill="none" strokeWidth={2}>
      <path
        d={`M${x - head - 5},${y} A${head + 9},${head + 9} 0 0 1 ${x + head + 5},${y}`}
        stroke="currentColor"
        strokeWidth={4}
      />
      {sides.map(({ from, size }) => (
        <g key={from}>
          <polyline points={wave(from, y - 24, 14, true)} stroke={hue(NOISE_HUE)} />
          <polyline points={wave(from, y + 24, size, false)} stroke={hue(VOICE_HUE)} />
        </g>
      ))}
    </g>
  );
}

/** The drawn noise at `share` of the trace: always the same swings, their mean square 1. */
function noiseAt(share: number): number {
  const sum = ROUND.reduce((total, swings, i) => total + Math.sin(2 * Math.PI * swings * share + STARTS[i]), 0);
  return sum * Math.sqrt(2 / ROUND.length);
}

/** A noise `gain` decibels weaker than it was, with the tone at the reader's level in its middle part. */
function trace(levelDb: number, gain: number, middle: number): { all: string; tone: string } {
  const tone = Math.SQRT2 * 10 ** (levelDb / 20);
  // One scale for both traces: the noise of one ear and the tone together just fit.
  const unit = TRACE.half / (3.2 + tone);
  const noise = 10 ** (-gain / 20);
  const points = Array.from({ length: 361 }, (_, i) => {
    const share = i / 360;
    const sounds = share >= SOUNDS[0] && share <= SOUNDS[1];
    const swing = noise * noiseAt(share) + (sounds ? tone * Math.sin(2 * Math.PI * SWINGS * share) : 0);
    const x = TRACE.left + share * (TRACE.right - TRACE.left);
    return { sounds, point: `${f1(x)},${f1(middle - unit * swing)}` };
  });
  return {
    all: points.map(({ point }) => point).join(" "),
    tone: points
      .filter(({ sounds }) => sounds)
      .map(({ point }) => point)
      .join(" "),
  };
}

/** One trace with its words above it; the part with the tone in the voice's colour. */
function Trace({ middle, word, lines }: { middle: number; word: string; lines: { all: string; tone: string } | null }) {
  const hue = useChartHue();
  return (
    <g>
      <text x={TRACE.left} y={middle - TRACE.half - 12} fontSize={14} fontWeight={600} className="fill-current">
        {word}
      </text>
      {lines ? (
        <g fill="none" strokeWidth={1.8} strokeLinejoin="round">
          <polyline points={lines.all} stroke={hue(NOISE_HUE)} />
          <polyline points={lines.tone} stroke={hue(VOICE_HUE)} />
        </g>
      ) : (
        <line x1={TRACE.left} y1={middle} x2={TRACE.right} y2={middle} stroke="currentColor" strokeDasharray="3 5" />
      )}
    </g>
  );
}

/** The listener between the voice and the noise, and what one ear hears against what is left when both are compared. */
export function PartyView({ party, figures, both }: { party: Party; figures: CocktailFigures; both: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.cocktail.scene.${key}`);
  const room = party.kind === "room";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cocktail.view_party")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={16} cy={15} r={6} fill={hue(VOICE_HUE)} />
      <text x={28} y={20} fontSize={15} fontWeight={600} className="fill-current">
        {s("voice")}
      </text>
      <circle cx={280} cy={15} r={6} fill={hue(NOISE_HUE)} />
      <text x={268} y={20} fontSize={15} fontWeight={600} textAnchor="end" className="fill-current">
        {s("noise")}
      </text>
      {room && (
        <>
          <Source deg={party.noise_deg} r={SCENE.noise} hue={hue(NOISE_HUE)} crowd />
          <Source deg={party.voice_deg} r={SCENE.voice} hue={hue(VOICE_HUE)} crowd={false} />
        </>
      )}
      <Listener both={both} />
      {!room && <Phones />}
      <line x1={298} y1={12} x2={298} y2={288} stroke="currentColor" strokeOpacity={0.25} />
      <Trace middle={TRACE.one} word={s("one")} lines={trace(party.level_db, 0, TRACE.one)} />
      <Trace
        middle={TRACE.both}
        word={s(both ? "both" : "plugged")}
        lines={both ? trace(party.level_db, figures.gain_db, TRACE.both) : null}
      />
      <text x={(TRACE.left + TRACE.right) / 2} y={290} fontSize={13} textAnchor="middle" className="fill-current">
        {s("tone")}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 250, left: 36, right: 322, top: 46, base: 202, high: 16 } as const;
const gainY = (db: number) => CHART.base - (db / CHART.high) * (CHART.base - CHART.top);

/** The frame both charts share: the gain upwards in decibels, and what lies along the foot. */
function GainFrame({ foot, marks }: { foot: string; marks: readonly { x: number; word: string }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base, height } = CHART;
  return (
    <g>
      <text x={10} y={19} fontSize={13} className="fill-current">
        {t("experiments.cocktail.chart.gain")}
      </text>
      {[0, 5, 10, 15].map((db) => (
        <g key={db}>
          <line x1={left} y1={gainY(db)} x2={right} y2={gainY(db)} stroke="currentColor" strokeOpacity={db ? 0.2 : 1} />
          <text x={left - 6} y={gainY(db) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
      {marks.map(({ x, word }) => (
        <text key={word} x={f1(x)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {word}
        </text>
      ))}
      <text x={(left + right) / 2} y={height - 10} fontSize={12} textAnchor="middle" className="fill-current">
        {foot}
      </text>
    </g>
  );
}

/** What the second ear brings for the noise in every direction, the voice where it is; and what the tone needs. */
export function AroundChart({ party, figures }: { party: Party; figures: CocktailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const { kind, voice_deg, pitch_hz, alike } = party;
  const x = (deg: number) => left + ((deg + 180) / 360) * (right - left);
  const line = useMemo(
    () =>
      Array.from({ length: 121 }, (_, i) => -180 + 3 * i)
        .map((noise_deg) => {
          const gain = figuresOf({ kind, voice_deg, noise_deg, pitch_hz, level_db: 0, alike }).gain_db;
          return `${f1(left + ((noise_deg + 180) / 360) * (right - left))},${f1(gainY(gain))}`;
        })
        .join(" "),
    [kind, voice_deg, pitch_hz, alike, left, right],
  );
  const needs = -party.level_db;
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cocktail.view_around")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <GainFrame
        foot={t("experiments.cocktail.chart.around")}
        marks={[-180, -90, 0, 90, 180].map((deg) => ({ x: x(deg), word: `${formatNumber(deg, 0, locale)}°` }))}
      />
      {needs >= 0 && needs <= CHART.high && (
        <>
          <line
            x1={left}
            y1={f1(gainY(needs))}
            x2={right}
            y2={f1(gainY(needs))}
            stroke={hue(VOICE_HUE)}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <text x={10} y={36} fontSize={12} className="fill-current">
            {t("experiments.cocktail.chart.needs")}
          </text>
        </>
      )}
      <polyline points={line} fill="none" stroke={hue(GAIN_HUE)} strokeWidth={2.4} />
      <line x1={f1(x(party.noise_deg))} y1={top} x2={f1(x(party.noise_deg))} y2={base} stroke={hue(NOISE_HUE)} />
      <circle cx={f1(x(party.noise_deg))} cy={f1(gainY(figures.gain_db))} r={6} fill={hue(NOISE_HUE)} />
    </svg>
  );
}

/** The most the second ear can bring at every pitch, what Hirsh measured, and the reader's own setting. */
export function PitchChart({ party, figures }: { party: Party; figures: CocktailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right } = CHART;
  const [low, high] = PITCH_HZ;
  const x = (hz: number) => left + 8 + (Math.log(hz / low) / Math.log(high / low)) * (right - left - 20);
  const line = Array.from({ length: 81 }, (_, i) => low * (high / low) ** (i / 80))
    .map((hz) => `${f1(x(hz))},${f1(gainY(gainDb(hz, 180, 1)))}`)
    .join(" ");
  const [mx, my] = [x(party.pitch_hz), gainY(figures.gain_db)];
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cocktail.view_pitch")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <GainFrame
        foot={t("experiments.cocktail.chart.pitch")}
        marks={MEASURED.map(([hz]) => ({ x: x(hz), word: formatNumber(hz, 0, locale) }))}
      />
      <text x={10} y={36} fontSize={12} className="fill-current">
        {t("experiments.cocktail.chart.measured")}
      </text>
      <polyline points={line} fill="none" stroke={hue(GAIN_HUE)} strokeWidth={2.4} />
      {MEASURED.map(([hz, db]) => (
        <circle
          key={hz}
          cx={f1(x(hz))}
          cy={f1(gainY(db))}
          r={4.5}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      <circle cx={f1(mx)} cy={f1(my)} r={6} fill={hue(NOISE_HUE)} />
    </svg>
  );
}
