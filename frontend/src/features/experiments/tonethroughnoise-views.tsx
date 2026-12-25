/**
 * The drawings of the page of the tone behind the noise: `RoundsView`, `LimitView`, `TrickView`.
 *
 * Apart from `tonethroughnoise-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `tonethroughnoise-sections.tsx` the text below it. Every level drawn is the port's (`simulate/tonethroughnoise.ts`).
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bandHz, BELOW_DB, figures, limitDb, NOISE_DB, TONE_DB, TONE_HZ } from "./simulate/tonethroughnoise";
import type { Setup, State } from "./simulate/tonethroughnoise";
import { STAGE, VIEW_FRAME } from "./stage";
import { rounds } from "./tonethroughnoise-rounds";

const TONE_HUE = 0;
const NOISE_HUE = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Where `v` lies between two ends, from 0 to 1. */
const part = (v: number, [lo, hi]: readonly [number, number]) => clamp((v - lo) / (hi - lo), 0, 1);

/** The rounds' frame: two lanes over one another, time across, pitch up. */
const LANES = { width: 440, height: 336, left: 50, right: 430, tops: [28, 180], tall: 120 } as const;
const PITCHES = { from: 80, to: 12_000 } as const;
const TICKS_HZ = [100, 1000, 10_000] as const;

const laneY = (hz: number, top: number) =>
  top +
  LANES.tall * (1 - Math.log(clamp(hz, PITCHES.from, PITCHES.to) / PITCHES.from) / Math.log(PITCHES.to / PITCHES.from));

/** What the tone does in a gap: it sounds or is heard, it may be, or it is not there. */
type Bridge = "full" | "maybe" | "none";

/** What one hears in the gap, by the model. A tone that really goes on is heard if the noise cannot hide it; if it can, the
 *  ear gets next to the same as without the tone, and the answer is the same too. */
function heardAs(state: State, through: boolean): Bridge {
  if (state === "gap") return through ? "full" : "none";
  return state === "on" ? "full" : "maybe";
}

/** One lane: its name, the pitches at its left, the noise in the gaps and the tone with what bridges them. */
function Lane({ setup, top, title, bridge }: { setup: Setup; top: number; title: string; bridge: Bridge }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { gaps, length } = rounds(setup.gap_ms);
  const x = (ms: number) => LANES.left + (ms / length) * (LANES.right - LANES.left);
  const [low, high] = bandHz(setup);
  const y = laneY(TONE_HZ, top);
  const thick = 2.5 + 4 * part(setup.tone_db, TONE_DB);
  const starts = [0, ...gaps.map((ms) => ms + setup.gap_ms)];
  return (
    <g>
      <text x={LANES.left} y={top - 9} fontSize={13} fontWeight={600} className="fill-current">
        {title}
      </text>
      {TICKS_HZ.map((hz) => (
        <Fragment key={hz}>
          <line
            x1={LANES.left}
            y1={laneY(hz, top)}
            x2={LANES.right}
            y2={laneY(hz, top)}
            stroke="currentColor"
            strokeOpacity={0.16}
          />
          <text x={LANES.left - 5} y={laneY(hz, top) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </Fragment>
      ))}
      {setup.fill === "noise" &&
        gaps.map((ms) => (
          <rect
            key={ms}
            x={x(ms)}
            y={laneY(high, top)}
            width={x(ms + setup.gap_ms) - x(ms)}
            height={laneY(low, top) - laneY(high, top)}
            fill={hue(NOISE_HUE)}
            fillOpacity={0.2 + 0.5 * part(setup.noise_db, NOISE_DB)}
          />
        ))}
      {bridge !== "none" &&
        gaps.map((ms) => (
          <line
            key={ms}
            x1={x(ms)}
            y1={y}
            x2={x(ms + setup.gap_ms)}
            y2={y}
            stroke={bridge === "full" ? hue(TONE_HUE) : "currentColor"}
            strokeWidth={bridge === "full" ? thick : 2}
            strokeDasharray={bridge === "full" ? undefined : "3 4"}
          />
        ))}
      {starts.map((ms, i) => (
        <line key={ms} x1={x(ms)} y1={y} x2={x(gaps[i] ?? length)} y2={y} stroke={hue(TONE_HUE)} strokeWidth={thick} />
      ))}
      <rect
        x={LANES.left}
        y={top}
        width={LANES.right - LANES.left}
        height={LANES.tall}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
    </g>
  );
}

/**
 * Three rounds as a picture of pitch over time: above what sounds, below what one hears by the model. `clock` is where the
 * sound stands, ms into the rounds.
 */
export function RoundsView({ setup, through, clock }: { setup: Setup; through: boolean; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.tonethroughnoise.view.${key}`, o);
  const { gaps, length } = rounds(setup.gap_ms);
  const x = (ms: number) => LANES.left + (ms / length) * (LANES.right - LANES.left);
  const foot = LANES.tops[1] + LANES.tall;
  const [from, to] = [x(gaps[1]), x(gaps[1] + setup.gap_ms)];
  return (
    <svg
      viewBox={`0 0 ${LANES.width} ${LANES.height}`}
      role="img"
      aria-label={t("experiments.tonethroughnoise.view_rounds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lane setup={setup} top={LANES.tops[0]} title={v("sounds")} bridge={through ? "full" : "none"} />
      <Lane setup={setup} top={LANES.tops[1]} title={v("heard")} bridge={heardAs(figures(setup).state, through)} />
      <text x={LANES.left - 5} y={foot + 22} fontSize={12} textAnchor="end" className="fill-current">
        Hz
      </text>
      <path
        d={`M ${from} ${foot + 4} v 5 H ${to} v -5`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <text x={(from + to) / 2} y={foot + 25} fontSize={13} textAnchor="middle" className="fill-current">
        {v("gap", { ms: formatNumber(setup.gap_ms, 0, locale) })}
      </text>
      {LANES.tops.map((top) => (
        <line
          key={top}
          x1={x(clock)}
          y1={top}
          x2={x(clock)}
          y2={top + LANES.tall}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeOpacity={0.8}
        />
      ))}
    </svg>
  );
}

/** The limit's frame: pitch across, level up. */
const LIMIT = { width: 440, height: 300, left: 40, right: 430, top: 24, base: 214 } as const;
const LIMIT_HZ = { from: 200, to: 5000, steps: 160 } as const;
const LIMIT_DB: readonly [number, number] = [-10, 85];
const LIMIT_TICKS_HZ = [200, 500, 1000, 2000, 5000] as const;
const LIMIT_TICKS_DB = [0, 20, 40, 60, 80] as const;

const limitX = (hz: number) =>
  LIMIT.left +
  (Math.log(clamp(hz, LIMIT_HZ.from, LIMIT_HZ.to) / LIMIT_HZ.from) / Math.log(LIMIT_HZ.to / LIMIT_HZ.from)) *
    (LIMIT.right - LIMIT.left);
const limitY = (db: number) => LIMIT.base - part(db, LIMIT_DB) * (LIMIT.base - LIMIT.top);

/** What the lines and the dot of the limit's drawing mean, in three rows under it. */
function LimitKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const l = (key: string, o?: Record<string, string>) => t(`experiments.tonethroughnoise.limit.${key}`, o);
  const rows = [LIMIT.base + 40, LIMIT.base + 58, LIMIT.base + 76];
  return (
    <g fontSize={13} className="fill-current">
      <line x1={20} y1={rows[0] - 4} x2={44} y2={rows[0] - 4} stroke={hue(NOISE_HUE)} strokeWidth={2.6} />
      <text x={52} y={rows[0]}>
        {l("hides")}
      </text>
      <line
        x1={20}
        y1={rows[1] - 4}
        x2={44}
        y2={rows[1] - 4}
        stroke={hue(NOISE_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <text x={52} y={rows[1]}>
        {l("below", { db: String(BELOW_DB) })}
      </text>
      <circle cx={32} cy={rows[2] - 4} r={5.5} fill={hue(TONE_HUE)} />
      <text x={52} y={rows[2]}>
        {l("tone")}
      </text>
    </g>
  );
}

/** How loud a tone may be at every pitch for the gap's filling to hide it, and the page's tone as a dot. */
export function LimitView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const line = (less: number) =>
    Array.from({ length: LIMIT_HZ.steps + 1 }, (_, i) => {
      const hz = LIMIT_HZ.from * (LIMIT_HZ.to / LIMIT_HZ.from) ** (i / LIMIT_HZ.steps);
      return `${limitX(hz).toFixed(1)},${limitY(limitDb(setup, hz) - less).toFixed(1)}`;
    }).join(" ");
  const [low, high] = bandHz(setup).map(limitX);
  return (
    <svg
      viewBox={`0 0 ${LIMIT.width} ${LIMIT.height}`}
      role="img"
      aria-label={t("experiments.tonethroughnoise.view_limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {setup.fill === "noise" && (
        <rect
          x={low}
          y={LIMIT.top}
          width={high - low}
          height={LIMIT.base - LIMIT.top}
          fill={hue(NOISE_HUE)}
          fillOpacity={0.13}
        />
      )}
      <g fontSize={12} className="fill-current">
        <text x={LIMIT.left - 6} y={LIMIT.top - 8} textAnchor="end">
          dB
        </text>
        {LIMIT_TICKS_DB.map((db) => (
          <Fragment key={db}>
            <line
              x1={LIMIT.left}
              y1={limitY(db)}
              x2={LIMIT.right}
              y2={limitY(db)}
              stroke="currentColor"
              strokeOpacity={0.16}
            />
            <text x={LIMIT.left - 6} y={limitY(db) + 4} textAnchor="end">
              {formatNumber(db, 0, locale)}
            </text>
          </Fragment>
        ))}
        {LIMIT_TICKS_HZ.map((hz) => (
          <text key={hz} x={limitX(hz)} y={LIMIT.base + 17} textAnchor={hz === LIMIT_HZ.to ? "end" : "middle"}>
            {hz === LIMIT_HZ.to ? `${formatNumber(hz, 0, locale)} Hz` : formatNumber(hz, 0, locale)}
          </text>
        ))}
      </g>
      <line x1={LIMIT.left} y1={LIMIT.base} x2={LIMIT.right} y2={LIMIT.base} stroke="currentColor" />
      <polyline points={line(BELOW_DB)} fill="none" stroke={hue(NOISE_HUE)} strokeWidth={1.8} strokeDasharray="5 4" />
      <polyline points={line(0)} fill="none" stroke={hue(NOISE_HUE)} strokeWidth={2.6} strokeLinejoin="round" />
      <circle
        cx={limitX(TONE_HZ)}
        cy={limitY(setup.tone_db)}
        r={6.5}
        fill={hue(TONE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
      <LimitKey />
    </svg>
  );
}

/** The trick's two panels: the page's start, and the same noise an octave above the tone. */
const TRICK = { width: 440, height: 246, lefts: [40, 246], wide: 184, top: 44, base: 186 } as const;
const TRICK_DB: readonly [number, number] = [0, 75];
const TRICK_TICKS_DB = [0, 20, 40, 60] as const;
const TRICK_START: Setup = { fill: "noise", tone_db: 45, noise_db: 70, noise_hz: 1000, wide_oct: 1, gap_ms: 200 };
const TRICK_PITCHES = [1000, 2000] as const;
/** Where the gap begins and ends across a panel. */
const TRICK_GAP = [0.32, 0.68] as const;

const trickY = (db: number) => TRICK.base - part(db, TRICK_DB) * (TRICK.base - TRICK.top);

/** The level in the ear's filter over time, before the gap, in it and after it: with the tone cut out, and had it gone on. */
function TrickPanel({ noiseHz, left }: { noiseHz: number; left: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures({ ...TRICK_START, noise_hz: noiseHz });
  const [from, to] = TRICK_GAP.map((share) => left + share * TRICK.wide);
  const steps = (db: number) =>
    `M ${left} ${trickY(TRICK_START.tone_db)} H ${from} V ${trickY(db)} H ${to} V ${trickY(TRICK_START.tone_db)} H ${left + TRICK.wide}`;
  return (
    <g>
      <text x={left + TRICK.wide / 2} y={TRICK.top - 14} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.tonethroughnoise.trick.panel", { hz: formatNumber(noiseHz, 0, locale) })}
      </text>
      {TRICK_TICKS_DB.map((db) => (
        <line
          key={db}
          x1={left}
          y1={trickY(db)}
          x2={left + TRICK.wide}
          y2={trickY(db)}
          stroke="currentColor"
          strokeOpacity={db === 0 ? 1 : 0.16}
        />
      ))}
      <path d={steps(shown.without_db)} fill="none" stroke={hue(NOISE_HUE)} strokeWidth={5} strokeOpacity={0.55} />
      <path d={steps(shown.with_db)} fill="none" stroke={hue(TONE_HUE)} strokeWidth={2} strokeDasharray="6 4" />
    </g>
  );
}

/** Why the brain cannot tell: behind a noise at its pitch, the tone cut out and the tone going on reach it alike. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.tonethroughnoise.trick.${key}`);
  const [one, two] = [TRICK.base + 26, TRICK.base + 46];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.tonethroughnoise.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={TRICK.lefts[0] - 6} y={TRICK.top - 14} textAnchor="end">
          dB
        </text>
        {TRICK_TICKS_DB.map((db) => (
          <text key={db} x={TRICK.lefts[0] - 6} y={trickY(db) + 4} textAnchor="end">
            {formatNumber(db, 0, locale)}
          </text>
        ))}
      </g>
      {TRICK_PITCHES.map((hz, i) => (
        <TrickPanel key={hz} noiseHz={hz} left={TRICK.lefts[i]} />
      ))}
      <g fontSize={13} className="fill-current">
        <line x1={40} y1={one - 4} x2={66} y2={one - 4} stroke={hue(NOISE_HUE)} strokeWidth={5} strokeOpacity={0.55} />
        <text x={74} y={one}>
          {w("cut")}
        </text>
        <line x1={40} y1={two - 4} x2={66} y2={two - 4} stroke={hue(TONE_HUE)} strokeWidth={2} strokeDasharray="6 4" />
        <text x={74} y={two}>
          {w("through")}
        </text>
      </g>
    </svg>
  );
}
