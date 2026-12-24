/**
 * The drawings of light from a crystal: `BoardView` (the five diodes and, under them, the hill in the
 * crystal of the one looked at), `LineChart` (voltage over frequency, and the line that gives Planck's
 * constant) and `WarmthView` (what the battery and what the warmth gave to a quantum of light).
 *
 * Apart from `led-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `led-sections.tsx` the text below it, and this file the drawings. Every number
 * drawn is the port's (`simulate/led.ts`); how fast and how many electrons run is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen } from "./simulate/colour";
import { BOARD, FOUR, GLOW_MA, type Diode, type DiodeFigures, type LedFigures, type Setup } from "./simulate/led";
import { frequencyThz, quantumEv } from "./simulate/photoeffect";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

const WARM_HUE = 3;
/** Beyond these wavelengths, nm, the eye sees next to nothing: such light is drawn in the ink, dashed. */
const SEEN_NM = [390, 750] as const;
/** Letters over a line: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

export const isSeen = (nm: number) => nm >= SEEN_NM[0] && nm <= SEEN_NM[1];
const inkOf = (nm: number) => (isSeen(nm) ? css(onScreen(laserColour(nm))) : "currentColor");

// ── the board and the hill ───────────────────────────────────────────────────

/** The scene in its own units: the lamps' row, then the crystal, its two flat ends and the slope between, and the
 *  height of an electronvolt. */
const SCENE = { width: 480, height: 330, first: 48, apart: 96, lampY: 34, lampR: 14 };
const CRYSTAL = { left: 16, slope: 190, top: 290, right: 464, y: 126, ev: 30 };
/** Where the electrons fall, one behind the other, and the parts of an electron's round. */
const FALLS_AT = [330, 372, 351] as const;
const [ARRIVES, FALLEN] = [0.55, 0.68];
/** At most so many electrons are drawn under way, and so much of the full current, mA, lights a lamp in full. */
const MOST_DRAWN = 6;
const FULL_MA = 10;

/** How far down the slope lies at `x`, from 1 at its foot to 0 on top. */
function slopeAt(x: number): number {
  const part = Math.min(1, Math.max(0, (x - CRYSTAL.slope) / (CRYSTAL.top - CRYSTAL.slope)));
  return 1 - part * part * (3 - 2 * part);
}

/** An edge of the gap as a line: `down` below the top edge. */
function edgeLine(hill: number, down: number): string {
  const { left, slope, top, right, y } = CRYSTAL;
  const xs = [left, ...Array.from({ length: 21 }, (_, k) => slope + (k / 20) * (top - slope)), right];
  return xs.map((x) => `${x.toFixed(1)},${(y + down + hill * slopeAt(x)).toFixed(1)}`).join(" ");
}

/** How bright a lamp is drawn, 0 to 1: by the logarithm of its current, as an eye judges. */
function brightness(diode: DiodeFigures): number {
  if (!diode.lit) return 0;
  return Math.min(1, 0.35 + 0.65 * Math.max(0, Math.log10(diode.current_ma / GLOW_MA) / Math.log10(FULL_MA / GLOW_MA)));
}

/** How many electrons are drawn under way: none while the diode is dark, one more for every threefold current. */
function drawn(diode: DiodeFigures): number {
  if (!diode.lit) return 0;
  const more = Math.floor(2 * Math.log10(diode.current_ma / GLOW_MA));
  return Math.min(MOST_DRAWN, 1 + Math.max(0, more));
}

/** The five lamps, each with its name and its wavelength, a frame round the one looked at. */
function Lamps({ diodes, chosen }: { diodes: DiodeFigures[]; chosen: Diode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { first, apart, lampY, lampR } = SCENE;
  return (
    <g>
      {diodes.map((diode, k) => {
        const x = first + k * apart;
        const ink = inkOf(diode.wavelength_nm);
        const bright = brightness(diode);
        const dashes = isSeen(diode.wavelength_nm) ? undefined : "3 3";
        return (
          <g key={diode.diode}>
            {diode.diode === chosen && (
              <rect
                x={x - 45}
                y={5}
                width={90}
                height={87}
                rx={6}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
              />
            )}
            {bright > 0 && (
              <circle
                cx={x}
                cy={lampY}
                r={lampR + 10}
                fill={ink}
                fillOpacity={dashes ? 0 : 0.4 * bright}
                stroke={dashes ? ink : "none"}
                strokeDasharray={dashes}
              />
            )}
            <circle cx={x} cy={lampY} r={lampR} className="fill-surface" />
            <circle cx={x} cy={lampY} r={lampR} fill={ink} fillOpacity={dashes ? 0 : 0.12 + 0.88 * bright} />
            <circle cx={x} cy={lampY} r={lampR} fill="none" stroke="currentColor" strokeWidth={1.6} />
            <g fontSize={13} textAnchor="middle" className="fill-current">
              <text x={x} y={68}>
                {t(`experiments.led.names.${diode.diode}`)}
              </text>
              <text x={x} y={84}>{`${formatNumber(diode.wavelength_nm, 0, locale)} nm`}</text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** One electron under way, `at` of its round: over the hill, down into a hole, and off as light. */
function Electron({
  at,
  falls,
  hill,
  gap,
  ink,
}: {
  at: number;
  falls: number;
  hill: number;
  gap: number;
  ink: string;
}) {
  const { y } = CRYSTAL;
  if (at < FALLEN) {
    const x = 60 + (falls - 60) * Math.min(1, at / ARRIVES);
    const down = gap * Math.max(0, (at - ARRIVES) / (FALLEN - ARRIVES));
    return <circle cx={x} cy={y - 6 + hill * slopeAt(x) + down} r={4.5} className="fill-current" />;
  }
  const part = (at - FALLEN) / (1 - FALLEN);
  const x = falls + 12 + part * (CRYSTAL.right - 40 - falls - 12);
  const wave = Array.from(
    { length: 25 },
    (_, k) => `${(x + k * 1.4).toFixed(1)},${(5 * Math.sin(k * 0.9)).toFixed(1)}`,
  );
  return (
    <polyline
      points={wave.join(" ")}
      transform={`translate(0 ${y + gap / 2})`}
      fill="none"
      stroke={ink}
      strokeWidth={2.4}
      strokeDasharray={ink === "currentColor" ? "4 3" : undefined}
    />
  );
}

/**
 * The five diodes in a row, the reddest first, and under them the crystal of the one looked at: electrons
 * at the upper edge of its gap, holes at the lower, and between left and right the hill that the voltage
 * takes down. Whoever gets over it falls into a hole and gives off light. `round` counts the rounds.
 */
export function BoardView({ shown, chosen, round }: { shown: LedFigures; chosen: Diode; round: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.led.scene.${key}`, o);
  const diode = shown.diodes.find((d) => d.diode === chosen) ?? shown.diodes[0];
  const { left, right, y, ev } = CRYSTAL;
  const hill = diode.hill_ev * ev;
  const gap = diode.gap_ev * ev;
  const count = drawn(diode);
  const low = y + hill;
  const volts = (value: number) => formatNumber(value, 2, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.led.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lamps diodes={shown.diodes} chosen={chosen} />
      {[0, gap].map((down) => (
        <polyline
          key={down === 0 ? "upper" : "lower"}
          points={edgeLine(hill, down)}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      <line x1={right - 14} x2={left} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 4" />
      {[60, 82, 104, 126, 148, 170].map((x) => (
        <circle key={x} cx={x} cy={low - 6} r={4.5} className="fill-current" fillOpacity={0.45} />
      ))}
      {[310, 330, 351, 372, 393, 414].map((x) => (
        <circle key={x} cx={x} cy={y + gap + 7} r={4.5} fill="none" stroke="currentColor" strokeWidth={1.4} />
      ))}
      {Array.from({ length: count }, (_, k) => (
        <Electron
          key={k}
          at={(round + k / count) % 1}
          falls={FALLS_AT[k % FALLS_AT.length]}
          hill={hill}
          gap={gap}
          ink={inkOf(diode.wavelength_nm)}
        />
      ))}
      <path
        d={`M32,${low + 3} V${low + gap - 3} M28,${low + 9} L32,${low + 3} L36,${low + 9} M28,${low + gap - 9} L32,${low + gap - 3} L36,${low + gap - 9}`}
        fill="none"
        stroke="currentColor"
      />
      <g fontSize={13} className="fill-current">
        <text x={42} y={low + gap / 2 + 4}>
          {w("gap", { ev: volts(diode.gap_ev) })}
        </text>
        <text x={right} y={112} textAnchor="end" {...RIM}>
          {w("hill", { ev: volts(diode.hill_ev) })}
        </text>
        <text x={left} y={low - 17} {...RIM}>
          {w("electrons")}
        </text>
        <text x={right} y={y + gap + 28} textAnchor="end">
          {w("holes")}
        </text>
      </g>
    </svg>
  );
}

// ── the line that gives Planck's constant ────────────────────────────────────

/** The chart in its own units, from 280 to 780 THz and from naught to 3.4 V. */
const CHART = { width: 440, height: 306, left: 36, right: 424, top: 22, base: 220, from: 280, to: 780, most: 3.4 };

const acrossOf = (thz: number) =>
  CHART.left + ((thz - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);
const heightOf = (v: number) => CHART.base - (v / CHART.most) * (CHART.base - CHART.top);

/** The words under the chart: a stroke or a dot, and what it is. */
function Key({ lines }: { lines: { key: string; dash?: string; faint?: boolean; dot?: boolean }[] }) {
  const { t } = useTranslation();
  return (
    <g fontSize={11} className="fill-current">
      {lines.map(({ key, dash, faint, dot }, k) => {
        const y = 262 + k * 16;
        return (
          <g key={key}>
            {dot ? (
              <circle cx={24} cy={y - 4} r={4} fill="none" stroke="currentColor" />
            ) : (
              <line
                x1={12}
                x2={36}
                y1={y - 4}
                y2={y - 4}
                stroke="currentColor"
                strokeWidth={faint ? 1.2 : 2}
                strokeDasharray={dash}
              />
            )}
            <text x={44} y={y}>
              {t(`experiments.led.chart.${key}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The voltage at which each of the four lights, over its light's frequency; the straight line through them,
 * whose slope is Planck's constant; and dashed the voltage a quantum's whole energy would take. What stands
 * between a dot and the dashes is missing.
 */
export function LineChart({ shown, setup }: { shown: LedFigures; setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.led.chart.${key}`, o);
  const { left, right, base, top, from, to } = CHART;
  // A line by least squares goes through the dots' mean, so its foot gives its slope.
  const mean = (values: readonly number[]) => values.reduce((all, v) => all + v, 0) / values.length;
  const slope = (mean(shown.volts) - shown.foot_v) / mean(FOUR.map((name) => frequencyThz(BOARD[name][0])));
  const line = (thz: number) => shown.foot_v + slope * thz;
  /** The volts one quantum of this frequency is worth: `h·f/e`. */
  const whole = (thz: number) => quantumEv(frequencyThz(1) / thz);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.led.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={left}
        y1={heightOf(whole(from))}
        x2={right}
        y2={heightOf(whole(to))}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <line
        x1={left}
        y1={heightOf(line(from))}
        x2={right}
        y2={heightOf(line(to))}
        stroke="currentColor"
        strokeWidth={2.2}
      />
      {FOUR.map((name, k) => {
        const [nm] = BOARD[name];
        const thz = frequencyThz(nm);
        const x = acrossOf(thz);
        const here = name === setup.diode;
        return (
          <g key={name}>
            <line
              x1={x}
              x2={x}
              y1={heightOf(whole(thz))}
              y2={heightOf(shown.volts[k])}
              stroke="currentColor"
              strokeOpacity={0.5}
            />
            <circle cx={x} cy={heightOf(shown.volts[k])} r={here ? 7 : 5} className="fill-surface" />
            <circle
              cx={x}
              cy={heightOf(shown.volts[k])}
              r={here ? 7 : 5}
              fill={inkOf(nm)}
              fillOpacity={isSeen(nm) ? 1 : 0.25}
              stroke="currentColor"
              strokeWidth={here ? 2.4 : 1.2}
            />
          </g>
        );
      })}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={right} y={base + 27} textAnchor="end">
          {c("along")}
        </text>
        {[0, 1, 2, 3].map((v) => (
          <text key={v} x={left - 5} y={heightOf(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {[300, 400, 500, 600, 700].map((thz) => (
          <text key={thz} x={acrossOf(thz)} y={base + 14} textAnchor="middle">
            {formatNumber(thz, 0, locale)}
          </text>
        ))}
        <text x={right - 4} y={base - 12} textAnchor="end" fontSize={13}>
          {c("slope", { h: formatNumber(shown.line_h, 2, locale) })}
        </text>
      </g>
      <Key lines={[{ key: "dots", dot: true }, { key: "line" }, { key: "whole", dash: "5 4", faint: true }]} />
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

const WARMTH = { width: 400, height: 218, left: 12, bar: 18, first: 26, apart: 42, ev: 138 };

/** One quantum of each of the four real diodes: what the battery gave to it, and what the crystal's warmth. */
export function WarmthView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.led.warmth.${key}`, o);
  const { left, bar, first, apart, ev } = WARMTH;
  const n = (value: number) => formatNumber(value, 2, locale);
  return (
    <svg
      viewBox={`0 0 ${WARMTH.width} ${WARMTH.height}`}
      role="img"
      aria-label={t("experiments.led.view_warmth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {FOUR.map((name, k) => {
        const [nm, volts] = BOARD[name];
        const whole = quantumEv(nm);
        const y = first + k * apart;
        return (
          <g key={name}>
            <text x={left} y={y - 6} fontSize={12} className="fill-current">
              {w("parts", {
                name: t(`experiments.led.names.${name}`),
                whole: n(whole),
                battery: n(volts),
                warmth: n(whole - volts),
              })}
            </text>
            <rect x={left} y={y} width={volts * ev} height={bar} fill="currentColor" fillOpacity={0.45} />
            <rect x={left + volts * ev} y={y} width={(whole - volts) * ev} height={bar} fill={hue(WARM_HUE)} />
          </g>
        );
      })}
      <g fontSize={12} className="fill-current">
        <rect x={left} y={WARMTH.height - 20} width={12} height={12} fillOpacity={0.45} />
        <text x={left + 18} y={WARMTH.height - 10}>
          {w("battery")}
        </text>
        <rect x={left + 190} y={WARMTH.height - 20} width={12} height={12} fill={hue(WARM_HUE)} />
        <text x={left + 208} y={WARMTH.height - 10}>
          {w("warmth")}
        </text>
      </g>
    </svg>
  );
}
