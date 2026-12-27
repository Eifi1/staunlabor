/**
 * The drawings of the page of the stream that breaks into drops: `StreamView`, `GrowthView`, `NeckView`.
 *
 * Apart from `tapbeads-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `tapbeads-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/tapbeads.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { THRESHOLD, ageS, course, downM, growth, radiusM, type Stream, type StreamFigures } from "./simulate/tapbeads";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const MARK_HUE = 1;

/** The stream's picture in its own units: the whole fall on the left, the magnifier on the right. */
const SCENE = { width: 360, height: 400, cx: 108, top: 42, bottom: 368, half: 5, points: 300 };
/** The magnifier's frame, and how much of the stream it holds, in mm from top to bottom. */
const GLASS = { left: 196, right: 350, top: 42, bottom: 368, mm: 30, points: 160 };
const GLASS_X = (GLASS.left + GLASS.right) / 2;
const PER_MM = (GLASS.bottom - GLASS.top) / GLASS.mm;
/** The scale bar in the magnifier, in mm. */
const BAR_MM = 3;

/** One moment of the stream: its outline at any depth, where its connected part ends, and the drops under it. */
interface Moment {
  /** The radius `down` metres under the tap, the ripple on it, m. */
  radius: (down: number) => number;
  end: number;
  drops: number[];
}

/** The stream at `clock` seconds: the ripple's crests leave the tap in time with the drops. */
function momentOf(stream: Stream, shown: StreamFigures, run: readonly number[], clock: number): Moment {
  const { break_s, drops_per_s } = shown;
  const share = (age: number) => {
    const at = Math.min(run.length - 1, (age / break_s) * (run.length - 1));
    const low = Math.floor(at);
    const high = Math.min(run.length - 1, low + 1);
    return Math.exp(run[low] + (run[high] - run[low]) * (at - low));
  };
  const radius = (down: number) => {
    const age = ageS(stream, down);
    const s = share(age);
    const wave = 1 + s * Math.cos(2 * Math.PI * drops_per_s * (clock - age));
    // Thinner on the whole, so that a rippled stretch holds the water of a smooth one.
    return (radiusM(stream, age) * wave) / Math.sqrt(1 + (s * s) / 2);
  };
  // The first neck that has been under way for long enough: there the stream ends.
  const neck = Math.floor(drops_per_s * (clock - break_s) - 0.5) + 0.5;
  const last = clock - neck / drops_per_s;
  const drops: number[] = [];
  for (let k = 0; ; k += 1) {
    const down = downM(stream, last + (k + 0.5) / drops_per_s);
    if (down > stream.height_m) break;
    drops.push(down);
  }
  return { radius, end: Math.min(downM(stream, last), stream.height_m), drops };
}

/** The outline of the stream from `from` to `to`, closed, `x` the middle. */
function outline(
  moment: Moment,
  { from, to, points }: { from: number; to: number; points: number },
  x: number,
  wide: (radius: number) => number,
  y: (down: number) => number,
): string {
  const right: string[] = [];
  const left: string[] = [];
  for (let k = 0; k <= points; k += 1) {
    const down = from + ((to - from) * k) / points;
    const half = wide(moment.radius(down));
    right.push(`${(x + half).toFixed(2)},${y(down).toFixed(2)}`);
    left.unshift(`${(x - half).toFixed(2)},${y(down).toFixed(2)}`);
  }
  return `M${right.join("L")}L${left.join("L")}Z`;
}

/** The ruler's step for a fall, in cm. */
const stepOf = (cm: number) => [1, 2, 5, 10, 20].find((step) => cm / step <= 6) ?? 20;

function Ruler({ height, y }: { height: number; y: (down: number) => number }) {
  const locale = useLocale();
  const cm = height * 100;
  const step = stepOf(cm);
  const ticks = Array.from({ length: Math.floor(cm / step + 1e-9) + 1 }, (_, k) => k * step);
  return (
    <g>
      <line x1={46} y1={SCENE.top} x2={46} y2={SCENE.bottom} stroke="currentColor" />
      <text x={46} y={24} fontSize={12} textAnchor="middle" className="fill-current">
        cm
      </text>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={41} y1={y(tick / 100)} x2={51} y2={y(tick / 100)} stroke="currentColor" />
          <text x={36} y={y(tick / 100) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** What the magnifier holds: the stretch round `look`, to scale. */
function Glass({ moment, shown, look }: { moment: Moment; shown: StreamFigures; look: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const from = look - GLASS.mm / 2000;
  const to = look + GLASS.mm / 2000;
  const y = (down: number) => GLASS.top + (down - from) * 1000 * PER_MM;
  const end = Math.min(moment.end, to);
  const start = Math.max(0, from);
  return (
    <g>
      <clipPath id="tapbeads-glass">
        <rect x={GLASS.left} y={GLASS.top} width={GLASS.right - GLASS.left} height={GLASS.bottom - GLASS.top} rx={6} />
      </clipPath>
      <g clipPath="url(#tapbeads-glass)" fill={hue(WATER_HUE)} fillOpacity={0.75}>
        {end > start && (
          <path
            d={outline(moment, { from: start, to: end, points: GLASS.points }, GLASS_X, (r) => r * 1000 * PER_MM, y)}
          />
        )}
        {moment.drops.map((down, k) => (
          <circle key={k} cx={GLASS_X} cy={y(down)} r={(shown.drop_m / 2) * 1000 * PER_MM} />
        ))}
      </g>
      <rect
        x={GLASS.left}
        y={GLASS.top}
        width={GLASS.right - GLASS.left}
        height={GLASS.bottom - GLASS.top}
        rx={6}
        fill="none"
        stroke={hue(MARK_HUE)}
        strokeWidth={1.5}
      />
      <line
        x1={GLASS.left + 8}
        y1={GLASS.bottom - 10}
        x2={GLASS.left + 8 + BAR_MM * PER_MM}
        y2={GLASS.bottom - 10}
        stroke="currentColor"
        strokeWidth={3}
      />
      <text x={GLASS.left + 8} y={GLASS.bottom - 18} fontSize={12} className="fill-current">
        {`${formatNumber(BAR_MM, 0, locale)}\u00a0mm`}
      </text>
    </g>
  );
}

/**
 * The stream at one moment: on the left from the tap to the basin, drawn too thick, with a ruler; on the right the stretch round
 * `look` metres under the tap to scale. A stream that would only drip is drawn faint.
 */
export function StreamView({
  stream,
  shown,
  look,
  clock,
}: {
  stream: Stream;
  shown: StreamFigures;
  look: number;
  clock: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const run = useMemo(() => course(stream), [stream]);
  const moment = momentOf(stream, shown, run, clock);
  const perM = (SCENE.bottom - SCENE.top) / stream.height_m;
  const y = (down: number) => SCENE.top + down * perM;
  const wide = SCENE.half / (stream.diameter_m / 2);
  // Never so thick that the drops, nearer together than they are thick here, would touch.
  const gap = (shown.stretched * shown.width_m * perM) / 2;
  const dot = Math.min((shown.drop_m / 2) * wide, Math.max(0.8, 0.36 * gap));
  const half = Math.min(GLASS.mm / 2000, stream.height_m / 2) * perM;
  const at = y(look);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tapbeads.view_stream")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ruler height={stream.height_m} y={y} />
      <path
        d={`M${SCENE.cx + 60},8 H${SCENE.cx - 9} V${SCENE.top} H${SCENE.cx + 9} V26 H${SCENE.cx + 60} Z`}
        className="fill-current"
        fillOpacity={0.45}
      />
      <g fill={hue(WATER_HUE)} opacity={shown.kind === "drips" ? 0.35 : 1}>
        <path d={outline(moment, { from: 0, to: moment.end, points: SCENE.points }, SCENE.cx, (r) => r * wide, y)} />
        {moment.drops.map((down, k) => (
          <circle key={k} cx={SCENE.cx} cy={y(down)} r={dot} />
        ))}
        <Glass moment={moment} shown={shown} look={look} />
      </g>
      <rect x={62} y={SCENE.bottom} width={92} height={20} fill={hue(WATER_HUE)} fillOpacity={0.45} />
      <path
        d={`M62,${SCENE.bottom - 10} V${SCENE.bottom + 20} H154 V${SCENE.bottom - 10}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g stroke={hue(MARK_HUE)} fill="none">
        <rect x={SCENE.cx - 12} y={at - half} width={24} height={2 * half} rx={3} strokeWidth={1.5} />
        <path
          d={`M${SCENE.cx + 12},${at - half} L${GLASS.left},${GLASS.top + 4} M${SCENE.cx + 12},${at + half} L${GLASS.left},${GLASS.bottom - 4}`}
          strokeDasharray="3 4"
          strokeOpacity={0.7}
        />
      </g>
    </svg>
  );
}

/** The growth chart in its own units: the ripple's length over a logarithmic track, which holds the longest the sliders give (244 radii). */
const CHART = { width: 360, height: 206, left: 16, right: 346, base: 158, top: 34, from: 1, to: 250 };
const TICKS = [1, 2, 5, 10, 20, 50, 100, 200];

/**
 * How fast a ripple grows, over its length in the stream's radii: naught up to the circumference, most at nine. The thick part is the
 * way of the ripple that breaks the stream, from the tap (ring) to where the neck closes (dot): the fall stretches it.
 */
export function GrowthView({ shown }: { shown: StreamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = growth(shown.fastest);
  const span = Math.log(CHART.to / CHART.from);
  const x = (radii: number) => CHART.left + (Math.log(radii / CHART.from) / span) * (CHART.right - CHART.left);
  const y = (radii: number) => CHART.base - (growth(radii) / most) * (CHART.base - CHART.top);
  const line = (from: number, to: number) =>
    Array.from({ length: 161 }, (_, k) => from * (to / from) ** (k / 160))
      .map((radii) => `${x(radii).toFixed(1)},${y(radii).toFixed(1)}`)
      .join(" ");
  const end = Math.min(CHART.to, shown.stretched);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tapbeads.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={x(THRESHOLD) - CHART.left}
        height={CHART.base - CHART.top}
        className="fill-current"
        fillOpacity={0.08}
      />
      <text x={(CHART.left + x(THRESHOLD)) / 2} y={96} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.tapbeads.chart.short")}
      </text>
      <line
        x1={x(shown.fastest)}
        y1={24}
        x2={x(shown.fastest)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="3 4"
      />
      <text x={x(shown.fastest)} y={17} fontSize={12} textAnchor="middle" className="fill-current">
        {formatNumber(shown.fastest, 1, locale)}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline points={line(CHART.from, CHART.to)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <polyline points={line(shown.wave, end)} fill="none" stroke={hue(MARK_HUE)} strokeWidth={5} strokeOpacity={0.6} />
      <circle
        cx={x(shown.wave)}
        cy={y(shown.wave)}
        r={5}
        fill="var(--bg-surface-2)"
        stroke={hue(MARK_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(end)} cy={y(end)} r={5.5} fill={hue(MARK_HUE)} />
      {TICKS.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} y1={CHART.base} x2={x(tick)} y2={CHART.base + 5} stroke="currentColor" />
          <text x={x(tick)} y={CHART.base + 19} fontSize={12} textAnchor="middle" className="fill-current">
            {tick}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.tapbeads.chart.axis")}
      </text>
    </svg>
  );
}

/** The two streams of the trick: their radius, how high their ripples are, and the two lengths, in units and radii. */
const NECK = { width: 360, height: 226, radius: 22, share: 0.28, left: 20, right: 340 };
const ROWS = [
  { key: "short", radii: 4, y: 66 },
  { key: "long", radii: 9, y: 176 },
] as const;

/** An arrow of water in the stream's middle, from `from` to `to`. */
function Flow({ from, to, y }: { from: number; to: number; y: number }) {
  const back = to > from ? -7 : 7;
  return (
    <path
      d={`M${from},${y} H${to} M${to + back},${y - 5} L${to},${y} L${to + back},${y + 5}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
    />
  );
}

/**
 * Why the length decides: a stream with short ripples, whose bellies are pressed back into the necks, and one with long ones, whose
 * necks are pressed empty into the bellies. The arrows are the water's way.
 */
export function NeckView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const middle = NECK.width / 2;
  return (
    <svg
      viewBox={`0 0 ${NECK.width} ${NECK.height}`}
      role="img"
      aria-label={t("experiments.tapbeads.view_neck")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.map(({ key, radii, y }) => {
        const wave = radii * NECK.radius;
        const half = (x: number) => NECK.radius * (1 - NECK.share * Math.cos((2 * Math.PI * (x - middle)) / wave));
        const xs = Array.from({ length: 161 }, (_, k) => NECK.left + ((NECK.right - NECK.left) * k) / 160);
        const over = xs.map((x) => `${x.toFixed(1)},${(y - half(x)).toFixed(1)}`);
        const under = xs.map((x) => `${x.toFixed(1)},${(y + half(x)).toFixed(1)}`).reverse();
        // Between the neck in the middle and the bellies half a wave to either side.
        const [near, far] = [wave * 0.12, wave * 0.38];
        return (
          <g key={key}>
            <text x={middle} y={y - 40} fontSize={13} textAnchor="middle" className="fill-current">
              {t(`experiments.tapbeads.trick.${key}`)}
            </text>
            <polygon
              points={[...over, ...under].join(" ")}
              fill={hue(WATER_HUE)}
              fillOpacity={0.35}
              stroke={hue(WATER_HUE)}
            />
            {[-1, 1].map((side) => (
              <Flow
                key={side}
                from={middle + side * (key === "long" ? near : far)}
                to={middle + side * (key === "long" ? far : near)}
                y={y}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
