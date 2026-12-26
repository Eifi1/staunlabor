/**
 * The drawings of the Sun on the scales: `ScalesView`, the measured path with the trial weight's companion and the scales beside it;
 * `LawChart`, what goes round four bodies, each body one straight line.
 *
 * Apart from `weighsun-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `weighsun-sections.tsx` the text below it. Every number drawn is the port's (`simulate/weighsun.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { lapOfD, SATELLITES, SYSTEMS, weighedKg, type SystemName } from "./simulate/weighsun";
import { STAGE, VIEW_FRAME } from "./stage";

const SEEN_HUE = 0;
const TRIAL_HUE = 1;
const COLOURS = { sun: "#f5b83d", hole: "#000000" };

/** The laps both companions have made. */
export interface Laps {
  seen: number;
  trial: number;
}

/** The path on the left, the scales on the right; the path's radius grows with the root of the distance, to stay in its place. */
const VIEW = { width: 400, height: 302 };
const PATH = { x: 125, y: 145, radius: 80 };
const BEAM = { x: 312, y: 92, half: 52, string: 46, pan: 21, foot: 222, words: 246, steepest: 16, perTenfold: 14 };
const LEGEND = { y: 290, dot: 16, first: 30, ring: 176, second: 192 };
/** From this share on, the heavier body's own circle is wide enough to be drawn. */
const DRAWN_SHARE = 0.1;

/** A place on a circle after `laps`: from the top, against the clock, as the planets go seen from the north. */
function placeOf(radius: number, laps: number): [number, number] {
  const angle = 2 * Math.PI * laps;
  return [PATH.x - radius * Math.sin(angle), PATH.y - radius * Math.cos(angle)];
}

/** The body that is weighed: the Sun yellow, the hole black, the others in the ink. */
function Body({ system, x, y, r }: { system: SystemName; x: number; y: number; r: number }) {
  if (system === "earth" || system === "jupiter")
    return <circle cx={x} cy={y} r={r} className="fill-current" stroke="var(--bg-surface-2)" />;
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill={system === "hole" ? COLOURS.hole : COLOURS.sun}
      stroke="currentColor"
      strokeWidth={1.5}
    />
  );
}

/** One pan under the beam's end, with what lies on it. */
function Pan({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const floor = y + BEAM.string;
  return (
    <g>
      <path
        d={`M${x - BEAM.pan},${floor} L${x},${y} L${x + BEAM.pan},${floor}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {children}
      <line
        x1={x - BEAM.pan - 3}
        y1={floor}
        x2={x + BEAM.pan + 3}
        y2={floor}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The scales: the body on the left, the trial weight on the right, the beam tilted by the logarithm of their ratio. */
function Scales({ system, ratio }: { system: SystemName; ratio: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const degrees = Math.max(-BEAM.steepest, Math.min(BEAM.steepest, BEAM.perTenfold * Math.log10(ratio)));
  const angle = (degrees * Math.PI) / 180;
  const [dx, dy] = [BEAM.half * Math.cos(angle), BEAM.half * Math.sin(angle)];
  const [left, right] = [
    { x: BEAM.x - dx, y: BEAM.y - dy },
    { x: BEAM.x + dx, y: BEAM.y + dy },
  ];
  return (
    <g>
      <line x1={BEAM.x} y1={BEAM.y} x2={BEAM.x} y2={BEAM.foot} stroke="currentColor" strokeWidth={4} />
      <line x1={BEAM.x - 30} y1={BEAM.foot} x2={BEAM.x + 30} y2={BEAM.foot} stroke="currentColor" strokeWidth={4} />
      <line x1={left.x} y1={left.y} x2={right.x} y2={right.y} stroke="currentColor" strokeWidth={4} />
      <circle cx={BEAM.x} cy={BEAM.y} r={5} className="fill-current" />
      <Pan {...left}>
        <Body system={system} x={left.x} y={left.y + BEAM.string - 12} r={11} />
      </Pan>
      <Pan {...right}>
        <rect
          x={right.x - 10}
          y={right.y + BEAM.string - 21}
          width={20}
          height={20}
          rx={2}
          fill={hue(TRIAL_HUE)}
          stroke="currentColor"
        />
      </Pan>
      <text x={BEAM.x - BEAM.half} y={BEAM.words} fontSize={14} textAnchor="middle" className="fill-current">
        {t(`experiments.weighsun.scene.${system}`)}
      </text>
      <text x={BEAM.x + BEAM.half} y={BEAM.words} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.weighsun.scene.trial")}
      </text>
    </g>
  );
}

/**
 * The body with its measured companion, a full dot, and the one that would go round the trial weight at the same distance, a ring; both
 * left the top together. Beside them the scales. Of a double star both stars go round, and the trial has a ring for each.
 */
export function ScalesView({
  system,
  stretch,
  ratio,
  laps,
}: {
  system: SystemName;
  /** The distance over the measured one. */
  stretch: number;
  /** The trial weight over the right one. */
  ratio: number;
  laps: Laps;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const radius = PATH.radius * Math.sqrt(stretch);
  const { share } = SYSTEMS[system];
  const both = share > DRAWN_SHARE;
  const [outer, inner] = both ? [(1 - share) * radius, share * radius] : [radius, 0];
  const seen = placeOf(outer, laps.seen);
  const trial = placeOf(outer, laps.trial);
  const heavy = placeOf(inner, laps.seen + 0.5);
  const trialHeavy = placeOf(inner, laps.trial + 0.5);
  const ring = { fill: "none", stroke: hue(TRIAL_HUE), strokeWidth: 3 };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.weighsun.view_scales")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={PATH.x} cy={PATH.y} r={outer} fill="none" stroke="currentColor" opacity={0.5} />
      {both && (
        <>
          <circle cx={PATH.x} cy={PATH.y} r={inner} fill="none" stroke="currentColor" opacity={0.5} />
          <path
            d={`M${PATH.x - 4},${PATH.y} h8 M${PATH.x},${PATH.y - 4} v8`}
            stroke="currentColor"
            strokeWidth={1.5}
            fill="none"
          />
        </>
      )}
      <line
        x1={PATH.x}
        x2={PATH.x}
        y1={PATH.y - outer - 7}
        y2={PATH.y - outer + 7}
        stroke="currentColor"
        strokeWidth={2}
      />
      <Body system={system} x={heavy[0]} y={heavy[1]} r={both ? 9 : 16} />
      <circle cx={seen[0]} cy={seen[1]} r={6} fill={hue(SEEN_HUE)} />
      <circle cx={trial[0]} cy={trial[1]} r={10} {...ring} />
      {both && <circle cx={trialHeavy[0]} cy={trialHeavy[1]} r={13} {...ring} />}
      <Scales system={system} ratio={ratio} />
      <circle cx={LEGEND.dot} cy={LEGEND.y - 5} r={6} fill={hue(SEEN_HUE)} />
      <text x={LEGEND.first} y={LEGEND.y} fontSize={14} className="fill-current">
        {t("experiments.weighsun.scene.seen")}
      </text>
      <circle cx={LEGEND.ring} cy={LEGEND.y - 5} r={8} {...ring} />
      <text x={LEGEND.second} y={LEGEND.y} fontSize={14} className="fill-current">
        {t("experiments.weighsun.scene.round_trial")}
      </text>
    </svg>
  );
}

/** Distance to the right and the lap upwards, each a power of ten a step: km from 10^5.4 to 10^11.5, days from 1 to 100 000. */
const CHART = { width: 400, height: 322, left: 58, right: 390, top: 46, base: 272 };
const KM = { least: 5.4, most: 11.5 };
const DAYS = { least: 0, most: 5 };
const CENTRES = ["earth", "jupiter", "sun", "hole"] as const;

const chartX = (power: number) => CHART.left + ((power - KM.least) / (KM.most - KM.least)) * (CHART.right - CHART.left);
const chartY = (power: number) =>
  CHART.base - ((power - DAYS.least) / (DAYS.most - DAYS.least)) * (CHART.base - CHART.top);

/** A body's line from the chart's one edge to the other, as powers of ten of km and days: the lap goes with the distance to 3/2. */
function lineOf(centre: (typeof CENTRES)[number]) {
  const [km, days] = SATELLITES[centre][0];
  const mass = weighedKg(km, days);
  const at = (power: number) => Math.log10(lapOfD(10 ** power, mass));
  const reach = (lap: number) => Math.min(KM.most, Math.max(KM.least, KM.least + (lap - at(KM.least)) / 1.5));
  const [from, to] = [reach(DAYS.least), reach(DAYS.most)];
  return { from: [from, at(from)], to: [to, at(to)] } as const;
}

/** Everything that goes round the same body lies on one line; how far left the line lies says how light the body is. */
export function LawChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.weighsun.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.weighsun.view_law")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={18} fontSize={14} className="fill-current">
        {words("lap")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 1, 2, 3, 4, 5].map((power) => (
        <g key={power}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={chartY(power)}
            y2={chartY(power)}
            stroke="currentColor"
            opacity={0.15}
          />
          <text x={CHART.left - 6} y={chartY(power) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(10 ** power, 0, locale)}
          </text>
        </g>
      ))}
      {[6, 7, 8, 9, 10, 11].map((power) => (
        <g key={power}>
          <line x1={chartX(power)} x2={chartX(power)} y1={CHART.base} y2={CHART.base + 5} stroke="currentColor" />
          <text x={chartX(power)} y={CHART.base + 20} fontSize={14} textAnchor="middle" className="fill-current">
            {`10${superscriptNumber(power)}`}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={14} textAnchor="end" className="fill-current">
        {words("distance")}
      </text>
      {CENTRES.map((centre, k) => {
        const { from, to } = lineOf(centre);
        return (
          <g key={centre}>
            <line
              x1={chartX(from[0])}
              y1={chartY(from[1])}
              x2={chartX(to[0])}
              y2={chartY(to[1])}
              stroke={hue(k)}
              strokeWidth={2}
            />
            {SATELLITES[centre].map(([km, days]) => (
              <circle key={km} cx={chartX(Math.log10(km))} cy={chartY(Math.log10(days))} r={4.5} fill={hue(k)} />
            ))}
            {centre === "hole" ? (
              <text x={chartX(9.2)} y={chartY(0.35)} fontSize={13} className="fill-current">
                {words(centre)}
              </text>
            ) : (
              <text x={chartX(to[0])} y={CHART.top - 8} fontSize={13} textAnchor="middle" className="fill-current">
                {words(centre)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
