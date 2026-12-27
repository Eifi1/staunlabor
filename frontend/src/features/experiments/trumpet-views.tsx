/**
 * The drawings of the trumpet's page: `HornView`, `TuneChart`, `RowsChart`.
 *
 * Apart from `trumpet-page.tsx` (the size limits): the page holds the state and the play, `trumpet-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/trumpet.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HOME_HZ,
  LONGEST_EXTRA_M,
  LONG_M,
  figures,
  radiusM,
  resonancesHz,
  type Build,
  type Horn,
  type Played,
  type TrumpetFigures,
  type Tune,
} from "./simulate/trumpet";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const TONE_HUE = 1;
const OFF_HUE = 4;

/** A note counts as off from here on, cents: a quarter tone. */
const OFF_CENTS = 50;
export const isOff = (note: Played) => Math.abs(note.off_cents) > OFF_CENTS;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The tube's drawing: its left and right edge, the tube's and the pressure's middle line, the pressure's greatest size,
 *  the tones' axis, and how many times too thick the tube is drawn. */
const SCENE = { width: 480, height: 300, left: 26, right: 470, tube: 82, wave: 170, size: 28, axis: 250 } as const;
const THICKER = 4.8;
const PER_M = (SCENE.right - SCENE.left) / (LONG_M + LONGEST_EXTRA_M);
/** The axis of the tones ends here, Hz: the tones are sought up to 1220 Hz, the last step included. */
const AXIS_HZ = 1240;
/** Half the widest text at the lips' pointer: it stays this far from the edges. */
const LABEL = 70;
/** Into how many pieces the outline is cut: the bell flares within its last tenth. */
const OUTLINE = 260;

const across = (m: number) => SCENE.left + m * PER_M;
const along = (hz: number) => SCENE.left + ((SCENE.right - SCENE.left) * hz) / AXIS_HZ;

/** A tone's name, its note and octave, as the reader's language writes them. */
export function useNoteName(): (key: number, octave: number) => string {
  const { t } = useTranslation();
  const names = t("experiments.trumpet.notes").split(",");
  return (key, octave) => `${names[key]}${octave}`;
}

/** A band around a middle line, from its half heights at places along the tube. */
function band(middle: number, points: readonly (readonly [number, number])[]): string {
  const edge = (side: 1 | -1) => points.map(([x, half]) => `${x.toFixed(1)},${(middle + side * half).toFixed(1)}`);
  return [...edge(-1), ...edge(1).reverse()].join(" ");
}

/** The tube pulled out straight and, under it, how much the pressure swings at each place. */
function Tube({ horn, wave }: { horn: Horn; wave: readonly number[] }) {
  const hue = useChartHue();
  const { build, extra_m } = horn;
  const long = LONG_M + extra_m;
  const outline = useMemo(() => {
    const tube: Horn = { build, extra_m, lips_hz: HOME_HZ };
    const points = Array.from({ length: OUTLINE + 1 }, (_, i): [number, number] => {
      const x = (long * i) / OUTLINE;
      return [across(x), radiusM(tube, x) * PER_M * THICKER];
    });
    return band(SCENE.tube, points);
  }, [build, extra_m, long]);
  const swing = wave.map((p, i): [number, number] => [across((long * i) / (wave.length - 1)), p * SCENE.size]);
  return (
    <>
      <polygon
        points={outline}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
        data-testid="tube"
      />
      <ellipse cx={SCENE.left - 9} cy={SCENE.tube - 6} rx={6} ry={5} fill={hue(TONE_HUE)} />
      <ellipse cx={SCENE.left - 9} cy={SCENE.tube + 6} rx={6} ry={5} fill={hue(TONE_HUE)} />
      <line
        x1={across(0)}
        y1={SCENE.wave}
        x2={across(long)}
        y2={SCENE.wave}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <polygon points={band(SCENE.wave, swing)} fill={hue(WAVE_HUE)} fillOpacity={0.55} />
    </>
  );
}

/** The tube's own tones on an even scale of frequencies, the sounding one marked, and where the lips are. */
function Ladder({ horn, shown }: { horn: Horn; shown: TrumpetFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lips = along(horn.lips_hz);
  const from = along(shown.from_hz ?? 0);
  return (
    <>
      <line
        x1={SCENE.left}
        y1={SCENE.axis}
        x2={SCENE.right}
        y2={SCENE.axis}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {shown.resonances_hz.map((hz, i) => {
        const sounds = i + 1 === shown.number;
        return (
          <g key={i} data-testid="own-tone" data-sounds={sounds}>
            <line
              x1={along(hz)}
              y1={226}
              x2={along(hz)}
              y2={SCENE.axis}
              stroke={sounds ? hue(TONE_HUE) : "currentColor"}
              strokeWidth={sounds ? 6 : 2}
            />
            <text
              x={along(hz)}
              y={220}
              fontSize={13}
              fontWeight={sounds ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      <rect x={from} y={254} width={along(shown.to_hz) - from} height={6} fill={hue(TONE_HUE)} fillOpacity={0.55} />
      <polygon points={`${lips},262 ${lips - 7},274 ${lips + 7},274`} fill="currentColor" />
      <text
        x={clamp(lips, LABEL, SCENE.width - LABEL)}
        y={290}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.trumpet.scene.lips", { hz: formatNumber(horn.lips_hz, 0, locale) })}
      </text>
    </>
  );
}

export function HornView({ horn, shown }: { horn: Horn; shown: TrumpetFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const named = useNoteName();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.trumpet.view_horn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={28} fontSize={18} fontWeight={700} className="fill-current">
        {t("experiments.trumpet.scene.sounds", {
          note: named(shown.key, shown.octave),
          hz: formatNumber(shown.tone_hz, 0, locale),
        })}
      </text>
      <Tube horn={horn} wave={shown.wave} />
      <Ladder horn={horn} shown={shown} />
    </svg>
  );
}

const TUNE = { width: 360, height: 210, left: 14, right: 350, top: 34, bottom: 172 } as const;
/** The chart's lowest and highest pitch, semitones from the tune's home note: the tunes run from −5 to 9. */
const SEMITONES = [-9, 13] as const;

/** One tune, note by note: what the lips aim at as a dash, what the tube gives as a dot, its number below. */
export function TuneChart({ notes, tune, now }: { notes: readonly Played[]; tune: Tune; now: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const home = HOME_HZ * (tune === "high" ? 2 : 1);
  const wide = (TUNE.right - TUNE.left) / notes.length;
  const y = (hz: number) => {
    const [low, high] = SEMITONES;
    const at = clamp(12 * Math.log2(hz / home), low, high);
    return TUNE.bottom - ((TUNE.bottom - TUNE.top) * (at - low)) / (high - low);
  };
  return (
    <svg
      viewBox={`0 0 ${TUNE.width} ${TUNE.height}`}
      role="img"
      aria-label={t("experiments.trumpet.view_tune")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={TUNE.left} y={18} fontSize={12} className="fill-current">
        {`↑ ${t("experiments.trumpet.tune.axis")}`}
      </text>
      {notes.map((note, i) => {
        const x = TUNE.left + (i + 0.5) * wide;
        const off = isOff(note);
        return (
          <g key={i} data-testid="tune-note" data-off={off}>
            {i === now && (
              <rect
                x={x - wide / 2}
                y={TUNE.top - 8}
                width={wide}
                height={TUNE.height - TUNE.top}
                fill="currentColor"
                fillOpacity={0.12}
              />
            )}
            <line
              x1={x - 9}
              y1={y(note.wanted_hz)}
              x2={x + 9}
              y2={y(note.wanted_hz)}
              stroke="currentColor"
              strokeWidth={2.5}
            />
            {off ? (
              <rect x={x - 5} y={y(note.tone_hz) - 5} width={10} height={10} fill={hue(OFF_HUE)} />
            ) : (
              <circle cx={x} cy={y(note.tone_hz)} r={5.5} fill={hue(TONE_HUE)} />
            )}
            <text x={x} y={196} fontSize={12} textAnchor="middle" className="fill-current">
              {note.number}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const ROWS = { width: 360, height: 212, left: 12, right: 350, first: 40, apart: 62 } as const;
const BUILDS: readonly Build[] = ["pipe", "bell", "whole"];

/** The own tones of the three tubes against whole steps of the finished trumpet's row. */
export function RowsChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { rows, step } = useMemo(() => {
    const tubes = BUILDS.map((build): Horn => ({ build, extra_m: 0, lips_hz: HOME_HZ }));
    return { rows: tubes.map((tube) => resonancesHz(tube)), step: figures(tubes[2]).step_hz };
  }, []);
  const x = (hz: number) => ROWS.left + ((ROWS.right - ROWS.left) * hz) / AXIS_HZ;
  const steps = rows[2].map((_, i) => i + 1);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.trumpet.view_rows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {BUILDS.map((build, row) => {
        const y = ROWS.first + row * ROWS.apart;
        return (
          <g key={build}>
            <text x={ROWS.left} y={y - 20} fontSize={13} className="fill-current">
              {t(`experiments.trumpet.trick.${build}`)}
            </text>
            {steps.map((n) => (
              <line
                key={n}
                x1={x(n * step)}
                y1={y - 12}
                x2={x(n * step)}
                y2={y + 12}
                stroke="currentColor"
                strokeOpacity={0.55}
                strokeWidth={1.5}
              />
            ))}
            {rows[row].map((hz) => (
              <circle key={hz} cx={x(hz)} cy={y} r={4.5} fill={hue(TONE_HUE)} data-testid={`row-${build}`} />
            ))}
          </g>
        );
      })}
      {steps.map((n) => (
        <text key={n} x={x(n * step)} y={196} fontSize={12} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
    </svg>
  );
}
