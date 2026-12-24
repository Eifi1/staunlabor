/**
 * The drawings of the clarinet's page: `TubesView`, `ReedChart`, `TonesView`.
 *
 * Apart from `clarinet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `clarinet-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/clarinet.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COMPARED_M,
  LONGEST_M,
  PARTIALS,
  SOUND_M_S,
  TUBES,
  closedHz,
  openHz,
  pulse,
  type ClarinetFigures,
  type Tube,
} from "./simulate/clarinet";
import { STAGE, VIEW_FRAME } from "./stage";

const PRESSED_HUE = 4;
const THINNED_HUE = 2;
const MISSING_HUE = 1;

/** The three tubes in their own units: the mouth's end, the longest tube, the first axis and the step down. */
const SCENE = { width: 560, height: 290, mouth: 74, longest: 360, first: 48, step: 92, half: 14 } as const;
/** Half a pulse's width. */
const PULSE = 17;
const reach = (metres: number) => (SCENE.longest * metres) / LONGEST_M;

/** Half the tube's drawn height at the share `at` of its length. */
const halfAt = (tube: Tube, at: number) => (tube === "cone" ? SCENE.half * at : SCENE.half);

/** One tube cut open: the flute with both ends open, the clarinet with its reed, the cone with its tip. */
function Walls({ tube, end, y, chosen }: { tube: Tube; end: number; y: number; chosen: boolean }) {
  const { mouth, half } = SCENE;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={chosen ? 4 : 2.5} strokeLinejoin="round" strokeLinecap="round">
      {tube === "cone" ? (
        <path d={`M${end},${y - half - 2} L${mouth},${y} L${end},${y + half + 2}`} />
      ) : (
        <path d={`M${mouth},${y - half - 2} H${end} M${mouth},${y + half + 2} H${end}`} />
      )}
      {/* The reed: a blade that shuts the end but for a slit. */}
      {tube === "clarinet" && <path d={`M${mouth},${y - half - 2} V${y + half - 3}`} />}
    </g>
  );
}

/** The pulse in its tube: pressed or thinned air, its sign and way under it, a ring as it comes home as it left. */
function PulseMark({ tube, laps, end, y }: { tube: Tube; laps: number; end: number; y: number }) {
  const hue = useChartHue();
  const { mouth, half } = SCENE;
  const { at, sign, cycles } = pulse(tube, laps);
  const long = end - mouth;
  const x = mouth + at * long;
  const [from, to] = [Math.max(mouth, x - PULSE), Math.min(end, x + PULSE)];
  const [a, b] = [halfAt(tube, (from - mouth) / long), halfAt(tube, (to - mouth) / long)];
  const colour = hue(sign > 0 ? PRESSED_HUE : THINNED_HUE);
  const out = Math.floor(laps) % 2 === 0;
  // In the cone the same pulse is squeezed the harder the nearer it is to the tip.
  const strength = tube === "cone" ? 1 - 0.6 * at : 0.75;
  const home = out && cycles > 0 ? Math.max(0, 1 - 4 * at) : 0;
  return (
    <g>
      <polygon
        points={`${from},${y - a} ${to},${y - b} ${to},${y + b} ${from},${y + a}`}
        fill={colour}
        fillOpacity={strength}
      />
      <text x={x - 9} y={y + half + 19} fontSize={18} fontWeight={700} textAnchor="middle" fill={colour}>
        {sign > 0 ? "+" : "−"}
      </text>
      <text x={x + 9} y={y + half + 18} fontSize={15} textAnchor="middle" fill={colour}>
        {out ? "→" : "←"}
      </text>
      {home > 0 && (
        <circle
          cx={mouth - 20}
          cy={y}
          r={12}
          fill="none"
          stroke={hue(PRESSED_HUE)}
          strokeWidth={4}
          strokeOpacity={home}
        />
      )}
    </g>
  );
}

/**
 * Flute, clarinet and cone under one another, each cut open, `seconds` after a puff of pressed air went into every one
 * at the left. The puff runs at the speed of sound, comes back from an open end upside down (thinned air) and from the
 * reed as it was. At the right each tube's lowest tone and how often its puff has come home as it left. The tube the
 * reader hears is drawn heavier.
 */
export function TubesView({ lengthM, seconds, heard }: { lengthM: number; seconds: number; heard: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.clarinet.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.clarinet.view_tubes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TUBES.map((tube, row) => {
        const metres = tube === "clarinet" ? lengthM : COMPARED_M;
        const [y, end] = [SCENE.first + row * SCENE.step, SCENE.mouth + reach(metres)];
        const laps = (seconds * SOUND_M_S) / metres;
        const hz = tube === "clarinet" ? closedHz(metres, 1) : openHz(metres, 1);
        return (
          <g key={tube}>
            <text
              x={SCENE.mouth}
              y={y - 24}
              fontSize={14}
              fontWeight={tube === heard ? 700 : 400}
              className="fill-current"
            >
              {s(tube)}
            </text>
            <PulseMark tube={tube} laps={laps} end={end} y={y} />
            <Walls tube={tube} end={end} y={y} chosen={tube === heard} />
            <text x={548} y={y + 1} fontSize={19} fontWeight={700} textAnchor="end" className="fill-current">
              {`${formatNumber(hz, 0, locale)} Hz`}
            </text>
            <text x={548} y={y + 21} fontSize={14} textAnchor="end" className="fill-current">
              {s("home", { n: formatNumber(pulse(tube, laps).cycles, 0, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The reed's chart in its own units: the wave at the left, the partials at the right. */
const CHART = { width: 360, height: 206, left: 34, right: 218, top: 34, base: 178, bars: 246, end: 350 } as const;
/** The chart's highest and lowest pressure, over the one that shuts the reed. */
const HIGHEST = 1.25;
const LOWEST = -1.05;

/** Two periods of the pressure in the mouthpiece; tinted while the reed lies shut; dashed the pressure in the mouth. */
function WaveChart({ shown, blow }: { shown: ClarinetFigures; blow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.clarinet.chart.${key}`);
  const wave = [...shown.wave, ...shown.wave];
  const step = (CHART.right - CHART.left) / wave.length;
  const y = (p: number) => CHART.base - ((p - LOWEST) / (HIGHEST - LOWEST)) * (CHART.base - CHART.top);
  // The stretches with the reed shut, each as one tinted field.
  const shut = wave.map((p) => shown.state === "shut" || blow - p >= 1);
  const runs = shut.flatMap((now, i) => {
    if (!now || shut[i - 1]) return [];
    const open = shut.indexOf(false, i);
    return [[i, open < 0 ? shut.length : open]];
  });
  return (
    <g>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("wave")}
      </text>
      <text x={4} y={24} fontSize={9} className="fill-current" fillOpacity={0.8}>
        {c("legend")}
      </text>
      {runs.map(([from, to]) => (
        <rect
          key={from}
          x={CHART.left + from * step}
          y={CHART.top}
          width={(to - from) * step}
          height={CHART.base - CHART.top}
          fill={hue(MISSING_HUE)}
          fillOpacity={0.22}
        />
      ))}
      {[-1, 0, 1].map((p) => (
        <g key={p}>
          <line
            x1={CHART.left}
            y1={y(p)}
            x2={CHART.right}
            y2={y(p)}
            stroke="currentColor"
            strokeOpacity={p ? 0.2 : 0.7}
          />
          <text x={CHART.left - 4} y={y(p) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(100 * p, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={y(blow)}
        x2={CHART.right}
        y2={y(blow)}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 3"
      />
      <polyline
        points={wave.map((p, i) => `${(CHART.left + (i + 0.5) * step).toFixed(1)},${y(p).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(PRESSED_HUE)}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <text x={CHART.right} y={CHART.base + 14} fontSize={9} textAnchor="end" className="fill-current">
        {c("time")}
      </text>
    </g>
  );
}

/** The partials' strengths against the first, as bars; the even ones stay empty. */
function PartialBars({ shown }: { shown: ClarinetFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.clarinet.chart.${key}`);
  const step = (CHART.end - CHART.bars) / PARTIALS;
  const tall = CHART.base - CHART.top;
  return (
    <g>
      <text x={CHART.end} y={12} fontSize={9} textAnchor="end" className="fill-current">
        {c("partials")}
      </text>
      <line x1={CHART.bars} y1={CHART.base} x2={CHART.end} y2={CHART.base} stroke="currentColor" />
      {shown.partials.map((size, k) => (
        <rect
          key={k}
          x={CHART.bars + k * step + 2}
          y={CHART.base - size * tall}
          width={step - 4}
          height={size * tall}
          fill={hue(PRESSED_HUE)}
        />
      ))}
      {shown.partials.length === 0 && (
        <text
          x={(CHART.bars + CHART.end) / 2}
          y={(CHART.top + CHART.base) / 2}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {c("none")}
        </text>
      )}
      {Array.from({ length: PARTIALS }, (_, k) => (
        <text
          key={k}
          x={CHART.bars + (k + 0.5) * step}
          y={CHART.base + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {k + 1}
        </text>
      ))}
    </g>
  );
}

/**
 * What the reed does with the wave: at the left two periods of the pressure in the clarinet's mouthpiece, in per cent of
 * the pressure that shuts the reed; at the right how strong the tone's partials are, the first being full height.
 */
export function ReedChart({ shown, blow }: { shown: ClarinetFigures; blow: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.clarinet.view_reed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <WaveChart shown={shown} blow={blow} />
      <PartialBars shown={shown} />
    </svg>
  );
}

/** The tones' drawing in its own units, up to the highest pitch it shows. */
const TONES = { width: 360, height: 188, left: 88, right: 348, first: 42, step: 46, base: 158, most_hz: 1250 } as const;

/**
 * Every tone the three tubes can take, all 0.6 m long, over the pitch: the flute's and the cone's evenly spaced from the
 * lowest on; the clarinet's half as deep and in the gaps between; as empty rings the tones it lacks, which are the
 * flute's.
 */
export function TonesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.clarinet.trick.${key}`);
  const x = (hz: number) => TONES.left + (hz / TONES.most_hz) * (TONES.right - TONES.left);
  const upTo = (tone: (n: number) => number) =>
    Array.from({ length: 6 }, (_, i) => tone(i + 1)).filter((hz) => hz < TONES.most_hz);
  const open = upTo((n) => openHz(COMPARED_M, n));
  const closed = upTo((n) => closedHz(COMPARED_M, n));
  return (
    <svg
      viewBox={`0 0 ${TONES.width} ${TONES.height}`}
      role="img"
      aria-label={t("experiments.clarinet.view_tones")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {open.map((hz) => (
        <line
          key={hz}
          x1={x(hz)}
          y1={TONES.first}
          x2={x(hz)}
          y2={TONES.first + 2 * TONES.step}
          stroke="currentColor"
          strokeOpacity={0.25}
          strokeDasharray="2 3"
        />
      ))}
      {TUBES.map((tube, row) => {
        const y = TONES.first + row * TONES.step;
        const tones = tube === "clarinet" ? closed : open;
        return (
          <g key={tube} fontSize={10}>
            <text x={6} y={y + 3} className="fill-current">
              {k(tube)}
            </text>
            <line x1={TONES.left} y1={y} x2={TONES.right} y2={y} stroke="currentColor" strokeOpacity={0.3} />
            {tube === "clarinet" &&
              open.map((hz) => (
                <circle
                  key={hz}
                  cx={x(hz)}
                  cy={y}
                  r={5}
                  fill="var(--bg-surface-2)"
                  stroke="currentColor"
                  strokeOpacity={0.6}
                  strokeDasharray="2 2"
                />
              ))}
            {tones.map((hz) => (
              <circle key={hz} cx={x(hz)} cy={y} r={6} fill={hue(tube === "clarinet" ? PRESSED_HUE : THINNED_HUE)} />
            ))}
            {/* Under the cone's dot: above it the dashed line runs through. */}
            <text x={x(tones[0])} y={tube === "cone" ? y + 17 : y - 11} textAnchor="middle" className="fill-current">
              {`${formatNumber(tones[0], 0, locale)} Hz`}
            </text>
          </g>
        );
      })}
      <line x1={TONES.left} y1={TONES.base} x2={TONES.right} y2={TONES.base} stroke="currentColor" />
      {[0, 500, 1000].map((hz) => (
        <text key={hz} x={x(hz)} y={TONES.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={TONES.right} y={TONES.base + 26} fontSize={10} textAnchor="end" className="fill-current">
        {k("axis")}
      </text>
    </svg>
  );
}
