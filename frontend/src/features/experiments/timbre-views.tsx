/**
 * The drawings of the page of the one tone made of many: `MixView`, `PhaseChart`.
 *
 * Apart from `timbre-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `timbre-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/timbre.ts`).
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  ideal,
  partial,
  PARTIALS,
  PHASES,
  pressure,
  recipe,
  type Mix,
  type Recipe,
  type TimbreFigures,
} from "./simulate/timbre";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 0;
const PARTIAL_HUE = 2;

/** The wave in its own units: `ms` milliseconds across, the swing about `mid`; `swing` units reach its
 *  full half height, more only if the wave itself goes further. */
const WAVE = { width: 420, height: 292, left: 14, right: 406, mid: 90, half: 62, ms: 12, swing: 2 } as const;
/** The partials' bars under it. */
const BARS = { left: 34, step: 37, bar: 24, top: 186, base: 258 } as const;
const SAMPLES = 1200;
/** A bar's level moves in these steps, as its slider's. */
export const LEVEL_STEP = 0.05;

const COLUMNS = Array.from({ length: PARTIALS }, (_, i) => i + 1);

/** The line through `value` at `samples` + 1 places from `left` to `right`. */
function line(
  value: (share: number) => number,
  [left, right]: readonly [number, number],
  [mid, scale]: readonly [number, number],
  samples: number,
): string {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const x = left + ((right - left) * i) / samples;
    return `${x.toFixed(1)},${(mid - scale * value(i / samples)).toFixed(1)}`;
  }).join(" ");
}

/** One repetition of the wave, measured off above it: two ticks, a line and its length. */
function Period({ hz }: { hz: number }) {
  const locale = useLocale();
  const ms = 1000 / hz;
  const end = WAVE.left + (ms / WAVE.ms) * (WAVE.right - WAVE.left);
  return (
    <g>
      <path d={`M${WAVE.left},8V18M${WAVE.left},13H${end}M${end},8V18`} fill="none" stroke="currentColor" />
      <text x={end + 6} y={17} fontSize={11} className="fill-current">
        {`${formatNumber(ms, 2, locale)} ms`}
      </text>
    </g>
  );
}

/** The sum of the partials over twelve milliseconds, each of them faint behind it, and the shape they tend to. */
function WavePanel({ mix, shown, shape }: { mix: Mix; shown: TimbreFigures; shape: Recipe | null }) {
  const hue = useChartHue();
  const { sum, parts, limit } = useMemo(() => {
    const across = [WAVE.left, WAVE.right] as const;
    const up = [WAVE.mid, WAVE.half / Math.max(WAVE.swing, shown.peak)] as const;
    const turns = (WAVE.ms / 1000) * mix.pitch_hz;
    const there = shown.count > 1 ? COLUMNS.filter((n) => shown.sounding[n - 1] > 0) : [];
    return {
      sum: line((share) => pressure(mix, share * turns), across, up, SAMPLES),
      parts: there.map((n) => line((share) => partial(mix, n, share * turns), across, up, SAMPLES / 2)),
      limit: shape && line((share) => ideal(shape, share * turns), across, up, SAMPLES),
    };
  }, [mix, shown, shape]);
  return (
    <g fill="none">
      <line x1={WAVE.left} y1={WAVE.mid} x2={WAVE.right} y2={WAVE.mid} stroke="currentColor" strokeOpacity={0.3} />
      {parts.map((points, i) => (
        <polyline key={i} points={points} stroke={hue(PARTIAL_HUE)} strokeOpacity={0.35} />
      ))}
      {limit && <polyline points={limit} stroke="currentColor" strokeOpacity={0.7} strokeDasharray="4 3" />}
      <polyline points={sum} stroke={hue(WAVE_HUE)} strokeWidth={2.2} strokeLinejoin="round" />
    </g>
  );
}

/** The ten partials: a bar as high as each is strong, an outline alone where one is left out. */
function PartialBars({ mix, shown }: { mix: Mix; shown: TimbreFigures }) {
  const hue = useChartHue();
  return (
    <g>
      <line x1={BARS.left} y1={BARS.base} x2={WAVE.right} y2={BARS.base} stroke="currentColor" />
      {COLUMNS.map((n) => {
        const x = BARS.left + (n - 1) * BARS.step;
        const height = mix.levels[n - 1] * (BARS.base - BARS.top);
        const sounds = shown.sounding[n - 1] > 0;
        return (
          <g key={n}>
            <rect x={x} y={BARS.top - 8} width={BARS.step} height={BARS.base - BARS.top + 22} fill="transparent" />
            <rect
              x={x + (BARS.step - BARS.bar) / 2}
              y={BARS.base - height}
              width={BARS.bar}
              height={height}
              fill={sounds ? hue(PARTIAL_HUE) : "none"}
              stroke={height > 0 ? hue(PARTIAL_HUE) : "none"}
              strokeDasharray={sounds ? undefined : "3 2"}
            />
            <text x={x + BARS.step / 2} y={BARS.base + 13} fontSize={11} textAnchor="middle" className="fill-current">
              {n}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The wave above, its partials below. Given `onLevel`, a finger on a partial's
 * column sets how strong it is.
 */
export function MixView({
  mix,
  shown,
  shape,
  onLevel,
}: {
  mix: Mix;
  shown: TimbreFigures;
  /** The shape the partials tend to as they stand, if any. */
  shape: Recipe | null;
  onLevel?: (n: number, level: number) => void;
}) {
  const { t } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const set = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onLevel) return;
    const n = Math.min(PARTIALS, Math.max(1, Math.floor((p[0] - BARS.left) / BARS.step) + 1));
    const level = (BARS.base - p[1]) / (BARS.base - BARS.top);
    onLevel(n, Math.min(1, Math.max(0, Math.round(level / LEVEL_STEP) * LEVEL_STEP)));
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${WAVE.width} ${WAVE.height}`}
      role={onLevel ? "group" : "img"}
      aria-label={t("experiments.timbre.view_mix")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={(e) => held.current && set(e)}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
    >
      <WavePanel mix={mix} shown={shown} shape={shape} />
      {shown.repeats_hz > 0 && <Period hz={shown.repeats_hz} />}
      <text x={WAVE.right} y={165} fontSize={10} textAnchor="end" className="fill-current">
        {`${WAVE.ms} ms`}
      </text>
      <g
        ref={onLevel ? holdTouch : undefined}
        className={onLevel ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onLevel) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          set(e);
        }}
      >
        <PartialBars mix={mix} shown={shown} />
      </g>
      <text x={WAVE.width / 2} y={WAVE.height - 6} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.timbre.play.partial_axis")}
      </text>
    </svg>
  );
}

/** The trick's rows in their own units, two periods across; the furthest swing of them all fits. */
const ROWS = { width: 420, height: 296, left: 14, right: 406, top: 16, step: 96, mid: 46, half: 33, turns: 2 } as const;

/** One mix, the sawtooth's ten partials, in the three phases: three waves, one strength. */
export function PhaseChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const mixes = PHASES.map((phase) => {
      const mix: Mix = { levels: recipe("sawtooth"), phase, lowest: 1, highest: PARTIALS, pitch_hz: 220 };
      return { mix, peak: figures(mix).peak };
    });
    const scale = ROWS.half / Math.max(...mixes.map(({ peak }) => peak));
    return mixes.map(({ mix, peak }, i) => {
      const y = ROWS.top + i * ROWS.step;
      const up = [y + ROWS.mid, scale] as const;
      const across = [ROWS.left, ROWS.right] as const;
      const points = line((share) => pressure(mix, share * ROWS.turns), across, up, SAMPLES / 2);
      return { phase: mix.phase, peak, y, points };
    });
  }, []);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.timbre.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ phase, peak, y, points }) => (
        <g key={phase}>
          <text x={ROWS.left} y={y} fontSize={12} className="fill-current">
            {t(`experiments.timbre.play.phase_${phase}`)}
          </text>
          <text x={ROWS.right} y={y} fontSize={12} textAnchor="end" className="fill-current">
            {t("experiments.timbre.trick.peak", { n: formatNumber(peak, 2, locale) })}
          </text>
          <line
            x1={ROWS.left}
            y1={y + ROWS.mid}
            x2={ROWS.right}
            y2={y + ROWS.mid}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <polyline points={points} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2} strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}
