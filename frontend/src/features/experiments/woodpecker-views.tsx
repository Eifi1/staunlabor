/**
 * The drawings of the woodpecker's blow: `PeckView`, `BrainView`, `SlowingChart`, `LengthChart`.
 *
 * The page (`woodpecker-page.tsx`) holds the state and the play, `woodpecker-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/woodpecker.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { birds, moment, outcome, tolerableG, type Moment, type Outcome, type Peck } from "./simulate/woodpecker";
import { STAGE, VIEW_FRAME } from "./stage";

const WOOD_HUE = 1;
const BEFORE_HUE = 3;
const BEHIND_HUE = 0;
const BLOW_HUE = 2;
/** The red crown of the black woodpecker. */
const CROWN = "#c62828";
/** The human brain in the model, mm. */
const HUMAN_MM = 151;

/** The head from the side, 1.8 units a millimetre; `surface` is the bark, `axis` the height of the beak. */
const HEAD = { width: 420, height: 250, scale: 1.8, surface: 95, axis: 128, beak: 112, half: 12, skull: 49, deep: 35 };
/** The cushion's room between beak and skull while nothing presses it, mm: more than the 25 mm it is ever squeezed. */
const CUSHION_MM = 30;

/** The cushion as a spring, from the beak's base to the skull. */
function Cushion({ from, to }: { from: number; to: number }) {
  const step = (to - from) / 10;
  const teeth = [1, 3, 5, 7, 9].map(
    (i) => `L${from + i * step},${HEAD.axis + (i % 4 === 1 ? -11 : 11)} L${from + (i + 1) * step},${HEAD.axis}`,
  );
  return <path d={`M${from},${HEAD.axis} ${teeth.join(" ")}`} fill="none" stroke="currentColor" strokeWidth={2.5} />;
}

/** The bird's head at one moment, its beak's tip at `tip`; its neck leads out of the picture. */
function Bird({ tip, gap }: { tip: number; gap: number }) {
  const { axis, beak, half, skull, deep } = HEAD;
  const base = tip + beak;
  const x = base + gap + skull - 6;
  return (
    <g>
      <path
        d={`M${x + 16},${axis + 12} Q${x + 46},${axis + 70} 400,${HEAD.height + 20}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={50}
      />
      <polygon
        points={`${tip},${axis} ${base},${axis - half} ${base},${axis + half}`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {gap > 0 && <Cushion from={base} to={x - skull + 1} />}
      <ellipse cx={x} cy={axis} rx={skull} ry={deep} className="fill-current" />
      <path d={`M${x - 40},${axis - 20} A${skull},${deep} 0 0 1 ${x + 40},${axis - 20} Z`} fill={CROWN} />
      <circle cx={x - 18} cy={axis - 7} r={6.5} fill="#f4e9c1" />
      <circle cx={x - 18} cy={axis - 7} r={3} fill="#111111" />
    </g>
  );
}

/**
 * The blow from the side, the trunk cut open: the beak flies up, drives in and stops; a cushion, if there is one, is squeezed between
 * beak and skull. `clock` in ms after the beak touches. Above it the hole, the deceleration and the time.
 */
export function PeckView({ peck, now, clock }: { peck: Peck; now: Moment; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, scale, surface } = HEAD;
  const tip = surface - scale * (clock < 0 ? now.way_mm : now.depth_mm);
  const gap = peck.give_mm > 0 ? scale * (CUSHION_MM - now.squeeze_mm) : 0;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.woodpecker.view_peck")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={36} width={surface} height={height - 36} fill={hue(WOOD_HUE)} fillOpacity={0.35} />
      <rect x={surface - 6} y={36} width={6} height={height - 36} fill={hue(WOOD_HUE)} />
      {[18, 38, 58, 76].map((x) => (
        <line key={x} x1={x} y1={36} x2={x} y2={height} stroke={hue(WOOD_HUE)} strokeOpacity={0.6} />
      ))}
      <Bird tip={tip} gap={gap} />
      <g fontSize={14} className="fill-current tabular-nums">
        <text x={8} y={23}>
          {`${t("experiments.woodpecker.scene.hole")} ${formatNumber(now.depth_mm, 1, locale)}\u00a0mm`}
        </text>
        <text x={225} y={23} textAnchor="middle">
          {`${formatNumber(now.slowing_g, 0, locale)}\u00a0g`}
        </text>
        <text x={412} y={23} textAnchor="end">
          {`${formatNumber(clock, 1, locale)}\u00a0ms`}
        </text>
      </g>
    </svg>
  );
}

/** Two brains side by side, 1.25 units a millimetre. */
const BRAINS = { width: 420, height: 224, scale: 1.25, bird: 105, human: 310, middle: 106, flat: 0.7 };

/** One brain, coloured from the side of the blow (left) to the other as strongly as its pressure is near the threshold. */
function BrainShape({ x, mm, share, name }: { x: number; mm: number; share: number; name: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { scale, middle, flat } = BRAINS;
  const rx = (mm * scale) / 2;
  const shape = { cx: x, cy: middle, rx, ry: rx * flat };
  return (
    <g fontSize={14} textAnchor="middle" className="fill-current tabular-nums">
      <text x={x} y={20}>{`${name}: ${formatNumber(mm, 0, locale)}\u00a0mm`}</text>
      <ellipse {...shape} fill="url(#woodpecker-pressure)" fillOpacity={Math.min(1, share)} />
      <ellipse {...shape} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={x} y={203}>
        {`${formatNumber(100 * share, 0, locale)}\u00a0% ${t("experiments.woodpecker.scene.of_threshold")}`}
      </text>
    </g>
  );
}

/** The bird's brain and a human one in the same blow at the same moment, both to one scale. */
export function BrainView({ peck, shown, now }: { peck: Peck; shown: Outcome; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  // How much of its largest value the deceleration has now, and with it the pressure.
  const part = now.slowing_g / shown.slowing_g;
  return (
    <svg
      viewBox={`0 0 ${BRAINS.width} ${BRAINS.height}`}
      role="img"
      aria-label={t("experiments.woodpecker.view_brains")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="woodpecker-pressure">
          <stop offset="0" stopColor={hue(BEFORE_HUE)} />
          <stop offset="0.5" stopColor={hue(BEFORE_HUE)} stopOpacity={0} />
          <stop offset="0.5" stopColor={hue(BEHIND_HUE)} stopOpacity={0} />
          <stop offset="1" stopColor={hue(BEHIND_HUE)} />
        </linearGradient>
      </defs>
      <BrainShape
        x={BRAINS.bird}
        mm={peck.brain_mm}
        share={part * shown.share}
        name={t("experiments.woodpecker.scene.bird")}
      />
      <BrainShape
        x={BRAINS.human}
        mm={HUMAN_MM}
        share={part * shown.human_share}
        name={t("experiments.woodpecker.scene.human")}
      />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 210, left: 40, right: 310, top: 26, base: 172 };

/** A chart's two axes, their titles and marks. */
function Axes({
  titles,
  xs,
  ys,
}: {
  titles: { x: string; y: string };
  xs: readonly (readonly [number, string])[];
  ys: readonly (readonly [number, string])[];
}) {
  const { left, right, top, base } = CHART;
  return (
    <g fontSize={10} className="fill-current">
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <text x={4} y={14}>
        {titles.y}
      </text>
      <text x={(left + right) / 2} y={base + 30} textAnchor="middle">
        {titles.x}
      </text>
      {ys.map(([y, word]) => (
        <text key={y} x={left - 5} y={y + 3.5} textAnchor="end">
          {word}
        </text>
      ))}
      {xs.map(([x, word]) => (
        <text key={x} x={x} y={base + 14} textAnchor="middle">
          {word}
        </text>
      ))}
    </g>
  );
}

/** How the deceleration rises until the head stands, with the human threshold; dashed the same blow with a stiff head. */
export function SlowingChart({ peck, clock }: { peck: Peck; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = outcome(peck);
  const stiff = outcome({ ...peck, give_mm: 0 });
  const human = shown.slowing_g / shown.human_share;
  const { left, right, top, base } = CHART;
  // Half as long again as the blow: there stands the threshold's name, clear of the curve.
  const x = (ms: number) => left + (ms / (1.5 * shown.stop_ms)) * (right - left);
  const highest = 1.14 * Math.max(stiff.slowing_g, human);
  const y = (g: number) => base - (g / highest) * (base - top);
  const course = (blow: Peck, stop: number) =>
    Array.from({ length: 41 }, (_, i) => (i / 40) * stop)
      .map((ms) => `${x(ms).toFixed(1)},${y(moment(blow, ms).slowing_g).toFixed(1)}`)
      .join(" ");
  const at = Math.min(Math.max(clock, 0), shown.stop_ms);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.woodpecker.view_slowing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        titles={{ x: t("experiments.woodpecker.chart.time"), y: t("experiments.woodpecker.chart.slowing") }}
        xs={[
          [x(0), "0"],
          [x(shown.stop_ms), `${formatNumber(shown.stop_ms, 1, locale)}\u00a0ms`],
        ]}
        ys={[
          [y(0), "0"],
          [y(shown.slowing_g), formatNumber(shown.slowing_g, 0, locale)],
        ]}
      />
      <line x1={left} y1={y(human)} x2={right} y2={y(human)} stroke={hue(BEFORE_HUE)} strokeWidth={1.8} />
      <text x={right} y={y(human) - 5} fontSize={10} textAnchor="end" className="fill-current">
        {`${t("experiments.woodpecker.scene.human")}: ${formatNumber(human, 0, locale)}\u00a0g`}
      </text>
      {peck.give_mm > 0 && (
        <polyline
          points={course({ ...peck, give_mm: 0 }, stiff.stop_ms)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />
      )}
      <polyline points={course(peck, shown.stop_ms)} fill="none" stroke={hue(BLOW_HUE)} strokeWidth={2.6} />
      <circle cx={x(at)} cy={y(moment(peck, at).slowing_g)} r={4.5} fill={hue(BLOW_HUE)} />
    </svg>
  );
}

/** The trick's chart: brain lengths up to 160 mm, decelerations up to 1000 g. */
const LENGTHS = { longest: 160, highest: 1000 };

/**
 * What a brain bears by its length: the curve is the human threshold's pressure, under it the hardest blow filmed of each of the three
 * species, on it the human brain. Names stand at the upper right, where neither curve nor dots come.
 */
export function LengthChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (mm: number) => left + (mm / LENGTHS.longest) * (right - left);
  const y = (g: number) => base - (g / LENGTHS.highest) * (base - top);
  // The curve leaves the chart at 1000 g, at the brain 1000 times as short as one that bears 1 g.
  const shortest = tolerableG(100) / 10;
  const curve = Array.from({ length: 61 }, (_, i) => shortest * (LENGTHS.longest / shortest) ** (i / 60))
    .map((mm) => `${x(mm).toFixed(1)},${y(tolerableG(Math.min(mm, LENGTHS.longest))).toFixed(1)}`)
    .join(" ");
  const dots = [
    ...birds().map((bird, i) => ({ ...bird, colour: hue([BLOW_HUE, BEHIND_HUE, WOOD_HUE][i]) })),
    { key: "human", brain_mm: HUMAN_MM, slowing_g: tolerableG(HUMAN_MM), colour: hue(BEFORE_HUE) },
  ];
  const marks = (values: readonly number[], at: (v: number) => number) =>
    values.map((v) => [at(v), formatNumber(v, 0, locale)] as const);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.woodpecker.view_length")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${left},${base} ${left},${top} ${curve} ${right},${base}`}
        fill={hue(BLOW_HUE)}
        fillOpacity={0.12}
      />
      <polyline points={curve} fill="none" stroke="currentColor" strokeWidth={2.2} />
      <Axes
        titles={{ x: t("experiments.woodpecker.chart.length"), y: t("experiments.woodpecker.chart.slowing") }}
        xs={marks([0, 50, 100, 150], x)}
        ys={marks([0, 500, 1000], y)}
      />
      {dots.map(({ key, brain_mm, slowing_g, colour }, i) => (
        <g key={key}>
          <circle cx={x(brain_mm)} cy={y(slowing_g)} r={4.5} fill={colour} stroke="currentColor" />
          <circle cx={150} cy={36 + 15 * i} r={4.5} fill={colour} stroke="currentColor" />
          <text x={160} y={39.5 + 15 * i} fontSize={10} className="fill-current">
            {t(`experiments.woodpecker.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
