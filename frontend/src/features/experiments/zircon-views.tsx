/**
 * The drawings of the page on the crystal with two clocks: `ClocksView`, `ConcordiaView`,
 * `MeteoritesView`.
 *
 * Apart from `zircon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `zircon-sections.tsx` the text below it, and this file the
 * drawings. Every place drawn is the port's (`simulate/zircon.ts`); how many atoms a crystal
 * shows, and where they sit, is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  fitted,
  GRAINS,
  grown,
  METEORITES,
  parted,
  RATE_235,
  RATE_238,
  ratios,
  SAMPLES,
  type Point,
  type SampleName,
  type Setup,
  type ZirconFigures,
} from "./simulate/zircon";
import { STAGE, VIEW_FRAME } from "./stage";

/** What is looked at: the reader's own crystal, or a spot of a measured one. */
export type Looked = { crystal: "own"; setup: Setup } | { crystal: SampleName; spot: number };

const HUE_238 = 0;
const HUE_235 = 1;

/** The clocks' view in its own units, and one turn of a hand, 10⁶ years. */
const VIEW = { width: 560, height: 254, middle: 280, dials: [95, 465], dialY: 112, radius: 66 } as const;
const TURN_MYR = 5000;

/** One clock: its name over it, a hand that turns once in five thousand million years, its reading under it. */
function Dial({ x, name, myr, reading, hue }: { x: number; name: string; myr: number; reading: string; hue: string }) {
  const { dialY: y, radius } = VIEW;
  const at = (turn: number, r: number) => ({
    x: x + r * Math.sin(2 * Math.PI * turn),
    y: y - r * Math.cos(2 * Math.PI * turn),
  });
  const tip = at(myr / TURN_MYR, 38);
  return (
    <g fontSize={15} className="fill-current" textAnchor="middle">
      <circle cx={x} cy={y} r={radius} fill="none" stroke="currentColor" strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((hour) => {
        const inner = at(hour / 5, radius - 5);
        const outer = at(hour / 5, radius);
        const number = at(hour / 5, radius - 16);
        return (
          <g key={hour}>
            <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="currentColor" strokeWidth={2} />
            <text x={number.x} y={number.y + 5}>
              {hour}
            </text>
          </g>
        );
      })}
      <line x1={x} y1={y} x2={tip.x} y2={tip.y} stroke={hue} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill={hue} />
      <text x={x} y={24} fontSize={14}>
        {name}
      </text>
      <text x={x} y={205}>
        {reading}
      </text>
    </g>
  );
}

const ATOMS = 24;
const COLUMNS = 3;

/**
 * One half of the crystal: so many of its atoms still uranium, so many lead, the rest gone.
 * Which place turns next is a fixed shuffle, so lead stands among uranium.
 */
function Atoms({ x, left, ratio, hue, side }: { x: number; left: number; ratio: number; hue: string; side: string }) {
  const uranium = Math.round(ATOMS * left);
  const lead = Math.min(ATOMS - uranium, Math.round(ATOMS * left * ratio));
  return Array.from({ length: ATOMS }, (_, k) => {
    const rank = (k * 7) % ATOMS;
    const place = { cx: x + 22 * (k % COLUMNS), cy: 62 + 16.5 * Math.floor(k / COLUMNS), r: 5.5 };
    if (rank < uranium) return <circle key={k} {...place} fill={hue} data-part={`uranium-${side}`} />;
    if (rank < uranium + lead) return <circle key={k} {...place} fill="currentColor" data-part={`lead-${side}`} />;
    return (
      <circle key={k} {...place} fill="none" stroke="currentColor" strokeDasharray="2 2" data-part={`gone-${side}`} />
    );
  });
}

/** The crystal between its two clocks: uranium-238 on the left, uranium-235 on the right. */
export function ClocksView({ shown, moment }: { shown: ZirconFigures; moment: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.zircon.clocks.${key}`, o);
  const reading = (myr: number) => v("span", { n: formatNumber(Math.round(myr), 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.zircon.view_clocks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d="M280,10L366,48V190L280,226L194,190V48Z"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <line x1={280} y1={50} x2={280} y2={188} stroke="currentColor" strokeOpacity={0.4} />
      <Atoms x={214} left={shown.left_238} ratio={shown.ratio_238} hue={hue(HUE_238)} side="238" />
      <Atoms x={302} left={shown.left_235} ratio={shown.ratio_235} hue={hue(HUE_235)} side="235" />
      <Dial
        x={VIEW.dials[0]}
        name={v("first")}
        myr={shown.age_238_myr}
        reading={reading(shown.age_238_myr)}
        hue={hue(HUE_238)}
      />
      <Dial
        x={VIEW.dials[1]}
        name={v("second")}
        myr={shown.age_235_myr}
        reading={reading(shown.age_235_myr)}
        hue={hue(HUE_235)}
      />
      <text x={VIEW.middle} y={246} fontSize={15} textAnchor="middle" className="fill-current">
        {moment}
      </text>
    </svg>
  );
}

/** The curve's view in its own units. */
const PLOT = { width: 560, height: 330, left: 62, right: 540, top: 30, base: 284 } as const;
/** The ages between which a measured crystal is shown, 10⁶ years. */
const WINDOWS: Record<SampleName, readonly [number, number]> = { jackhills: [4200, 4500], vermont: [950, 1350] };
/** How far past the reader's crystal the axes go. */
const BEYOND = 1.2;

interface Frame {
  from: Point;
  to: Point;
  /** The ages at the curve's ends, 10⁶ years. */
  ages: readonly [number, number];
}

const onCurve = (myr: number): Point => [grown(RATE_235, myr), grown(RATE_238, myr)];

function frameOf(looked: Looked): Frame {
  if (looked.crystal !== "own") {
    const ages = WINDOWS[looked.crystal];
    return { from: onCurve(ages[0]), to: onCurve(ages[1]), ages };
  }
  const [x, y] = onCurve(looked.setup.age_myr);
  const to: Point = [BEYOND * x, BEYOND * y];
  return { from: [0, 0], to, ages: [0, Math.log1p(to[0]) / RATE_235] };
}

/** Round steps for some `count` marks between two values. */
function marksBetween(from: number, to: number, count: number): number[] {
  const rough = (to - from) / count;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = ten * ([1, 2, 5].find((n) => n * ten >= rough) ?? 10);
  const first = Math.ceil(from / step - 1e-9);
  const last = Math.floor(to / step + 1e-9);
  return Array.from({ length: last - first + 1 }, (_, k) => (first + k) * step);
}

interface Scales {
  x: (v: number) => number;
  y: (v: number) => number;
}

function scalesOf({ from, to }: Frame): Scales {
  return {
    x: (v) => PLOT.left + ((v - from[0]) / (to[0] - from[0])) * (PLOT.right - PLOT.left),
    y: (v) => PLOT.base - ((v - from[1]) / (to[1] - from[1])) * (PLOT.base - PLOT.top),
  };
}

/** The two axes with their numbers and names. */
function PlotAxes({ frame, x, y }: Scales & { frame: Frame }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={15} className="fill-current">
      <path d={`M${PLOT.left},${PLOT.top}V${PLOT.base}H${PLOT.right}`} fill="none" stroke="currentColor" />
      {marksBetween(frame.from[0], frame.to[0], 5).map((v) => (
        <text key={v} x={x(v)} y={PLOT.base + 17} textAnchor="middle">
          {formatSig(v, locale)}
        </text>
      ))}
      {marksBetween(frame.from[1], frame.to[1], 4).map((v) => (
        <text key={v} x={PLOT.left - 6} y={y(v) + 5} textAnchor="end">
          {formatSig(v, locale)}
        </text>
      ))}
      <text x={8} y={17}>
        {t("experiments.zircon.chart.up")}
      </text>
      <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.height - 7} textAnchor="middle">
        {t("experiments.zircon.chart.along")}
      </text>
    </g>
  );
}

/** The curve on which both clocks agree, its ages marked in thousands of millions of years, none under the large dot. */
function Concordia({ frame, own, x, y }: Scales & { frame: Frame; own: Point }) {
  const locale = useLocale();
  const [young, old] = frame.ages;
  const points = Array.from({ length: 101 }, (_, k) => onCurve(young + ((old - young) * k) / 100));
  return (
    <g>
      <polyline
        points={points.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {marksBetween(young, old, 5)
        .filter((myr) => myr > 0)
        .map((myr) => {
          const [a, b] = onCurve(myr);
          const label = formatSig(myr / 1000, locale);
          // Beside the upright axis there is no room for the number, only for the mark.
          const room = x(a) - PLOT.left > 14 + 8 * label.length;
          // The number stands above and left of its mark; where the crystal's dot lies there, below and right.
          const [dx, dy] = [x(a) - x(own[0]), y(b) - y(own[1])];
          const hidden = dx > 0 && dx < 18 + 8 * label.length && dy > -4 && dy < 28;
          return (
            <g key={myr} className="fill-current">
              <circle cx={x(a)} cy={y(b)} r={3.5} />
              {room && (
                <text
                  x={x(a) + (hidden ? 7 : -7)}
                  y={y(b) + (hidden ? 17 : -6)}
                  fontSize={14}
                  textAnchor={hidden ? "start" : "end"}
                >
                  {label}
                </text>
              )}
            </g>
          );
        })}
    </g>
  );
}

/** The points of the rock's grains, the one looked at last. */
function pointsOf(looked: Looked): { grains: readonly Point[]; own: Point } {
  if (looked.crystal !== "own") {
    const grains = SAMPLES[looked.crystal];
    return { grains, own: grains[looked.spot] };
  }
  const { setup } = looked;
  return {
    grains: parted(setup) ? GRAINS.map((lost) => ratios(setup, lost)) : [],
    own: ratios(setup, setup.lost),
  };
}

/** The grains' line with its two ends on the curve, named where they are in sight. */
function GrainsLine({
  grains,
  shown,
  frame,
  x,
  y,
}: Scales & { grains: readonly Point[]; shown: ZirconFigures; frame: Frame }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  if (shown.older_myr === null || shown.younger_myr === null) return null;
  const [slope, start] = fitted(grains);
  const older = onCurve(shown.older_myr);
  const younger = onCurve(shown.younger_myr);
  const inSight = shown.younger_myr >= frame.ages[0];
  // Where the lower end is out of sight the line comes in from the frame's edge.
  const enters = Math.max(frame.from[0], (frame.from[1] - start) / slope);
  const from: Point = inSight ? younger : [enters, start + slope * enters];
  const birth = { x: x(older[0]) + 10, y: y(older[1]) + 16 };
  const low = { x: x(younger[0]), y: y(younger[1]) };
  // In the corner the word stands clear of the line above it; close to the other end, a row lower.
  const corner = low.y + 16 > PLOT.base - 6;
  const crowded = birth.x - low.x < 100 && low.y + 16 - birth.y < 18;
  const loss = corner ? { x: low.x + 52, y: PLOT.base - 6 } : { x: low.x + 10, y: low.y + (crowded ? 34 : 16) };
  return (
    <g stroke={hue(HUE_235)} strokeWidth={2}>
      <line x1={x(from[0])} y1={y(from[1])} x2={x(older[0])} y2={y(older[1])} strokeDasharray="6 4" />
      <circle cx={x(older[0])} cy={y(older[1])} r={7} fill="none" />
      {inSight && <circle cx={low.x} cy={low.y} r={7} fill="none" />}
      <g fontSize={15} className="fill-current" stroke="none">
        <text {...birth}>{t("experiments.zircon.chart.birth")}</text>
        {inSight && <text {...loss}>{t("experiments.zircon.chart.loss")}</text>}
      </g>
    </g>
  );
}

/**
 * One clock's ratio over the other's: the curve on which both agree, the grains of the rock
 * beside it once they have lost lead, their line, and the crystal looked at as the large dot.
 */
export function ConcordiaView({ looked, shown }: { looked: Looked; shown: ZirconFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const frame = frameOf(looked);
  const scales = scalesOf(frame);
  const { x, y } = scales;
  const { grains, own } = pointsOf(looked);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.zircon.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <PlotAxes frame={frame} {...scales} />
      <Concordia frame={frame} own={own} {...scales} />
      <GrainsLine grains={grains} shown={shown} frame={frame} {...scales} />
      {grains.map(([a, b]) => (
        <circle key={`${a}`} cx={x(a)} cy={y(b)} r={4} fill={hue(HUE_235)} data-part="grain" />
      ))}
      <circle cx={x(own[0])} cy={y(own[1])} r={7} fill={hue(HUE_238)} stroke="var(--bg-surface)" strokeWidth={1.5} />
    </svg>
  );
}

/** The meteorites' chart in its own units, and its axes' ends. */
const CHART = { width: 320, height: 190, left: 34, right: 308, base: 156, top: 24 } as const;
const LEADS = { along: 55, up: 40 } as const;

/** Patterson's five meteorites: lead-207 over lead-206, each to lead-204, on their line. */
export function MeteoritesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (v: number) => CHART.left + (v / LEADS.along) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / LEADS.up) * (CHART.base - CHART.top);
  const [slope, start] = fitted(METEORITES);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.zircon.view_meteorites")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={x(6)} y1={y(start + slope * 6)} x2={x(54)} y2={y(start + slope * 54)} stroke={hue(HUE_235)} />
      {METEORITES.map(([a, b]) => (
        <circle key={a} cx={x(a)} cy={y(b)} r={3.5} fill={hue(HUE_238)} />
      ))}
      <g fontSize={9} className="fill-current">
        {[0, 10, 20, 30, 40, 50].map((v) => (
          <text key={v} x={x(v)} y={CHART.base + 11} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {[10, 20, 30, 40].map((v) => (
          <text key={v} x={CHART.left - 4} y={y(v) + 3} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={4} y={11}>
          {t("experiments.zircon.meteorites.up")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.zircon.meteorites.along")}
        </text>
      </g>
    </svg>
  );
}
