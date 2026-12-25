/**
 * The drawings of the page of music as a groove: `LensView`, `SectionView`, `SwingChart`, `TrickView`.
 *
 * Apart from `vinyl-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `vinyl-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/vinyl.ts`), and lens and section are to scale.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FREQS_HZ,
  TIP_UM,
  WIDTH_UM,
  figures,
  readUm,
  swingUm,
  tightestUm,
  type GrooveFigures,
  type Sides,
  type Tone,
} from "./simulate/vinyl";
import { STAGE, VIEW_FRAME } from "./stage";

const LEFT_HUE = 1;
const RIGHT_HUE = 2;
const NEEDLE_HUE = 4;

/** The lens in its own units, between two strips of words; and what stands on its scale's bar, µm, per width, mm. */
const LENS = { width: 560, height: 340, top: 28, bottom: 312, needle: 280, middle: 170 };
const BARS_UM: Record<number, number> = { 0.2: 50, 1: 200, 5: 1000 };
/** A wave shorter than this, in the drawing's units, is no longer drawn. */
const FINE = 4;

/** Whether the lens shows this wave at all. */
const tooFine = (waveUm: number, lensMm: number) => (waveUm * LENS.width) / (lensMm * 1000) < FINE;

/** How far each wall stands from its rest, µm outwards, `at` waves from a crest. */
function wallsUm(swing: number, sides: Sides, at: number): [number, number] {
  const right = swing * Math.cos(2 * Math.PI * at);
  return [{ same: right, right: 0, opposed: -right }[sides], right];
}

/** The groove's edges on the disc's surface, µm outwards from its middle; where they would cross, it is shut. */
function edgesUm(swing: number, sides: Sides, at: number): [number, number] {
  const [left, right] = wallsUm(swing, sides, at);
  const inner = -WIDTH_UM / 2 + Math.SQRT2 * left;
  const outer = WIDTH_UM / 2 + Math.SQRT2 * right;
  const middle = (inner + outer) / 2;
  return outer < inner ? [middle, middle] : [inner, outer];
}

/** The lens's lines for one tone, as wide as the lens and a wave to either side: they are drawn once and only slid. */
function linesOf(tone: Tone, shown: GrooveFigures, lensMm: number) {
  const scale = LENS.width / (lensMm * 1000);
  const fine = tooFine(shown.wave_um, lensMm);
  const wave = fine ? LENS.width : shown.wave_um * scale;
  const swing = fine ? 0 : shown.swing_um;
  const steps = Math.round(Math.min(400, Math.max(32, wave / 5)));
  const waves = Math.ceil(LENS.needle / wave) + 2;
  const one = Array.from({ length: steps }, (_, i) => {
    const [inner, outer] = edgesUm(swing, tone.sides, i / steps);
    const [left, right] = fine ? [0, 0] : readUm(shown.wave_um, swing, tone.sides, i / steps);
    return { inner, outer, bottom: (inner + outer) / 2, needle: (left + right) / Math.SQRT2 };
  });
  const line = (key: "inner" | "outer" | "bottom" | "needle") =>
    Array.from({ length: 2 * waves * steps + 1 }, (_, i) => {
      const x = LENS.needle + (i / steps - waves) * wave;
      return `${x.toFixed(1)},${(-one[i % steps][key] * scale).toFixed(2)}`;
    });
  const between = (a: string[], b: string[]) => `M${a.join(" L")} L${[...b].reverse().join(" L")} Z`;
  const [inner, outer, bottom] = [line("inner"), line("outer"), line("bottom")];
  return {
    scale,
    wave,
    left: between(inner, bottom),
    right: between(outer, bottom),
    bottom: bottom.join(" "),
    needle: line("needle").join(" "),
  };
}

/**
 * The record from above, under a lens 0.2, 1 or 5 mm wide, to scale: the groove's two walls between the plain land, the
 * neighbouring turns drawn where they come closest, the needle's ball as wide as it is where it touches, and its middle's
 * way as a dashed line. `phase` is how many waves have passed.
 */
export function LensView({
  tone,
  shown,
  lensMm,
  phase,
  slowed,
}: {
  tone: Tone;
  shown: GrooveFigures;
  lensMm: number;
  phase: number;
  /** How many times slower than on the record the groove slides here. */
  slowed: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId().replace(/:/g, "");
  const p = (key: string, values?: Record<string, string>) => t(`experiments.vinyl.play.${key}`, values);
  const lines = useMemo(() => linesOf(tone, shown, lensMm), [tone, shown, lensMm]);
  const { width, height, top, bottom, needle, middle } = LENS;
  const { scale, wave } = lines;
  const [left, right] = readUm(shown.wave_um, shown.swing_um, tone.sides, -phase);
  const turns = Math.ceil((middle - top) / (shown.spacing_um * scale)) + 1;
  const bar = BARS_UM[lensMm] ?? lensMm * 200;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.vinyl.view_lens")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-lens`}>
          <rect x={0} y={top} width={width} height={bottom - top} />
        </clipPath>
        <g id={`${id}-groove`}>
          <path d={lines.left} fill={hue(LEFT_HUE)} />
          <path d={lines.right} fill={hue(RIGHT_HUE)} />
          <polyline points={lines.bottom} fill="none" stroke="var(--bg-surface-2)" strokeWidth={1} />
        </g>
      </defs>
      <text x={8} y={19} fontSize={14} className="fill-current">
        {p("to_rim")}
      </text>
      <text x={width - 8} y={19} fontSize={14} textAnchor="end" className="fill-current">
        {tooFine(shown.wave_um, lensMm) ? p("too_fine") : p("slowed", { n: formatNumber(slowed, 0, locale) })}
      </text>
      <g clipPath={`url(#${id}-lens)`}>
        <g transform={`translate(${((phase % 1) * wave).toFixed(2)},${middle})`}>
          {Array.from({ length: 2 * turns + 1 }, (_, i) => i - turns).map((turn) => (
            <use
              key={turn}
              href={`#${id}-groove`}
              x={tone.sides !== "opposed" && turn % 2 !== 0 ? wave / 2 : 0}
              y={-turn * shown.spacing_um * scale}
              opacity={turn === 0 ? 1 : 0.45}
            />
          ))}
          <polyline points={lines.needle} fill="none" stroke="var(--bg-surface-2)" strokeWidth={4} />
          <polyline points={lines.needle} fill="none" stroke={hue(NEEDLE_HUE)} strokeWidth={2} strokeDasharray="7 5" />
        </g>
        <circle
          cx={needle}
          cy={middle - ((left + right) / Math.SQRT2) * scale}
          r={(TIP_UM / Math.SQRT2) * scale}
          fill={hue(NEEDLE_HUE)}
          fillOpacity={0.55}
          stroke="currentColor"
          strokeWidth={1.4}
        />
        <path
          d={`M${needle},${top + 11} l-7,-11 h14 Z M${needle},${bottom - 11} l-7,11 h14 Z`}
          className="fill-current"
        />
      </g>
      <path d={`M0,${top} H${width} M0,${bottom} H${width}`} stroke="currentColor" strokeOpacity={0.4} />
      <text x={8} y={height - 9} fontSize={14} className="fill-current">
        {p("to_middle")}
      </text>
      <path
        d={`M${width - 8 - bar * scale},${height - 14} H${width - 8} m0,-5 v10 m${-bar * scale},-10 v10`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={width - 16 - bar * scale} y={height - 9} fontSize={14} textAnchor="end" className="fill-current">
        {`${formatNumber(bar / 1000, bar < 100 ? 2 : bar < 1000 ? 1 : 0, locale)} mm`}
      </text>
    </svg>
  );
}

/** The cut across the groove in its own units: under a strip of words, the disc's surface at two fifths. */
const CUT = { width: 320, height: 212, top: 22, surface: 102, middle: 160 };

/** How many µm the cut is wide, so that the whole of the groove's and the needle's way stays in it. */
function cutUm(shown: GrooveFigures): number {
  const [aside, up] = [shown.sideways_um, shown.upright_um];
  return Math.max(120, WIDTH_UM + 16 + 2 * (aside + up), (32 + up) / 0.34, (18.5 + up) / 0.248);
}

/**
 * The cut across the groove at the needle, to scale: the inner wall carries the left channel, the outer one the right;
 * both alike push the ball sideways, opposed up and down.
 */
export function SectionView({ tone, shown, phase }: { tone: Tone; shown: GrooveFigures; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId().replace(/:/g, "");
  const p = (key: string) => t(`experiments.vinyl.play.${key}`);
  const { width, height, top, surface, middle } = CUT;
  const scale = width / cutUm(shown);
  const [inner, outer] = edgesUm(shown.swing_um, tone.sides, -phase).map((um) => middle + um * scale);
  const bottom = `${(inner + outer) / 2},${surface + (outer - inner) / 2}`;
  const [left, right] = readUm(shown.wave_um, shown.swing_um, tone.sides, -phase);
  const r = TIP_UM * scale;
  const x = middle + ((left + right) / Math.SQRT2) * scale;
  // At rest the ball's middle stands √2 radii over the groove's bottom, which lies half its width deep.
  const y = surface - (Math.SQRT2 * TIP_UM - WIDTH_UM / 2 + (left - right) / Math.SQRT2) * scale;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.vinyl.view_section")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-cut`}>
          <rect x={0} y={top} width={width} height={height - top} />
        </clipPath>
      </defs>
      <rect x={8} y={6} width={9} height={9} fill={hue(LEFT_HUE)} />
      <text x={21} y={15} fontSize={11.5} className="fill-current">
        {p("wall_left")}
      </text>
      <rect x={width - 17} y={6} width={9} height={9} fill={hue(RIGHT_HUE)} />
      <text x={width - 21} y={15} fontSize={11.5} textAnchor="end" className="fill-current">
        {p("wall_right")}
      </text>
      <g clipPath={`url(#${id}-cut)`}>
        <path
          d={`M0,${surface} H${inner} L${bottom} L${outer},${surface} H${width} V${height} H0 Z`}
          className="fill-current"
          fillOpacity={0.25}
        />
        <path
          d={`M${x - 0.7 * r},${y - 0.7 * r} L${x - 1.1 * r},${top} H${x + 1.1 * r} L${x + 0.7 * r},${y - 0.7 * r} Z`}
          fill={hue(NEEDLE_HUE)}
          fillOpacity={0.3}
        />
        <circle cx={x} cy={y} r={r} fill={hue(NEEDLE_HUE)} fillOpacity={0.55} stroke="currentColor" />
        <path d={`M${inner},${surface} L${bottom}`} fill="none" stroke={hue(LEFT_HUE)} strokeWidth={4} />
        <path d={`M${outer},${surface} L${bottom}`} fill="none" stroke={hue(RIGHT_HUE)} strokeWidth={4} />
      </g>
    </svg>
  );
}

/** The chart's frame in its own units, under three lines of legend; its swings, µm, by powers of ten. */
const CHART = { width: 320, height: 232, left: 40, right: 310, top: 62, base: 200, low: -2, high: 3.4 };

/**
 * How far a wall swings, over the tone's pitch, at the reader's loudness: with the recording curve, without it, and the
 * most the needle can still follow at the reader's place on the side. The dot is the reader's tone.
 */
export function SwingChart({ tone, shown }: { tone: Tone; shown: GrooveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId().replace(/:/g, "");
  const c = (key: string) => t(`experiments.vinyl.chart.${key}`);
  const [lowest, highest] = FREQS_HZ;
  const x = (hz: number) =>
    CHART.left + (Math.log(hz / lowest) / Math.log(highest / lowest)) * (CHART.right - CHART.left);
  const y = (um: number) =>
    CHART.base - ((Math.log10(um) - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  const line = (um: (hz: number) => number) =>
    Array.from({ length: 91 }, (_, i) => lowest * (highest / lowest) ** (i / 90))
      .map((hz) => `${x(hz).toFixed(1)},${y(um(hz)).toFixed(1)}`)
      .join(" ");
  const wave = (hz: number) => (shown.speed_m_s / hz) * 1e6;
  const lines = [
    {
      key: "curve",
      dash: undefined,
      tone: hue(RIGHT_HUE),
      um: (hz: number) => swingUm({ ...tone, freq_hz: hz, curve: true }),
    },
    {
      key: "flat",
      dash: "7 4",
      tone: hue(LEFT_HUE),
      um: (hz: number) => swingUm({ ...tone, freq_hz: hz, curve: false }),
    },
    // The swing whose tightest curve is the ball's: the same rule, solved for the swing.
    { key: "limit", dash: "2 3", tone: hue(NEEDLE_HUE), um: (hz: number) => tightestUm(wave(hz), TIP_UM) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.vinyl.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}-plot`}>
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
        </clipPath>
      </defs>
      {lines.map(({ key, dash, tone: stroke, um }, i) => (
        <g key={key}>
          <line
            x1={10}
            y1={11 + 13 * i}
            x2={34}
            y2={11 + 13 * i}
            stroke={stroke}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={40} y={14 + 13 * i} fontSize={9.5} className="fill-current">
            {c(key)}
          </text>
          <g clipPath={`url(#${id}-plot)`}>
            <polyline points={line(um)} fill="none" stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
          </g>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0.01, 0.1, 1, 10, 100, 1000].map((um, i) => (
        <text key={um} x={CHART.left - 4} y={y(um) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(um, Math.max(0, 2 - i), locale)}
        </text>
      ))}
      {[20, 100, 1000, 10000].map((hz) => (
        <text key={hz} x={x(hz)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={6} y={CHART.top - 7} fontSize={9} className="fill-current">
        {c("axis_swing")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_freq")}
      </text>
      <circle cx={x(tone.freq_hz)} cy={y(shown.swing_um)} r={5} className="fill-current" />
    </svg>
  );
}

/** The trick's bars in their own units: a minute's length, a row's height, the first row. */
const TRICK = { width: 320, height: 186, left: 10, minute: 8.4, row: 48, top: 58 };

/** How many minutes a side lasts that is full of one tone, without the recording curve and with it: a bass note, one two
 *  octaves higher, and 1000 Hz, where the curve changes nothing. */
export function TrickView({ start }: { start: Tone }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, minute, row, top } = TRICK;
  const kinds = [
    { curve: false, key: "flat", tone: hue(LEFT_HUE) },
    { curve: true, key: "curve", tone: hue(RIGHT_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.vinyl.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {kinds.map(({ key, tone }, i) => (
        <g key={key}>
          <rect x={left} y={8 + 15 * i} width={10} height={10} fill={tone} />
          <text x={left + 16} y={17 + 15 * i} fontSize={10.5} className="fill-current">
            {t(`experiments.vinyl.trick.${key}`)}
          </text>
        </g>
      ))}
      {[50, 200, 1000].map((hz, i) => (
        <g key={hz}>
          <text x={left} y={top + i * row - 4} fontSize={10.5} className="fill-current">
            {`${formatNumber(hz, 0, locale)} Hz`}
          </text>
          {kinds.map(({ curve, key, tone }, k) => {
            const { minutes } = figures({ ...start, freq_hz: hz, curve });
            const y = top + i * row + 14 * k;
            return (
              <g key={key}>
                <rect x={left} y={y} width={minutes * minute} height={12} fill={tone} />
                <text x={left + minutes * minute + 5} y={y + 10} fontSize={10.5} className="fill-current">
                  {`${formatNumber(minutes, 0, locale)} min`}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
