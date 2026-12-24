/**
 * The drawings of the page "The star that trembles": `WobbleScene`, the star and its
 * planet, the star's light and the nights folded on a trial year, and `TrialChart`,
 * the trick's three trial years.
 *
 * `wobble-page.tsx` holds the state and the play, `wobble-sections.tsx` the text below
 * it. Every place, speed, reading and wave drawn is the port's (`simulate/wobble.ts`);
 * the star's path and the lines' shift are drawn far too large, and the drawing says so.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  fit,
  LEAST_NIGHTS,
  LINES_NM,
  place,
  readings,
  shiftNm,
  velocity,
  type Pair,
  type Reading,
  type Wave,
} from "./simulate/wobble";
import { STAGE, VIEW_FRAME } from "./stage";

const STAR = "#ffd45a";
const CURVE_HUE = 0;
const POINT_HUE = 1;
/** The dark lines of the star's light, whatever the page's appearance. */
const DARK = "#0b0d12";

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** One round, or one year, in 240 even steps from 0 to 1. */
const STEPS: readonly number[] = Array.from({ length: 241 }, (_, k) => k / 240);

/** The largest of 1, 2 or 5 times a power of ten that is at most `most`. */
function roundBelow(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((k) => k * power).find((v) => v <= most * (1 + 1e-9)) ?? power;
}

/** The shares of a year a round is drawn at: closer in time where the planet hurries past its
 *  star, or a long drawn path would show gaps and its speed a cut peak. */
const sharesOf = (e: number): readonly number[] =>
  STEPS.map((s) => clamp(s - (e * Math.sin(2 * Math.PI * s)) / (2 * Math.PI), 0, 1));

/** The star's speed over one year, as shares of the year and m/s, and its fastest going or coming. */
function useYear(pair: Pair): { curve: readonly Xy[]; swing: number } {
  return useMemo(() => {
    const curve = sharesOf(pair.eccentricity).map((s): Xy => [s, velocity(pair, s * pair.period_days)]);
    return { curve, swing: Math.max(...curve.map(([, v]) => Math.abs(v))) };
  }, [pair]);
}

/** The scene in its own units: the two paths on the left, the light on the right, the nights below. */
const SCENE = { width: 560, height: 480 } as const;
const PATHS = { cx: 128, cy: 132, planet: 92, star: 26 } as const;
const LIGHT = { left: 262, right: 548, top: 50, foot: 92, from_nm: 470, to_nm: 670, shift: 14 } as const;
const YEAR = { left: 306, right: 540, top: 156, foot: 228 } as const;
const NIGHTS = { left: 58, right: 530, top: 290, foot: 432 } as const;

/** Star and planet on their paths round the common centre, seen from above; we look on from below. */
function Paths({ pair, days }: { pair: Pair; days: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  /** A place in half long axes, `far` units from the centre at the most. */
  const at = ([across, away]: Xy, far: number): Xy => {
    const scale = far / (1 + pair.eccentricity);
    return [PATHS.cx + across * scale, PATHS.cy - away * scale];
  };
  const round = useMemo(() => sharesOf(pair.eccentricity).map((s) => place(pair, s * pair.period_days)), [pair]);
  const here = place(pair, days);
  const [star, planet] = [at(here, PATHS.star), at(here, -PATHS.planet)];
  const id = useId();
  /** The star's own path and the common centre: in the drawing's ink, and dark where they lie on the star. */
  const marks = (ink: string) => (
    <g fill="none" stroke={ink}>
      <polyline points={points(round.map((p) => at(p, PATHS.star)))} strokeDasharray="3 3" strokeOpacity={0.7} />
      <path d={`M${PATHS.cx - 5} ${PATHS.cy}h10M${PATHS.cx} ${PATHS.cy - 5}v10`} strokeWidth={1.8} />
    </g>
  );
  return (
    <g>
      <polyline points={points(round.map((p) => at(p, -PATHS.planet)))} fill="none" stroke="currentColor" />
      <clipPath id={id}>
        <circle cx={star[0]} cy={star[1]} r={14} />
      </clipPath>
      {marks("currentColor")}
      <circle cx={star[0]} cy={star[1]} r={14} fill={STAR} stroke="currentColor" strokeWidth={0.8} />
      <g clipPath={`url(#${id})`}>{marks(DARK)}</g>
      <circle cx={planet[0]} cy={planet[1]} r={6} fill={hue(POINT_HUE)} stroke="currentColor" strokeWidth={0.8} />
      <text x={PATHS.cx} y={250} fontSize={13} textAnchor="middle" className="fill-current">
        {`↓ ${t("experiments.wobble.scene.us")}`}
      </text>
    </g>
  );
}

const PX_PER_NM = (LIGHT.right - LIGHT.left) / (LIGHT.to_nm - LIGHT.from_nm);
const nmX = (nm: number) => LIGHT.left + (nm - LIGHT.from_nm) * PX_PER_NM;
/** The star's light spread out, as colours along the strip. */
const SPREAD: readonly (readonly [number, string])[] = Array.from({ length: 41 }, (_, k) => {
  const nm = LIGHT.from_nm + ((LIGHT.to_nm - LIGHT.from_nm) * k) / 40;
  return [k / 40, css(onScreen(linearRgb(matching(nm))))] as const;
});

/** The star's light: its dark lines where they stand now, moved far more than they are, and marks where they rest. */
function StarLight({ speed, swing }: { speed: number; swing: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  /** So many times too large, that the reddest line moves `LIGHT.shift` at the most. */
  const larger = swing > 0 ? LIGHT.shift / (PX_PER_NM * shiftNm(LINES_NM[LINES_NM.length - 1], swing)) : 0;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wobble.scene.${key}`, o);
  const shown = formatSig(Math.abs(speed), locale, 3);
  return (
    <g>
      <defs>
        <linearGradient id={id}>
          {SPREAD.map(([offset, colour]) => (
            <stop key={offset} offset={offset} stopColor={colour} />
          ))}
        </linearGradient>
      </defs>
      <text x={LIGHT.left} y={36} fontSize={13} className="fill-current">
        {s("light")}
      </text>
      <rect
        x={LIGHT.left}
        y={LIGHT.top}
        width={LIGHT.right - LIGHT.left}
        height={LIGHT.foot - LIGHT.top}
        rx={4}
        fill={`url(#${id})`}
      />
      {LINES_NM.map((nm) => (
        <g key={nm}>
          <line x1={nmX(nm)} y1={LIGHT.top - 7} x2={nmX(nm)} y2={LIGHT.top - 1} stroke="currentColor" />
          <line x1={nmX(nm)} y1={LIGHT.foot + 1} x2={nmX(nm)} y2={LIGHT.foot + 7} stroke="currentColor" />
          <line
            x1={nmX(nm + larger * shiftNm(nm, speed))}
            y1={LIGHT.top}
            x2={nmX(nm + larger * shiftNm(nm, speed))}
            y2={LIGHT.foot}
            stroke={DARK}
            strokeWidth={3}
          />
        </g>
      ))}
      <text x={LIGHT.left} y={114} fontSize={12} className="fill-current">
        {swing > 0 ? s("larger", { n: formatSig(larger, locale, 2) }) : s("still")}
      </text>
      {swing > 0 && (
        <text x={LIGHT.left} y={142} fontSize={14} fontWeight={600} className="fill-current">
          {s(speed < 0 ? "coming" : "going", { speed: shown })}
        </text>
      )}
    </g>
  );
}

/** The star's true speed over one year of the planet, and where it is on it now. */
function YearCurve({ pair, days, curve, swing }: { pair: Pair; days: number; curve: readonly Xy[]; swing: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = swing > 0 ? 1.1 * swing : 1;
  const middle = (YEAR.top + YEAR.foot) / 2;
  const x = (share: number) => YEAR.left + share * (YEAR.right - YEAR.left);
  const y = (v: number) => middle - (v / most) * ((YEAR.foot - YEAR.top) / 2);
  const laps = days / pair.period_days;
  const tick = roundBelow(most);
  return (
    <g>
      {[tick, 0, -tick].map((v) => (
        <g key={v}>
          <line x1={YEAR.left} y1={y(v)} x2={YEAR.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={YEAR.left - 5} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {swing > 0 || v === 0 ? formatSig(v, locale, 2) : ""}
          </text>
        </g>
      ))}
      <polyline
        points={points(curve.map(([s, v]) => [x(s), y(v)]))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={1.8}
      />
      <circle cx={x(laps - Math.floor(laps))} cy={y(velocity(pair, days))} r={4.5} fill={hue(CURVE_HUE)} />
      <text x={YEAR.right} y={250} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.wobble.scene.year")}
      </text>
    </g>
  );
}

/** Where a day falls within the trial year, 0 to 1. */
const phaseOf = (day: number, trialDays: number) => day / trialDays - Math.floor(day / trialDays);
/** A wave's speed at a share of its year. */
const waveAt = (wave: Wave, share: number) =>
  wave.middle + wave.cosine * Math.cos(2 * Math.PI * share) + wave.sine * Math.sin(2 * Math.PI * share);

/** All nights so far, laid on top of one another on the trial year, and the best wave through them. */
function FoldedNights({
  pair,
  read,
  wave,
  swing,
}: {
  pair: Pair;
  read: readonly Reading[];
  wave: Wave;
  swing: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const most = swing + 3 * pair.error_m_s;
  const middle = (NIGHTS.top + NIGHTS.foot) / 2;
  const x = (share: number) => NIGHTS.left + share * (NIGHTS.right - NIGHTS.left);
  const y = (v: number) => middle - (v / most) * ((NIGHTS.foot - NIGHTS.top) / 2);
  const kept = (v: number) => clamp(y(v), NIGHTS.top, NIGHTS.foot);
  const tick = roundBelow(most);
  const trial = wave.period_days;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wobble.scene.${key}`, o);
  return (
    <g>
      <clipPath id={id}>
        <rect x={NIGHTS.left} y={NIGHTS.top} width={NIGHTS.right - NIGHTS.left} height={NIGHTS.foot - NIGHTS.top} />
      </clipPath>
      <text x={10} y={276} fontSize={14} fontWeight={600} className="fill-current">
        {s("folded", { period: formatSig(trial, locale, 4), n: formatNumber(read.length, 0, locale) })}
      </text>
      <text x={550} y={276} fontSize={12} textAnchor="end" className="fill-current">
        {s("axis_speed")}
      </text>
      {[tick, 0, -tick].map((v) => (
        <g key={v}>
          <line x1={NIGHTS.left} y1={y(v)} x2={NIGHTS.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={NIGHTS.left - 10} y={y(v) + 5} fontSize={13} textAnchor="end" className="fill-current">
            {formatSig(v, locale, 2)}
          </text>
        </g>
      ))}
      {read.length >= LEAST_NIGHTS && (
        <polyline
          points={points(STEPS.map((share) => [x(share), y(waveAt(wave, share))]))}
          clipPath={`url(#${id})`}
          fill="none"
          stroke={hue(CURVE_HUE)}
          strokeWidth={2.2}
        />
      )}
      {read.map(([day, v], k) => {
        const [px, last] = [x(phaseOf(day, trial)), k === read.length - 1];
        return (
          <g key={day}>
            {read.length <= 60 && (
              <line
                x1={px}
                y1={kept(v + pair.error_m_s)}
                x2={px}
                y2={kept(v - pair.error_m_s)}
                stroke={hue(POINT_HUE)}
                strokeOpacity={0.6}
              />
            )}
            <circle cx={px} cy={kept(v)} r={read.length > 150 ? 2 : 3} fill={hue(POINT_HUE)} />
            {last && <circle cx={px} cy={kept(v)} r={7} fill="none" stroke="currentColor" />}
          </g>
        );
      })}
      {[0, 0.25, 0.5, 0.75, 1].map((share) => (
        <text key={share} x={x(share)} y={452} fontSize={13} textAnchor="middle" className="fill-current">
          {formatSig(share * trial, locale, 3)}
        </text>
      ))}
      <text x={550} y={472} fontSize={12} textAnchor="end" className="fill-current">
        {s("axis_days")}
      </text>
    </g>
  );
}

/**
 * Above on the left star and planet round their common centre, on the right the star's
 * light with its lines moving, and the star's speed over one year; below, the speeds
 * read in all nights so far, folded on the trial year.
 */
export function WobbleScene({
  pair,
  name,
  days,
  read,
  wave,
}: {
  pair: Pair;
  /** What the planet is called in the drawing. */
  name: string;
  /** Since the first night. */
  days: number;
  read: readonly Reading[];
  /** The best wave of the trial year. */
  wave: Wave;
}) {
  const { t } = useTranslation();
  const { curve, swing } = useYear(pair);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wobble.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={22} fontSize={14} fontWeight={600} className="fill-current">
        {name}
      </text>
      <Paths pair={pair} days={days} />
      <StarLight speed={velocity(pair, days)} swing={swing} />
      <YearCurve pair={pair} days={days} curve={curve} swing={swing} />
      <FoldedNights pair={pair} read={read} wave={wave} swing={swing} />
    </svg>
  );
}

/** The trick's chart in its own units: one strip for each trial year, days. */
const TRIAL = { width: 340, height: 296, left: 14, right: 326, strip: 86, gap: 6 } as const;
const TRIED: readonly number[] = [3, 4, 4.23];
const TRIAL_NIGHTS = 30;

/** The same thirty nights of 51 Pegasi folded on three trial years: scattered, nearly in line, in line. */
export function TrialChart({ pair }: { pair: Pair }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { swing } = useYear(pair);
  const read = useMemo(() => readings(pair, TRIAL_NIGHTS), [pair]);
  const most = swing + 3 * pair.error_m_s;
  const x = (share: number) => TRIAL.left + share * (TRIAL.right - TRIAL.left);
  return (
    <svg
      viewBox={`0 0 ${TRIAL.width} ${TRIAL.height}`}
      role="img"
      aria-label={t("experiments.wobble.view_trials")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TRIED.map((trial, row) => {
        const top = 6 + row * (TRIAL.strip + TRIAL.gap);
        const wave = fit(read, trial, pair.error_m_s);
        const y = (v: number) => top + 16 + ((1 - clamp(v / most, -1, 1)) / 2) * (TRIAL.strip - 20);
        return (
          <g key={trial}>
            <rect
              x={TRIAL.left}
              y={top}
              width={TRIAL.right - TRIAL.left}
              height={TRIAL.strip}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.25}
            />
            <text x={TRIAL.left + 5} y={top + 12} fontSize={10} fontWeight={600} className="fill-current">
              {t("experiments.wobble.scene.trial", { period: formatSig(trial, locale, 3) })}
            </text>
            <polyline
              points={points(STEPS.map((share) => [x(share), y(waveAt(wave, share))]))}
              fill="none"
              stroke={hue(CURVE_HUE)}
              strokeWidth={1.6}
            />
            {read.map(([day, v]) => (
              <circle key={day} cx={x(phaseOf(day, trial))} cy={y(v)} r={2.4} fill={hue(POINT_HUE)} />
            ))}
          </g>
        );
      })}
      <text x={TRIAL.right} y={TRIAL.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.wobble.scene.axis_trial")}
      </text>
    </svg>
  );
}
