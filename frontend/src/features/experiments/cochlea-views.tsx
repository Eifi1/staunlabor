/**
 * The drawings of the page of the piano in the ear: `CochleaView`, `SpiralView`, `FilterChart`.
 *
 * Apart from `cochlea-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `cochlea-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/cochlea.ts`).
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  erbHz,
  erbMm,
  KEY_A,
  KEYS,
  LENGTH_MM,
  placeMm,
  Q_OFF,
  Q_ON,
  STEPS,
  wave,
  type CochleaFigures,
  type ToneFigures,
  type Wave,
} from "./simulate/cochlea";
import { STAGE, VIEW_FRAME } from "./stage";

/** The first tone's colour and the second's. */
const HUES = [0, 2] as const;

const VIEW = { width: 420, height: 240, left: 16, right: 404 } as const;
/** The rows from the top: the tones' names, the wave, the filters' bars, the membrane with its hair cells, the keys, the
 *  millimetres and the two ends' names. */
const ROW = { names: [14, 29], from: 35, mid: 84, half: 40, bars: [128, 132], hair: 146 } as const;
const KEY = { top: 160, foot: 192, black: 180, name: 180 } as const;
const AXIS = { y: 200, numbers: 215, ends: 232 } as const;
/** The wave is drawn at every `each`th place of the grid, a hair at every `apart` mm. */
const DRAWN = { each: 4, apart: 0.3 } as const;
/** One swing of the first tone on the page, s; the second keeps its ratio to it. */
const SWING_S = 3;

const mmX = (mm: number) => VIEW.left + (mm / LENGTH_MM) * (VIEW.right - VIEW.left);

/** A tone's wave as it is drawn: thinned out, its highest place 1. */
interface Drawn {
  ratio: number;
  real: number[];
  imag: number[];
  size: number[];
}

function drawn(w: Wave, ratio: number): Drawn {
  const thin = (values: number[]) => values.filter((_, i) => i % DRAWN.each === 0).map((v) => v / w.height);
  const [real, imag] = [thin(w.real), thin(w.imag)];
  return { ratio, real, imag, size: real.map((v, i) => Math.hypot(v, imag[i])) };
}

const pointX = (i: number) => mmX((i * DRAWN.each * LENGTH_MM) / STEPS);

/** The waves of the tones that sound, and the factor that keeps their sum inside the row. */
function useWaves(shown: CochleaFigures, amplifier: boolean): { waves: Drawn[]; scale: number } {
  return useMemo(() => {
    const waves = shown.tones.map(({ hz }) => drawn(wave(hz, amplifier ? Q_ON : Q_OFF), hz / shown.tones[0].hz));
    const most = Math.max(...waves[0].size.map((_, i) => waves.reduce((sum, w) => sum + w.size[i], 0)));
    return { waves, scale: 1 / most };
  }, [shown, amplifier]);
}

/** The membrane's shape at this moment, all tones added; its clock is its own, so nothing else is drawn anew. */
function MovingLine({ waves, scale, running }: { waves: Drawn[]; scale: number; running: boolean }) {
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const turns = waves.map((w) => {
    const angle = (2 * Math.PI * w.ratio * clock) / SWING_S;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const points = waves[0].real
    .map((_, i) => {
      const swing = waves.reduce((sum, w, j) => sum + w.real[i] * turns[j][0] - w.imag[i] * turns[j][1], 0);
      return `${pointX(i).toFixed(1)},${(ROW.mid - ROW.half * scale * swing).toFixed(1)}`;
    })
    .join(" ");
  return <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />;
}

/** How far the membrane swings at every place, one shape a tone. */
function Envelopes({ waves, scale }: { waves: Drawn[]; scale: number }) {
  const hue = useChartHue();
  const shapes = waves.map((w, j) => {
    const side = (sign: number) =>
      w.size.map((v, i) => `${pointX(i).toFixed(1)},${(ROW.mid - sign * ROW.half * scale * v).toFixed(1)}`);
    return (
      <polygon
        key={HUES[j]}
        points={[...side(1), ...side(-1).reverse()].join(" ")}
        fill={hue(HUES[j])}
        fillOpacity={0.22}
        stroke={hue(HUES[j])}
        strokeWidth={1}
      />
    );
  });
  return <g>{shapes}</g>;
}

/** A tone's name over its place on the map, and the piece of the membrane its filter takes up. */
function ToneMark({ tone, index }: { tone: ToneFigures; index: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const x = mmX(tone.place_mm);
  const [from, to] = [tone.place_mm - tone.erb_mm / 2, tone.place_mm + tone.erb_mm / 2].map((mm) =>
    mmX(Math.min(LENGTH_MM, Math.max(0, mm))),
  );
  return (
    <g stroke={hue(HUES[index])}>
      <line x1={x} y1={ROW.from} x2={x} y2={ROW.hair + 8} strokeDasharray="2 3" />
      <line x1={from} y1={ROW.bars[index]} x2={to} y2={ROW.bars[index]} strokeWidth={3} />
      <text
        x={Math.min(370, Math.max(50, x))}
        y={ROW.names[index]}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        stroke="none"
        fill={hue(HUES[index])}
      >
        {`${formatNumber(tone.hz, tone.hz < 100 ? 1 : 0, locale)} Hz`}
      </text>
    </g>
  );
}

/** The membrane, narrow at the window and wide at the far end, its hair cells lit where it swings. */
function HairCells({ waves }: { waves: Drawn[] }) {
  const hue = useChartHue();
  const count = Math.floor(LENGTH_MM / DRAWN.apart);
  return (
    <g strokeWidth={1.6}>
      {Array.from({ length: count + 1 }, (_, n) => {
        const mm = n * DRAWN.apart;
        const at = Math.round((mm / LENGTH_MM) * (waves[0].size.length - 1));
        const sizes = waves.map((w) => w.size[at]);
        const loudest = sizes[1] > sizes[0] ? 1 : 0;
        const half = 2.5 + (5.5 * mm) / LENGTH_MM;
        const ends = { x1: mmX(mm), x2: mmX(mm), y1: ROW.hair - half, y2: ROW.hair + half };
        return (
          <g key={n}>
            <line {...ends} stroke="currentColor" strokeOpacity={0.25} />
            <line {...ends} stroke={hue(HUES[loudest])} strokeOpacity={sizes[loudest]} />
          </g>
        );
      })}
    </g>
  );
}

/** The piano's keys from the lowest, each as wide as its semitone is on the membrane. */
const PIANO = Array.from({ length: KEYS }, (_, i) => {
  const hz = 440 * 2 ** ((i + 1 - KEY_A) / 12);
  // Key 1 is an A: its black neighbours are the 2nd, 5th, 7th, 10th and 12th of every twelve.
  const black = [1, 4, 6, 9, 11].includes(i % 12);
  return { key: i + 1, black, left: mmX(placeMm(hz * 2 ** (1 / 24))), right: mmX(placeMm(hz * 2 ** (-1 / 24))) };
});

function PianoKeys({ tones }: { tones: ToneFigures[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g>
      <text x={VIEW.left} y={KEY.name} fontSize={11} className="fill-current">
        {t("experiments.cochlea.play.keys")}
      </text>
      {PIANO.map(({ key, black, left, right }) => {
        const lit = tones.findIndex((tone) => tone.key === key);
        const foot = black && lit < 0 ? KEY.black : KEY.foot;
        return (
          <g key={key}>
            <rect
              x={left}
              y={KEY.top}
              width={right - left}
              height={KEY.foot - KEY.top}
              fill="var(--bg-surface)"
              stroke="currentColor"
              strokeWidth={0.5}
            />
            {(black || lit >= 0) && (
              <rect
                x={left}
                y={KEY.top}
                width={right - left}
                height={foot - KEY.top}
                fill={lit >= 0 ? hue(HUES[lit]) : "currentColor"}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Millimetres from the window, and what stands at the two ends. */
function MembraneAxis() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current">
      <line x1={VIEW.left} y1={AXIS.y} x2={VIEW.right} y2={AXIS.y} stroke="currentColor" />
      {[0, 10, 20, 30].map((mm) => (
        <g key={mm}>
          <line x1={mmX(mm)} y1={AXIS.y} x2={mmX(mm)} y2={AXIS.y + 4} stroke="currentColor" />
          <text x={mmX(mm)} y={AXIS.numbers} textAnchor={mm === 0 ? "start" : "middle"}>
            {`${formatNumber(mm, 0, locale)} mm`}
          </text>
        </g>
      ))}
      <text x={VIEW.left} y={AXIS.ends}>
        {t("experiments.cochlea.play.window")}
      </text>
      <text x={VIEW.right} y={AXIS.ends} textAnchor="end">
        {t("experiments.cochlea.play.tip")}
      </text>
    </g>
  );
}

/** The membrane unrolled: the wave on it, its hair cells, and the piano's keys at their places. */
export function CochleaView({
  shown,
  amplifier,
  running,
}: {
  shown: CochleaFigures;
  amplifier: boolean;
  running: boolean;
}) {
  const { t } = useTranslation();
  const { waves, scale } = useWaves(shown, amplifier);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.cochlea.view_membrane")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Envelopes waves={waves} scale={scale} />
      <MovingLine waves={waves} scale={scale} running={running} />
      <HairCells waves={waves} />
      <PianoKeys tones={shown.tones} />
      <MembraneAxis />
      {shown.tones.map((tone, index) => (
        <ToneMark key={HUES[index]} tone={tone} index={index} />
      ))}
    </svg>
  );
}

/** The coil: two and three quarter turns from the window, outside right, to the tip. */
const COIL = { width: 300, height: 212, x: 122, y: 106, outer: 90, inner: 18, turns: 2.75, steps: 600 } as const;

/** The coil's places, evenly turned, each with the way to it from the window as a share of the whole. */
const PLACES = (() => {
  const places = Array.from({ length: COIL.steps + 1 }, (_, i) => {
    const share = i / COIL.steps;
    const angle = 2 * Math.PI * COIL.turns * share;
    const r = COIL.outer - (COIL.outer - COIL.inner) * share;
    return { x: COIL.x + r * Math.cos(angle), y: COIL.y - r * Math.sin(angle), angle, way: 0 };
  });
  for (let i = 1; i < places.length; i++) {
    const [last, here] = [places[i - 1], places[i]];
    here.way = last.way + Math.hypot(here.x - last.x, here.y - last.y);
  }
  return places;
})();
const COIL_LINE = PLACES.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** From 20,000 Hz down, an octave a stroke. */
const OCTAVES = Array.from({ length: 10 }, (_, i) => 20_000 / 2 ** i);

function onCoil(hz: number) {
  const way = (placeMm(hz) / LENGTH_MM) * PLACES[COIL.steps].way;
  return PLACES.find((place) => place.way >= way) ?? PLACES[COIL.steps];
}

/** The same membrane rolled up as it lies in the ear, a stroke an octave, and the tones' places. */
export function SpiralView({ tones }: { tones: ToneFigures[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${COIL.width} ${COIL.height}`}
      role="img"
      aria-label={t("experiments.cochlea.view_coil")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline points={COIL_LINE} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={10} />
      {OCTAVES.map((hz) => {
        const { x, y, angle } = onCoil(hz);
        const [dx, dy] = [6 * Math.cos(angle), -6 * Math.sin(angle)];
        return (
          <line key={hz} x1={x - dx} y1={y - dy} x2={x + dx} y2={y + dy} stroke="currentColor" strokeWidth={1.5} />
        );
      })}
      {tones.map((tone, index) => {
        const { x, y } = onCoil(tone.hz);
        return <circle key={HUES[index]} cx={x} cy={y} r={6} fill={hue(HUES[index])} />;
      })}
      <text x={COIL.x + COIL.outer - 12} y={COIL.y + 20} fontSize={11} className="fill-current">
        {t("experiments.cochlea.play.window_short")}
      </text>
    </svg>
  );
}

/** The trick: one filter's width over the pitch, in semitones above and in millimetres below. */
const CHART = { width: 420, height: 292, left: 34, right: 400, hz: [100, 10_000] } as const;
const PANELS = [
  { key: "semitones", top: 30, foot: 126, most: 7, ticks: [0, 2, 4, 6] },
  { key: "millimetres", top: 170, foot: 266, most: 1.2, ticks: [0, 0.5, 1] },
] as const;
const PLACES_DRAWN = 80;

const chartX = (hz: number) =>
  CHART.left + (Math.log(hz / CHART.hz[0]) / Math.log(CHART.hz[1] / CHART.hz[0])) * (CHART.right - CHART.left);

/** The filter round `hz` in semitones, from its lower edge to its upper. */
const erbSemitones = (hz: number) => 12 * Math.log2((hz + erbHz(hz) / 2) / (hz - erbHz(hz) / 2));

export function FilterChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const pitches = Array.from(
    { length: PLACES_DRAWN + 1 },
    (_, i) => CHART.hz[0] * (CHART.hz[1] / CHART.hz[0]) ** (i / PLACES_DRAWN),
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cochlea.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PANELS.map(({ key, top, foot, most, ticks }, index) => {
        const y = (value: number) => foot - (value / most) * (foot - top);
        const width = key === "semitones" ? erbSemitones : erbMm;
        return (
          <g key={key} fontSize={11}>
            <text x={CHART.left} y={top - 12} className="fill-current">
              {t(`experiments.cochlea.sweet.${key}`)}
            </text>
            <path
              d={`M${CHART.left},${top}V${foot}H${CHART.right}`}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.6}
            />
            {ticks.map((value) => (
              <g key={value}>
                <line x1={CHART.left - 4} y1={y(value)} x2={CHART.left} y2={y(value)} stroke="currentColor" />
                <text x={CHART.left - 7} y={y(value) + 4} textAnchor="end" className="fill-current">
                  {formatNumber(value, key === "semitones" || value === 0 ? 0 : 1, locale)}
                </text>
              </g>
            ))}
            {[100, 1000, 10_000].map((hz) => (
              <g key={hz}>
                <line x1={chartX(hz)} y1={foot} x2={chartX(hz)} y2={foot + 4} stroke="currentColor" />
                <text
                  x={chartX(hz)}
                  y={foot + 16}
                  textAnchor={hz === 100 ? "start" : hz === 1000 ? "middle" : "end"}
                  className="fill-current"
                >
                  {`${formatNumber(hz, 0, locale)} Hz`}
                </text>
              </g>
            ))}
            <polyline
              points={pitches.map((hz) => `${chartX(hz).toFixed(1)},${y(width(hz)).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(HUES[index])}
              strokeWidth={2.4}
            />
          </g>
        );
      })}
    </svg>
  );
}
