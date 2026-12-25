/**
 * The drawings of the page of the spark from a crystal: `IgniterView`, `VoltChart`, `TrickView`.
 *
 * Apart from `piezolighter-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `piezolighter-sections.tsx` the text below it. Every number drawn is the port's (`simulate/piezolighter.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FORCES_N, SPRING_M, acrossV, figures, type IgniterFigures, type Strike } from "./simulate/piezolighter";
import { STAGE, VIEW_FRAME } from "./stage";

const ROD_HUE = 0;
const OPEN_HUE = 4;
const SPARK_HUE = 1;
const FLAME = "#f08a24";
const FLAME_CORE = "#ffd35c";

/** A voltage in kV, with a second digit below one. */
export const kv = (volts: number, locale: string) => formatNumber(volts / 1000, volts < 1000 ? 2 : 1, locale);

/** The scene: rod and gap at one scale, `mm` units a millimetre; the hammer touches the rod's cap at `contact`. */
const SCENE = { width: 560, height: 240, mid: 116, rod: 172, cap: 6, contact: 166, gap: 440, mm: 8, back: 70 };

/** The spring from the wall to the hammer's back, `x` its right end. */
function springPath(x: number): string {
  const turns = 12;
  const points = Array.from({ length: turns - 1 }, (_, i) => {
    const at = 16 + ((i + 1) / turns) * (x - 16);
    return `${at.toFixed(1)},${SCENE.mid + (i % 2 ? 11 : -11)}`;
  });
  return `M16,${SCENE.mid} L${points.join(" L")} L${x.toFixed(1)},${SCENE.mid}`;
}

/** The hammer and its spring, tensioned by `back` from naught to one. */
function Hammer({ back }: { back: number }) {
  const front = SCENE.contact - SCENE.back * back;
  return (
    <g stroke="currentColor" strokeWidth={2}>
      <line x1={14} y1={SCENE.mid - 26} x2={14} y2={SCENE.mid + 26} strokeWidth={5} />
      <path d={springPath(front - 40)} fill="none" />
      <rect x={front - 40} y={SCENE.mid - 20} width={40} height={40} rx={4} fill="currentColor" fillOpacity={0.45} />
    </g>
  );
}

/** A thumb laid straight on the rod. */
function Thumb() {
  const { mid, contact } = SCENE;
  return (
    <g stroke="currentColor" strokeWidth={2}>
      <path d={`M20,${mid - 20} H${contact - 20} a20,20 0 0 1 0,40 H20`} fill="currentColor" fillOpacity={0.15} />
      <path d={`M${contact - 46},${mid - 20} v8 q0,6 8,6 h22 q12,0 12,-9`} fill="none" />
    </g>
  );
}

/** The zigzag between the needles' tips. */
function sparkPath(from: number, to: number): string {
  const sway = [0, -7, 5, -4, 8, -6, 3, 0];
  return sway
    .map((dy, i) => `${i ? "L" : "M"}${(from + (i / (sway.length - 1)) * (to - from)).toFixed(1)},${SCENE.mid + dy}`)
    .join(" ");
}

/** What the scene shows of this moment. */
export interface Moment {
  /** The force on the rod now, N. */
  force: number;
  /** How far the hammer is drawn back, naught to one. */
  back: number;
  /** How brightly the spark is drawn, naught to one, and whether the gas burns. */
  spark: number;
  burning: boolean;
}

/**
 * The igniter from the side: the hammer on its spring at the left (or the thumb), the rod it strikes, the wires from the
 * rod's two ends to the gap at the right.
 */
export function IgniterView({
  strike,
  shown,
  moment,
  thumb,
}: {
  strike: Strike;
  shown: IgniterFigures;
  moment: Moment;
  thumb: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { mid, rod, cap, mm } = SCENE;
  const long = strike.length_mm * mm;
  const half = (strike.diameter_mm * mm) / 2;
  const end = rod + long + cap;
  const left = SCENE.gap - (strike.gap_mm * mm) / 2;
  const right = SCENE.gap + (strike.gap_mm * mm) / 2;
  const volts = acrossV(strike, moment.force);
  const charged = 0.12 + 0.88 * Math.min(1, volts / shown.breakdown_v);
  const word = (x: number, y: number, text: string) => (
    <text x={x} y={y} textAnchor="middle" fontSize={16} className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.piezolighter.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {moment.burning && (
        <g>
          <path
            d={`M${SCENE.gap},${mid - 92} q30,46 18,72 q-18,18 -36,0 q-12,-26 18,-72 Z`}
            fill={FLAME}
            fillOpacity={0.85}
          />
          <path d={`M${SCENE.gap},${mid - 54} q14,20 8,34 q-8,8 -16,0 q-6,-14 8,-34 Z`} fill={FLAME_CORE} />
        </g>
      )}
      <g stroke="currentColor" strokeWidth={2} fill="none">
        <path d={`M${end},${mid} H${left - 18}`} />
        <path d={`M${right + 18},${mid} H532 V212 H${rod - cap / 2} V${mid + half + 3}`} />
      </g>
      <path d={`M${left - 18},${mid - 4} L${left},${mid} L${left - 18},${mid + 4} Z`} fill="currentColor" />
      <path d={`M${right + 18},${mid - 4} L${right},${mid} L${right + 18},${mid + 4} Z`} fill="currentColor" />
      <rect x={rod} y={mid - half} width={long} height={2 * half} fill={hue(ROD_HUE)} fillOpacity={0.4} />
      {[rod - cap, rod + long].map((x) => (
        <rect key={x} x={x} y={mid - half - 3} width={cap} height={2 * half + 6} fill="currentColor" />
      ))}
      <g fontSize={20} fontWeight={700} textAnchor="middle" className="fill-primary" opacity={charged}>
        <text x={rod + 11} y={mid + 7}>
          +
        </text>
        <text x={rod + long - 11} y={mid + 7}>
          −
        </text>
      </g>
      {thumb ? <Thumb /> : <Hammer back={moment.back} />}
      {moment.spark > 0 && (
        <path
          d={sparkPath(left, right)}
          fill="none"
          stroke={hue(SPARK_HUE)}
          strokeWidth={3}
          strokeLinejoin="round"
          opacity={moment.spark}
        />
      )}
      {word(88, mid - 40, `${formatNumber(moment.force, 0, locale)} N`)}
      {word(rod + long / 2, mid - half - 14, `${kv(volts, locale)} kV`)}
      {word(SCENE.gap, mid + 34, `${formatNumber(strike.gap_mm, 1, locale)} mm`)}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 204, left: 44, right: 302, base: 176, top: 44 };

/** The sawtooth up to `force`, as points of force and voltage. */
function sawtooth(strike: Strike, shown: IgniterFigures, force: number): [number, number][] {
  const points: [number, number][] = [[0, 0]];
  const passed = Math.floor(force / shown.spark_n);
  for (let k = 1; k <= passed; k++) {
    points.push([k * shown.spark_n, shown.breakdown_v], [k * shown.spark_n, 0]);
  }
  points.push([force, acrossV(strike, force)]);
  return points;
}

/** The voltage over the force: up to now, what it would be without a spark, and where the gap breaks down. */
export function VoltChart({ strike, shown, force }: { strike: Strike; shown: IgniterFigures; force: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.piezolighter.chart.${key}`);
  const [, most] = FORCES_N;
  const limit = shown.breakdown_v;
  const high = 1.3 * limit;
  const x = (n: number) => CHART.left + (n / most) * (CHART.right - CHART.left);
  const y = (volts: number) => CHART.base - (volts / high) * (CHART.base - CHART.top);
  const steep = shown.open_v / strike.force_n;
  // The straight line leaves the chart at its top or at its right edge.
  const leaves = Math.min(most, high / steep);
  const line = sawtooth(strike, shown, force)
    .map(([n, volts]) => `${x(n).toFixed(1)},${y(volts).toFixed(1)}`)
    .join(" ");
  const legend = [
    { key: "across", at: CHART.left, row: 12, colour: hue(ROD_HUE), dash: undefined, width: 3 },
    { key: "open", at: CHART.left + 130, row: 12, colour: hue(OPEN_HUE), dash: "5 3", width: 1.8 },
    { key: "limit", at: CHART.left, row: 27, colour: "currentColor", dash: "1.5 3", width: 1.5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.piezolighter.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(limit)}
        x2={CHART.right}
        y2={y(limit)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="1.5 3"
      />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(leaves)}
        y2={y(leaves * steep)}
        stroke={hue(OPEN_HUE)}
        strokeWidth={1.8}
        strokeDasharray="5 3"
      />
      <polyline points={line} fill="none" stroke={hue(ROD_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={x(force)} cy={y(acrossV(strike, force))} r={4.5} fill={hue(ROD_HUE)} />
      {legend.map((entry) => (
        <g key={entry.key}>
          <line
            x1={entry.at}
            y1={entry.row}
            x2={entry.at + 14}
            y2={entry.row}
            stroke={entry.colour}
            strokeWidth={entry.width}
            strokeDasharray={entry.dash}
          />
          <text x={entry.at + 18} y={entry.row + 3} fontSize={9} className="fill-current">
            {c(entry.key)}
          </text>
        </g>
      ))}
      {[0, limit / 2, limit].map((volts) => (
        <text key={volts} x={CHART.left - 5} y={y(volts) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(volts / 1000, Number.isInteger(volts / 1000) ? 0 : 1, locale)}${volts === limit ? " kV" : ""}`}
        </text>
      ))}
      {[0, 500, 1000, 1500, 2000].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${n}${n === most ? " N" : ""}`}
        </text>
      ))}
    </svg>
  );
}

/** The trick's drawing in its own units: bars on logarithmic scales, a tenfold as long everywhere. */
const TRICK = { width: 330, height: 150, bars: 74, tenfold: 40, tall: 14 };
/** Where the bars start: a newton, a thousandth of a millimetre. */
const LEAST = { newton: 1, millimetre: 1e-3 };

/** The same push twice: far with little force on the button, hardly at all with much force on the rod. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.piezolighter.trick.${key}`);
  const force_n = 1000;
  const struck = figures({ force_n, length_mm: 16, diameter_mm: 6.5, gap_mm: 3 });
  const rows = [
    { key: "thumb", top: 16, force: FORCES_N[0], path: 1000 * SPRING_M, digits: 0 },
    { key: "hammer", top: 86, force: force_n, path: struck.squeeze_um / 1000, digits: 4 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.piezolighter.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row) => {
        const bars = [
          { key: "force", y: row.top + 8, tenfolds: Math.log10(row.force / LEAST.newton), colour: hue(OPEN_HUE) },
          { key: "path", y: row.top + 28, tenfolds: Math.log10(row.path / LEAST.millimetre), colour: hue(ROD_HUE) },
        ];
        const values: Record<string, string> = {
          force: `${formatNumber(row.force, 0, locale)} N`,
          path: `${formatNumber(row.path, row.digits, locale)} mm`,
        };
        return (
          <g key={row.key} fontSize={10} className="fill-current">
            <text x={8} y={row.top} fontWeight={600}>
              {c(row.key)}
            </text>
            {bars.map((bar) => (
              <g key={bar.key}>
                <text x={8} y={bar.y + 11}>
                  {c(bar.key)}
                </text>
                <rect
                  x={TRICK.bars}
                  y={bar.y}
                  width={bar.tenfolds * TRICK.tenfold}
                  height={TRICK.tall}
                  fill={bar.colour}
                />
                <text x={TRICK.bars + bar.tenfolds * TRICK.tenfold + 6} y={bar.y + 11}>
                  {values[bar.key]}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
