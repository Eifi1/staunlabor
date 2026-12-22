/**
 * The drawings of the page "The shadow of another world": `TransitView`,
 * `WobbleView`, `FoldChart`, and how a share of light is written (`percentText`).
 *
 * `transit-page.tsx` holds the state and the play, `transit-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every place, size and brightness drawn is the port's
 * (`simulate/transit.ts`); star and planet stand to scale.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BINS,
  brightness,
  dimming,
  pieceError,
  place,
  ratio,
  scatter,
  velocityMS,
  WINDOW,
  windowH,
  type Trial,
} from "./simulate/transit";
import { STAGE, VIEW_FRAME } from "./stage";

/** The star's own light, on a light page and a dark one: a sun's, and a red dwarf's under half its mass. */
const STAR = { sun: "#ffd45a", dwarf: "#ff9a5c" } as const;
const CURVE_HUE = 0;
const POINT_HUE = 2;
/** The planet: dark, whatever the page's appearance, since it hides the star's light. */
const DARK = "#0b0d12";

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** The window in 240 steps, from −1, its beginning, to 1. */
const STEPS: readonly number[] = Array.from({ length: 241 }, (_, k) => k / 120 - 1);
/** The middles of the window's pieces, on the same scale. */
const PIECES: readonly number[] = Array.from({ length: BINS }, (_, k) => (2 * (k + 0.5)) / BINS - 1);

/** A share of the light in per cent, to three digits, with a sign where it is missing. */
export function percentText(share: number, locale: string): string {
  return `${formatSig(100 * share, locale, 3)} %`;
}

/** The largest of 1, 2 or 5 times a power of ten that is at most `most`. */
function roundBelow(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((k) => k * power).find((v) => v <= most * (1 + 1e-9)) ?? power;
}

/** The hours marked under a curve: 0 and up to three even steps to either side. */
function hourMarks(half: number): number[] {
  const step = roundBelow(half / 1.5);
  const steps = Math.floor(half / step);
  return Array.from({ length: 2 * steps + 1 }, (_, k) => (k - steps) * step);
}

/** What the points of a measurement are drawn from: each piece's light missing, and its error. */
function measured(trial: Trial, noise: readonly number[]): readonly number[] {
  const [half, error] = [windowH(trial), pieceError(trial)];
  return PIECES.map((at, k) => dimming(trial, at * half) + error * noise[k]);
}

/** The scene in its own units: the star above, its light below, one across for both. */
const SCENE = { width: 560, height: 400, cx: 292, cy: 112, r: 86 } as const;
const LIGHT = { top: 238, foot: 350, left: SCENE.cx - WINDOW * SCENE.r, right: SCENE.cx + WINDOW * SCENE.r } as const;
/** Further beside the star's middle than this the planet leaves the drawing. */
const IN_SIGHT = 1.35;

/** The star's disc, darker towards its edge by the engine's law. */
function StarDisc({ trial, id, cx, cy, r }: { trial: Trial; id: string; cx: number; cy: number; r: number }) {
  return (
    <g>
      <defs>
        <radialGradient id={id}>
          {[0, 0.3, 0.5, 0.7, 0.85, 0.95, 1].map((at) => (
            <stop key={at} offset={at} stopColor="#000" stopOpacity={1 - brightness(at, trial.dark_1, trial.dark_2)} />
          ))}
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={trial.star_mass < 0.5 ? STAR.dwarf : STAR.sun} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </g>
  );
}

/** The planet before the star and its way across, to scale; a ring finds one too
 *  small to see, and a word one that passes outside the drawing. */
function Crossing({ trial, hours }: { trial: Trial; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const half = windowH(trial);
  const at = (h: number): Xy => {
    const [across, beside] = place(trial, h);
    return [SCENE.cx + across * SCENE.r, SCENE.cy + beside * SCENE.r];
  };
  const miss = place(trial, 0)[1];
  const size = Math.max(0.8, ratio(trial) * SCENE.r);
  const [x, y] = at(hours);
  if (miss - ratio(trial) > IN_SIGHT) {
    return (
      <text x={SCENE.cx} y={212} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {`↓ ${t("experiments.transit.scene.misses", { radii: formatSig(miss, locale, 3) })}`}
      </text>
    );
  }
  return (
    <g>
      <polyline
        points={points(STEPS.map((k) => at(k * half)))}
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 5"
      />
      <circle cx={x} cy={y} r={size} fill={DARK} stroke="currentColor" strokeWidth={0.8} />
      {size < 5 && <circle cx={x} cy={y} r={11} fill="none" stroke="currentColor" strokeWidth={1.5} />}
    </g>
  );
}

/** The light of the star under it: what an errorless eye would see so far, the
 *  measured points, and how much is missing on the left. */
function LightCurve({ trial, hours, transits }: { trial: Trial; hours: number; transits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const done = useMemo(() => (transits > 0 ? scatter(transits) : null), [transits]);
  const next = useMemo(() => scatter(Math.min(1000, transits + 1)), [transits]);
  const half = windowH(trial);
  const deepest = dimming(trial, 0);
  const spread = 3 * (pieceError(trial) / Math.sqrt(Math.max(1, transits)));
  /** From a little above the full light to below the deepest point. */
  const [above, below] = [Math.max(spread, 0.12 * deepest), Math.max(1.12 * deepest, deepest + spread)];
  const x = (h: number) => SCENE.cx + (h / half) * ((LIGHT.right - LIGHT.left) / 2);
  const y = (missing: number) => LIGHT.top + ((missing + above) / (above + below)) * (LIGHT.foot - LIGHT.top);
  const [old, fresh] = [done && measured(trial, done), measured(trial, next)];
  const seen = STEPS.filter((k) => k * half <= hours);
  const step = roundBelow(below);
  const ticks = [0, 1, 2].map((k) => k * step).filter((v) => v <= below);
  return (
    <g>
      <text x={LIGHT.left} y={LIGHT.top - 10} fontSize={14} className="fill-current">
        {t("experiments.transit.scene.light")}
      </text>
      {ticks.map((missing) => (
        <g key={missing}>
          <line
            x1={LIGHT.left}
            y1={y(missing)}
            x2={LIGHT.right}
            y2={y(missing)}
            stroke="currentColor"
            strokeOpacity={missing === 0 ? 0.6 : 0.2}
          />
          <text x={LIGHT.left - 6} y={y(missing) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {missing === 0 ? "0" : `−${percentText(missing, locale)}`}
          </text>
        </g>
      ))}
      {PIECES.map((at, k) => {
        const missing = at * half <= hours ? fresh[k] : old?.[k];
        if (missing === undefined) return null;
        const down = Math.min(LIGHT.foot + 3, Math.max(LIGHT.top - 3, y(missing)));
        return <circle key={at} cx={x(at * half)} cy={down} r={2.8} fill={hue(POINT_HUE)} />;
      })}
      <polyline
        points={points(STEPS.map((k) => [x(k * half), y(dimming(trial, k * half))]))}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      <polyline
        points={points(seen.map((k) => [x(k * half), y(dimming(trial, k * half))]))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={2.2}
      />
      <circle cx={x(hours)} cy={y(dimming(trial, hours))} r={5} fill={hue(CURVE_HUE)} />
      {hourMarks(half).map((h) => (
        <g key={h}>
          <line x1={x(h)} y1={LIGHT.foot + 4} x2={x(h)} y2={LIGHT.foot + 10} stroke="currentColor" />
          <text x={x(h)} y={LIGHT.foot + 25} fontSize={14} textAnchor="middle" className="fill-current">
            {formatSig(h, locale, 2)}
          </text>
        </g>
      ))}
      <text x={LIGHT.right} y={SCENE.height - 8} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.transit.scene.axis_h")}
      </text>
    </g>
  );
}

/**
 * Above the star's disc and the planet running across it, to scale; below, on the
 * same way across, the star's light: the curve up to the hour, and one dot for each
 * piece of the window, the mean of all transits measured so far.
 */
export function TransitView({
  trial,
  name,
  hours,
  transits,
}: {
  trial: Trial;
  /** What the planet is called in the drawing. */
  name: string;
  /** Since the middle of the transit. */
  hours: number;
  /** How many whole transits are already laid on top of one another. */
  transits: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const x = SCENE.cx + (hours / windowH(trial)) * WINDOW * SCENE.r;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.transit.view_star")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <StarDisc trial={trial} id="transit-star" cx={SCENE.cx} cy={SCENE.cy} r={SCENE.r} />
      <line x1={x} y1={SCENE.cy} x2={x} y2={LIGHT.foot} stroke="currentColor" strokeOpacity={0.25} />
      <Crossing trial={trial} hours={hours} />
      <text x={10} y={24} fontSize={15} fontWeight={600} className="fill-current">
        {name}
      </text>
      <text x={SCENE.width - 10} y={24} fontSize={15} textAnchor="end" className="fill-current">
        {t("experiments.transit.scene.folded", { n: formatNumber(transits, 0, locale) })}
      </text>
      <LightCurve trial={trial} hours={hours} transits={transits} />
    </svg>
  );
}

/** The wobble in its own units: one year of the planet across. */
const WOBBLE = { width: 340, height: 168, left: 44, right: 326, top: 24, foot: 128 } as const;
/** ELODIE's error of 1995, m/s: a star that runs slower was hidden in it. */
const ELODIE = 13;

/**
 * The star's speed towards us and away over one year of the planet, the transit in
 * the middle: a wave whose height weighs the planet. The band is what the instrument
 * of 1995 could not tell from standing still.
 */
export function WobbleView({ trial, crosses }: { trial: Trial; crosses: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = 1.15 * Math.max(ELODIE, Math.abs(velocityMS(trial, 0.25)));
  const middle = (WOBBLE.top + WOBBLE.foot) / 2;
  const x = (share: number) => WOBBLE.left + (share + 0.5) * (WOBBLE.right - WOBBLE.left);
  const y = (v: number) => middle - (v / most) * ((WOBBLE.foot - WOBBLE.top) / 2);
  const tick = roundBelow(most);
  return (
    <svg
      viewBox={`0 0 ${WOBBLE.width} ${WOBBLE.height}`}
      role="img"
      aria-label={t("experiments.transit.view_wobble")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={WOBBLE.left}
        y={y(ELODIE)}
        width={WOBBLE.right - WOBBLE.left}
        height={y(-ELODIE) - y(ELODIE)}
        className="fill-current"
        fillOpacity={0.14}
      />
      {[tick, 0, -tick].map((v) => (
        <g key={v}>
          <line x1={WOBBLE.left} y1={y(v)} x2={WOBBLE.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={WOBBLE.left - 5} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatSig(v, locale, 2)}
          </text>
        </g>
      ))}
      <text x={6} y={13} fontSize={10} className="fill-current">
        {t("experiments.transit.scene.wobble")}
      </text>
      <polyline
        points={points(STEPS.map((k) => [x(k / 2), y(velocityMS(trial, k / 2))]))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(0)} cy={y(0)} r={4.5} fill={crosses ? DARK : hue(CURVE_HUE)} stroke="currentColor" />
      <text x={x(0) + 9} y={y(0) - 7} fontSize={10} className="fill-current">
        {t(`experiments.transit.scene.${crosses ? "before_star" : "beside_star"}`)}
      </text>
      {[-0.5, -0.25, 0, 0.25, 0.5].map((share) => (
        <text key={share} x={x(share)} y={WOBBLE.foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatSig(share * trial.period_days, locale, 2)}
        </text>
      ))}
      <text x={WOBBLE.right} y={WOBBLE.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.transit.scene.axis_days")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: one strip for each number of transits. */
const FOLD = { width: 340, height: 296, left: 14, right: 326, strip: 82, gap: 6 } as const;
const FOLDED: readonly number[] = [1, 4, 16];

/**
 * The same star, an earth crossing it, measured by Kepler: the points of one transit,
 * and the mean of four and of sixteen laid on top of one another, all on one scale. The
 * dip stays where it is, the noise shrinks to a half and a quarter.
 */
export function FoldChart({ trial }: { trial: Trial }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const half = windowH(trial);
  const strips = useMemo(() => FOLDED.map((n) => [n, measured(trial, scatter(n))] as const), [trial]);
  const x = (k: number) => FOLD.left + ((k + 1) / 2) * (FOLD.right - FOLD.left);
  const spread = 2.6 * pieceError(trial);
  const share = (missing: number) => (missing + spread) / (2 * spread + dimming(trial, 0));
  return (
    <svg
      viewBox={`0 0 ${FOLD.width} ${FOLD.height}`}
      role="img"
      aria-label={t("experiments.transit.view_fold")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {strips.map(([n, dots], row) => {
        const top = 6 + row * (FOLD.strip + FOLD.gap);
        const y = (missing: number) => top + 14 + Math.min(1, Math.max(0, share(missing))) * (FOLD.strip - 16);
        return (
          <g key={n}>
            <rect
              x={FOLD.left}
              y={top}
              width={FOLD.right - FOLD.left}
              height={FOLD.strip}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.25}
            />
            <text x={FOLD.left + 5} y={top + 12} fontSize={10} fontWeight={600} className="fill-current">
              {t("experiments.transit.scene.folded", { n: formatNumber(n, 0, locale) })}
            </text>
            <polyline
              points={points(STEPS.map((k) => [x(k), y(dimming(trial, k * half))]))}
              fill="none"
              stroke={hue(CURVE_HUE)}
              strokeWidth={1.6}
            />
            {PIECES.map((at, k) => (
              <circle key={at} cx={x(at)} cy={y(dots[k])} r={2} fill={hue(POINT_HUE)} />
            ))}
          </g>
        );
      })}
      {hourMarks(half).map((h) => (
        <text key={h} x={x(h / half)} y={282} fontSize={10} textAnchor="middle" className="fill-current">
          {formatSig(h, locale, 2)}
        </text>
      ))}
      <text x={FOLD.right} y={FOLD.height - 3} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.transit.scene.axis_h")}
      </text>
    </svg>
  );
}
