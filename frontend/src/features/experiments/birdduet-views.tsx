/**
 * The drawing of the page of the bird that sings with two voices: `BirdView`.
 *
 * Apart from `birdduet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `birdduet-sections.tsx` the text below it. Every pitch and every swing drawn is the port's (`simulate/birdduet.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  pitchHz,
  pressure,
  swell,
  SYLLABLE_S,
  turns,
  voices,
  type Setup,
  type Side,
  type Voice,
} from "./simulate/birdduet";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE: Record<Side, number> = { left: 0, right: 1 };
const SIDES: readonly Side[] = ["left", "right"];

/** The picture, in its own units: the syrinx on the left, the sonogram beside it, the sound's trace below. */
const VIEW = { width: 440, height: 322 } as const;
const PLOT = { left: 172, right: 428, top: 30, foot: 200, ticks: 217, least: 250, octaves: 5 } as const;
const TRACE = { left: 12, right: 428, words: 243, middle: 284, swing: 15, window: 0.01, samples: 900 } as const;
const TICKS_KHZ = [8, 4, 2, 1, 0.5, 0.25];

/** The fork of the windpipe: each branch's middle, half its width at the labia, and how far these stand apart, in the picture's units. */
const FORK = { labia: 135, half: 9.8, tall: 11, open: 7, swing: 5 } as const;
const BRANCH: Record<Side, number> = { left: 48.1, right: 79.9 };
/** The labia are drawn swinging once for so many turns of the sound. */
const TURNS_A_SWING = 100;

const timeX = (s: number) => PLOT.left + ((PLOT.right - PLOT.left) * s) / SYLLABLE_S;
const hzY = (hz: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * Math.log2(hz / PLOT.least)) / PLOT.octaves;

/** One branch's pair of labia: shut while the side is silent, swinging about a gap while it sings. */
function Labia({ side, voice, clock }: { side: Side; voice: Voice | undefined; clock: number }) {
  const hue = useChartHue();
  const sings = voice !== undefined && pitchHz(voice, clock) !== null;
  const gap = sings ? FORK.open + FORK.swing * Math.sin((2 * Math.PI * turns(voice, clock)) / TURNS_A_SWING) : 0;
  const middle = BRANCH[side];
  // A quadratic curve bulges half as far as its middle point lies out.
  const bulge = 2 * (FORK.half - gap / 2);
  const [from, to] = [FORK.labia - FORK.tall, FORK.labia + FORK.tall];
  return (
    <g fill={hue(HUE[side])} opacity={sings ? 1 : 0.45}>
      {[-1, 1].map((wall) => {
        const x = middle + wall * FORK.half;
        return <path key={wall} d={`M${x} ${from}Q${x - wall * bulge} ${FORK.labia} ${x} ${to}Z`} />;
      })}
    </g>
  );
}

/** The windpipe and its two branches, seen from behind, so that the bird's left is on the left. */
function Syrinx({ sung, clock }: { sung: readonly Voice[]; clock: number }) {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.birdduet.view.${key}`);
  const words = { fontSize: 12.5, textAnchor: "middle", className: "fill-current" } as const;
  return (
    <g>
      <text x={64} y={20} {...words}>
        {v("windpipe")}
      </text>
      <path
        d="M50 30V100L26 172M78 30V100L102 172M46 172L64 116L82 172"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {SIDES.map((side) => {
        const voice = sung.find((one) => one.side === side);
        const sings = voice !== undefined && pitchHz(voice, clock) !== null;
        const x = side === "left" ? 31 : 97;
        return (
          <g key={side}>
            <Labia side={side} voice={voice} clock={clock} />
            <text x={x} y={192} {...words} fontWeight={600}>
              {v(side)}
            </text>
            <text x={x} y={209} {...words}>
              {v(sings ? "sings" : "silent")}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Axes() {
  const locale = useLocale();
  return (
    <g>
      <text x={PLOT.left - 6} y={16} fontSize={12} textAnchor="end" className="fill-current">
        kHz
      </text>
      {TICKS_KHZ.map((khz, i) => (
        <g key={khz}>
          <line
            x1={PLOT.left}
            x2={PLOT.right}
            y1={hzY(1000 * khz)}
            y2={hzY(1000 * khz)}
            stroke="currentColor"
            strokeOpacity={0.22}
          />
          <text x={PLOT.left - 6} y={hzY(1000 * khz) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(khz, Math.max(0, i - 3), locale)}
          </text>
        </g>
      ))}
      {[0, 0.25, 0.5].map((s) => (
        <text
          key={s}
          x={timeX(s)}
          y={PLOT.ticks}
          fontSize={12}
          textAnchor={s === SYLLABLE_S ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(1000 * s, 0, locale)}${s === SYLLABLE_S ? "\u00a0ms" : ""}`}
        </text>
      ))}
    </g>
  );
}

/** Each side's pitch over the syllable, strong as far as it is sung; dashed, where the right tone would run as an overtone. */
function Sonogram({ setup, sung, clock }: { setup: Setup; sung: readonly Voice[]; clock: number }) {
  const hue = useChartHue();
  const strays = setup.way === "duet" && setup.open === "both" && setup.left_glide !== setup.right_glide;
  return (
    <g>
      <Axes />
      {strays && (
        <line
          x1={timeX(0)}
          y1={hzY(setup.right_hz)}
          x2={timeX(SYLLABLE_S)}
          y2={hzY(setup.right_hz * 2 ** (setup.left_glide / 12))}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeDasharray="5 5"
        />
      )}
      <line
        x1={timeX(clock)}
        x2={timeX(clock)}
        y1={PLOT.top}
        y2={PLOT.foot}
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {sung.map((voice) => {
        const { side, start_s, end_s, from_hz, to_hz } = voice;
        const line = { stroke: hue(HUE[side]), strokeWidth: 4 };
        const from = { x1: timeX(start_s), y1: hzY(from_hz) };
        const now = pitchHz(voice, clock);
        // Equal steps in equal times: on this axis a straight line.
        const until = now === null ? { s: end_s, hz: to_hz } : { s: clock, hz: now };
        return (
          <g key={side}>
            <line {...from} x2={timeX(end_s)} y2={hzY(to_hz)} {...line} opacity={0.35} />
            {clock >= start_s && <line {...from} x2={timeX(until.s)} y2={hzY(until.hz)} {...line} />}
            {now !== null && <circle cx={timeX(clock)} cy={hzY(now)} r={5.5} fill={hue(HUE[side])} />}
          </g>
        );
      })}
    </g>
  );
}

/** `of` over the trace's window about the clock, as a path; naught outside the syllable. */
function tracePath(clock: number, samples: number, of: (timeS: number) => number): string {
  const points = Array.from({ length: samples + 1 }, (_, i) => {
    const x = TRACE.left + ((TRACE.right - TRACE.left) * i) / samples;
    const y = TRACE.middle - TRACE.swing * of(clock + TRACE.window * (i / samples - 0.5));
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

/** Ten thousandths of a second of the sound, five before the clock and five after. */
function Trace({ sung, clock }: { sung: readonly Voice[]; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const sound = useMemo(() => tracePath(clock, TRACE.samples, (s) => pressure(sung, s)), [sung, clock]);
  const edges = useMemo(() => {
    if (sung.filter((voice) => pitchHz(voice, clock) !== null).length < 2) return [];
    return [1, -1].map((sign) => tracePath(clock, TRACE.samples / 3, (s) => sign * swell(sung, s)));
  }, [sung, clock]);
  return (
    <g fill="none" strokeLinejoin="round">
      <text x={TRACE.left} y={TRACE.words} fontSize={12.5} className="fill-current">
        {t("experiments.birdduet.view.sound")}
      </text>
      <path d={sound} stroke="currentColor" strokeWidth={1.1} />
      {edges.map((path, i) => (
        <path key={i} d={path} stroke={hue(2)} strokeWidth={1.8} />
      ))}
    </g>
  );
}

/** The bird's vocal organ, the tones of its two sides over the syllable, and their sound about the moment `clock`, s. */
export function BirdView({ setup, clock }: { setup: Setup; clock: number }) {
  const { t } = useTranslation();
  const sung = useMemo(() => voices(setup), [setup]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.birdduet.view.label")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Syrinx sung={sung} clock={clock} />
      <Sonogram setup={setup} sung={sung} clock={clock} />
      <Trace sung={sung} clock={clock} />
    </svg>
  );
}
