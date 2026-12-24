/**
 * The drawings of the page "A gram more or less": `PairView` (two lines to compare, and under them the
 * run's course), `HeapsView` and `CurveView` (the model's scattering impressions and how often they
 * give the right answer), `ShareView` (how much must be added, from light things to heavy ones).
 *
 * Apart from `weber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number
 * drawn is the port's (`simulate/weber.ts`) or the visitor's own answer.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HEAVY_G,
  HEAVY_SHARE,
  LIFTED_RIGHT,
  LIGHT_G,
  LIGHT_SHARE,
  NOTICED,
  STEPS,
  chance,
  noticeable,
  type Answer,
  type Hand,
  type Pair,
  type WeberFigures,
} from "./simulate/weber";
import { STAGE, VIEW_FRAME } from "./stage";

const FIRST_HUE = 2;
const SECOND_HUE = 4;

/** The pair's drawing in its own units, which are the engine's for the lines: the room they move in. */
const PAIR = { width: 400, height: 262, from: 20, room: 360, upper: 32, lower: 74, thick: 5 } as const;
/** The course under it: its frame and the differences named at its side, per cent. */
const TRACK = { left: 46, right: 388, top: 134, bottom: 224, ticks: [24, 12, 6, 3, 1.5] } as const;

function Line({ length, at, y }: { length: number; at: number; y: number }) {
  const x = PAIR.from + ((at + 1) / 2) * (PAIR.room - length);
  return (
    <rect data-testid="line" x={x} y={y - PAIR.thick / 2} width={length} height={PAIR.thick} fill="currentColor" />
  );
}

/** The run's course: every counted pair's difference, short lines and long ones apart. */
function Track({ answers, count }: { answers: Answer[]; count: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.log(TRACK.ticks[0]);
  const least = Math.log(STEPS[STEPS.length - 1] * 100);
  const x = (k: number) => TRACK.left + 6 + ((k + 0.5) / count) * (TRACK.right - TRACK.left - 6);
  const y = (pct: number) => TRACK.top + ((most - Math.log(pct)) / (most - least)) * (TRACK.bottom - TRACK.top - 6);
  return (
    <g>
      {TRACK.ticks.map((pct) => (
        <g key={pct}>
          <line x1={TRACK.left} y1={y(pct)} x2={TRACK.right} y2={y(pct)} stroke="currentColor" opacity={0.2} />
          <text x={TRACK.left - 5} y={y(pct) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(pct, pct < 3 ? 1 : 0, locale)} %`}
          </text>
        </g>
      ))}
      {[false, true].map((long) => {
        const mine = answers.map((a, k) => ({ ...a, k })).filter((a) => a.long === long);
        const colour = hue(long ? SECOND_HUE : FIRST_HUE);
        const place = (a: (typeof mine)[number]) => [x(a.k), y(100 * STEPS[a.step])] as const;
        return (
          <g key={String(long)}>
            <polyline
              points={mine
                .map((a) =>
                  place(a)
                    .map((v) => v.toFixed(1))
                    .join(","),
                )
                .join(" ")}
              fill="none"
              stroke={colour}
              strokeOpacity={0.6}
            />
            {mine.map((a) => (
              <circle
                key={a.k}
                cx={place(a)[0]}
                cy={place(a)[1]}
                r={3}
                fill={a.right ? colour : "var(--bg-surface-2)"}
                stroke={colour}
                strokeWidth={1.4}
              />
            ))}
            <rect x={TRACK.left + (long ? 150 : 0)} y={114} width={9} height={9} fill={colour} />
            <text x={TRACK.left + 14 + (long ? 150 : 0)} y={123} fontSize={12} className="fill-current">
              {t(`experiments.weber.kinds.${long ? "long" : "short"}`)}
            </text>
          </g>
        );
      })}
      <text x={TRACK.right} y={245} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.weber.chart.course")}
      </text>
    </g>
  );
}

/**
 * Two lines, one a little longer, or a cross between two pairs; under them the course of the run, or
 * while a run is on only how far it is, so that it gives nothing away.
 */
export function PairView({
  shown,
  answers,
  count,
  progress,
}: {
  shown: Pair | null;
  answers: Answer[];
  /** How many pairs the course has room for. */
  count: number;
  /** While a run is on: which pair it is at, in words. */
  progress: string | null;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${PAIR.width} ${PAIR.height}`}
      role="img"
      aria-label={t("experiments.weber.view_pair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown ? (
        <>
          <Line length={shown.upper} at={shown.upper_at} y={PAIR.upper} />
          <Line length={shown.lower} at={shown.lower_at} y={PAIR.lower} />
        </>
      ) : (
        <text x={200} y={62} fontSize={26} textAnchor="middle" className="fill-current">
          +
        </text>
      )}
      {progress === null ? (
        <Track answers={answers} count={count} />
      ) : (
        <text x={200} y={180} fontSize={16} textAnchor="middle" className="fill-current">
          {progress}
        </text>
      )}
    </svg>
  );
}

/** The model's two heaps of impressions: the frame, and how many spreads the window holds on each side. */
const HEAPS = { width: 400, height: 148, left: 12, right: 388, foot: 118, tall: 84, reach: 4, points: 120 } as const;

/** A weight as the drawings write it: whole grams, or tenths where it has them. */
const grams = (value: number, locale: string) =>
  `${formatNumber(value, Math.abs(value - Math.round(value)) < 0.05 ? 0 : 1, locale)} g`;

/** What many lifts of the two weights feel like: two bell curves on one axis of grams. */
export function HeapsView({ hand, shown }: { hand: Hand; shown: WeberFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heavy = hand.weight_g + hand.more_g;
  const from = hand.weight_g - HEAPS.reach * shown.spread_g;
  const to = heavy + HEAPS.reach * shown.spread_more_g;
  const x = (g: number) => HEAPS.left + ((g - from) / (to - from)) * (HEAPS.right - HEAPS.left);
  const heaps = [
    { at: hand.weight_g, spread: shown.spread_g, colour: hue(FIRST_HUE) },
    { at: heavy, spread: shown.spread_more_g, colour: hue(SECOND_HUE) },
  ].map(({ at, spread, colour }) => {
    const bell = Array.from({ length: HEAPS.points + 1 }, (_, k) => {
      const g = at + spread * HEAPS.reach * ((2 * k) / HEAPS.points - 1);
      // Equal areas: the wider heap is the lower one.
      const high = (shown.spread_g / spread) * Math.exp(-(((g - at) / spread) ** 2) / 2);
      return `${x(g).toFixed(1)},${(HEAPS.foot - HEAPS.tall * high).toFixed(1)}`;
    });
    return { at, colour, points: bell.join(" ") };
  });
  return (
    <svg
      viewBox={`0 0 ${HEAPS.width} ${HEAPS.height}`}
      role="img"
      aria-label={t("experiments.weber.view_heaps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {heaps.map(({ at, colour, points }) => (
        <g key={at}>
          <polygon points={points} fill={colour} fillOpacity={0.25} stroke={colour} strokeWidth={2} />
          <line x1={x(at)} y1={24} x2={x(at)} y2={HEAPS.foot} stroke={colour} strokeDasharray="3 3" />
        </g>
      ))}
      <text x={Math.max(62, x(heaps[0].at) - 4)} y={18} fontSize={13} textAnchor="end" className="fill-current">
        {grams(heaps[0].at, locale)}
      </text>
      <text x={Math.min(338, x(heaps[1].at) + 4)} y={18} fontSize={13} className="fill-current">
        {grams(heaps[1].at, locale)}
      </text>
      <line x1={HEAPS.left} y1={HEAPS.foot} x2={HEAPS.right} y2={HEAPS.foot} stroke="currentColor" />
      <text x={HEAPS.right} y={HEAPS.foot + 18} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.weber.chart.felt")}
      </text>
    </svg>
  );
}

/** The curve of right answers: its frame. */
const CURVE = { width: 400, height: 214, left: 46, right: 388, top: 14, bottom: 164, points: 100 } as const;

/** A step for an axis up to `most`: 1, 2 or 5 times a power of ten, some four of them. */
function tick(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most / 4));
  return power * ([1, 2, 5].find((n) => n * power * 5 >= most) ?? 10);
}

/** How often the heavier weight is named rightly, against how much heavier it is, for the chosen weight. */
export function CurveView({ hand, shown }: { hand: Hand; shown: WeberFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(3 * shown.noticeable_g, 1.15 * hand.more_g);
  const x = (g: number) => CURVE.left + (g / most) * (CURVE.right - CURVE.left);
  const y = (right: number) => CURVE.bottom - ((right - 0.5) / 0.5) * (CURVE.bottom - CURVE.top);
  const curve = Array.from({ length: CURVE.points + 1 }, (_, k) => {
    const more = (k / CURVE.points) * most;
    return `${x(more).toFixed(1)},${y(chance(hand.weight_g, more, hand.spread, hand.floor_g)).toFixed(1)}`;
  });
  const step = tick(most);
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${CURVE.width} ${CURVE.height}`}
      role="img"
      aria-label={t("experiments.weber.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0.5, NOTICED, 1].map((right) => (
        <g key={right}>
          <line
            x1={CURVE.left}
            y1={y(right)}
            x2={CURVE.right}
            y2={y(right)}
            stroke="currentColor"
            opacity={right === NOTICED ? 0.8 : 0.3}
            strokeDasharray={right === NOTICED ? "4 4" : undefined}
          />
          <text x={CURVE.left - 5} y={y(right) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${100 * right} %`}
          </text>
        </g>
      ))}
      <polyline points={curve.join(" ")} fill="none" stroke={hue(FIRST_HUE)} strokeWidth={2.5} />
      <line
        x1={x(shown.noticeable_g)}
        y1={y(NOTICED)}
        x2={x(shown.noticeable_g)}
        y2={CURVE.bottom}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <circle
        data-testid="chosen"
        cx={x(hand.more_g)}
        cy={y(shown.right)}
        r={5.5}
        fill={hue(SECOND_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      {ticks.map((g) => (
        <text key={g} x={x(g)} y={CURVE.bottom + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(g, step < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={CURVE.right} y={CURVE.bottom + 36} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.weber.chart.more")}
      </text>
    </svg>
  );
}

/** The trick's chart: its frame, the weights it spans, the highest share, and the weights it names. */
const SHARES = { width: 400, height: 236, left: 46, right: 388, top: 16, bottom: 170, points: 80 } as const;
const SPANS = { from: 8, to: 1500, share: 0.4, named: [10, 100, 1000] } as const;

/** What has to be added for 85 right answers in 100, as a share: high for light things, then level. */
export function ShareView({ hand }: { hand: Hand }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (g: number) =>
    SHARES.left + (Math.log(g / SPANS.from) / Math.log(SPANS.to / SPANS.from)) * (SHARES.right - SHARES.left);
  const y = (share: number) => SHARES.bottom - (share / SPANS.share) * (SHARES.bottom - SHARES.top);
  const more = (g: number) => noticeable(g, hand.spread, hand.floor_g, LIFTED_RIGHT);
  const curve = Array.from({ length: SHARES.points + 1 }, (_, k) => {
    const g = SPANS.from * (SPANS.to / SPANS.from) ** (k / SHARES.points);
    return `${x(g).toFixed(1)},${y(more(g) / g).toFixed(1)}`;
  });
  const measured = [
    [LIGHT_G, LIGHT_SHARE],
    [HEAVY_G, HEAVY_SHARE],
  ];
  return (
    <svg
      viewBox={`0 0 ${SHARES.width} ${SHARES.height}`}
      role="img"
      aria-label={t("experiments.weber.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.1, 0.2, 0.3, 0.4].map((share) => (
        <g key={share}>
          <line
            x1={SHARES.left}
            y1={y(share)}
            x2={SHARES.right}
            y2={y(share)}
            stroke="currentColor"
            opacity={share === 0 ? 1 : 0.2}
          />
          <text x={SHARES.left - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${Math.round(100 * share)} %`}
          </text>
        </g>
      ))}
      <polyline points={curve.join(" ")} fill="none" stroke={hue(FIRST_HUE)} strokeWidth={3} />
      {measured.map(([g, share]) => (
        <circle
          key={g}
          data-testid="measured"
          cx={x(g)}
          cy={y(share)}
          r={5}
          fill="var(--bg-surface-2)"
          stroke={hue(SECOND_HUE)}
          strokeWidth={2.5}
        />
      ))}
      {SPANS.named.map((g) => (
        <g key={g}>
          <line x1={x(g)} y1={SHARES.bottom} x2={x(g)} y2={SHARES.bottom + 5} stroke="currentColor" />
          <text x={x(g)} y={SHARES.bottom + 20} fontSize={12} textAnchor="middle" className="fill-current">
            {grams(g, locale)}
          </text>
          <text
            x={x(g)}
            y={SHARES.bottom + 38}
            fontSize={12}
            fontWeight={700}
            textAnchor="middle"
            className="fill-current"
          >
            {`+${formatNumber(more(g), g < 1000 ? 1 : 0, locale)} g`}
          </text>
        </g>
      ))}
      <text x={SHARES.right} y={SHARES.bottom + 58} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.weber.chart.weight")}
      </text>
    </svg>
  );
}
