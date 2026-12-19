/**
 * The drawings of fire from air's page: `SceneView`, `TempChart`, `TrickChart`.
 *
 * Apart from `piston-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `piston-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/piston.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { OUTSIDE_PA, ZERO_C_K, peakK, type Piston, type PistonRun, type Tinder } from "./simulate/piston";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the closed end, 2.4 px a millimetre along the 10 cm column (the
 *  piston's rod as long again, its handle still in the frame at the start), the axis; across, the
 *  bore drawn wider than to scale, 6 px and 3 px a millimetre, so a 6.5 mm tube is not a line. */
const SCENE = { width: 560, height: 150, end: 30, perMm: 2.4, cy: 80, boreBase: 6, borePerMm: 3, body: 22 };
const AIR_HUE = 4;
const IDEAL_HUE = 1;
const IGNITION_HUE = 3;

const celsius = (k: number) => k - ZERO_C_K;

/** What the drawing shows of a moment: how far in the piston is, the air's temperature and pressure, the time. */
export interface Moment {
  share: number;
  temp_k: number;
  t_s: number;
  /** Whether the tinder has caught: a flash, or for char cloth a glow. */
  lit: boolean;
}

/** The tinder at the piston's face: a tuft of fibres, or, caught, a flash or a glow. */
function Tuft({ x, cy, lit, kind }: { x: number; cy: number; lit: boolean; kind: Tinder }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const fibres = [-4, -1.5, 1, 3.5].map((dy, i) => (
    <path
      key={i}
      d={`M${x},${cy + dy} q-5,${(i % 2 ? 2 : -2).toFixed(0)} -9,${(dy / 2).toFixed(1)}`}
      stroke="currentColor"
      strokeWidth={1}
      fill="none"
    />
  ));
  return (
    <g>
      {lit && <circle cx={x - 6} cy={cy} r={kind === "charcloth" ? 8 : 16} fill={hue(AIR_HUE)} fillOpacity={0.85} />}
      {fibres}
      {lit && (
        <text x={x - 6} y={cy - 22} textAnchor="middle" fontSize={14} fontWeight={700} fill={hue(AIR_HUE)}>
          {t(kind === "charcloth" ? "experiments.piston.play.glow" : "experiments.piston.play.flash")}
        </text>
      )}
    </g>
  );
}

/**
 * The fire piston from the side: the cylinder closed on the left, the air in
 * it tinted as hot as it is, the piston with its rod and handle pushed in to
 * the share of the column the moment has, the tinder at its face, which
 * flashes (or, char cloth, glows) once the air has reached its ignition
 * temperature; the squeeze's mark under the tube, the air's temperature and
 * pressure and the time above it.
 */
export function SceneView({
  piston,
  moment,
  hottest,
  tinder,
}: {
  piston: Piston;
  moment: Moment;
  /** The hottest the drawing's tint reaches: the air squeezed without loss. */
  hottest: number;
  tinder: Tinder;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { end, cy } = SCENE;
  const length = Math.min(240, piston.length_m * 1000 * SCENE.perMm);
  const bore = Math.min(72, SCENE.boreBase + piston.bore_m * 1000 * SCENE.borePerMm);
  // From the piston's face to its handle: longer than the column, so the handle stays outside the tube.
  const rod = length + 8;
  const face = end + length * moment.share;
  const heat = Math.min(1, Math.max(0, (moment.temp_k - piston.room_k) / Math.max(1, hottest - piston.room_k)));
  const pressure = (OUTSIDE_PA * (moment.temp_k / piston.room_k)) / moment.share;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const squeezed = end + length / piston.ratio;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.piston.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={end}
        y={cy - bore / 2}
        width={face - end}
        height={bore}
        fill={hue(AIR_HUE)}
        fillOpacity={0.08 + 0.7 * heat}
      />
      <path
        d={`M${end + length + 6},${cy - bore / 2 - 4} H${end - 4} V${cy + bore / 2 + 4} H${end + length + 6}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <rect x={face} y={cy - bore / 2} width={SCENE.body} height={bore} className="fill-current" fillOpacity={0.45} />
      <line x1={face + 6} y1={cy - bore / 2} x2={face + 6} y2={cy + bore / 2} stroke="currentColor" strokeWidth={2} />
      <rect
        x={face + SCENE.body}
        y={cy - 3}
        width={rod - SCENE.body}
        height={6}
        className="fill-current"
        fillOpacity={0.6}
      />
      <rect x={face + rod} y={cy - 26} width={10} height={52} rx={3} className="fill-current" fillOpacity={0.7} />
      <Tuft x={face - 1} cy={cy} lit={moment.lit} kind={tinder} />
      <line x1={squeezed} y1={cy + bore / 2 + 8} x2={squeezed} y2={cy + bore / 2 + 16} stroke="currentColor" />
      <line
        x1={end}
        y1={cy + bore / 2 + 12}
        x2={end + length}
        y2={cy + bore / 2 + 12}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <text x={squeezed} y={cy + bore / 2 + 29} fontSize={12} textAnchor="middle" className="fill-current">
        {`1/${n(piston.ratio, 1)}`}
      </text>
      <text x={8} y={20} fontSize={15} className="fill-current">
        {`${t("experiments.piston.play.air_short")} ${n(celsius(moment.temp_k), 0)} °C · ${n(pressure / 1e5, 1)} bar`}
      </text>
      <text x={SCENE.width - 8} y={20} fontSize={15} textAnchor="end" className="fill-current">
        {`t = ${timeText(moment.t_s, locale)}`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 146, top: 22 };

/** A time on the chart's axis: milliseconds under a second, seconds above. */
export function timeText(seconds: number, locale: string): string {
  return seconds < 1
    ? `${formatNumber(seconds * 1000, 0, locale)} ms`
    : `${formatNumber(seconds, seconds < 10 ? 1 : 0, locale)} s`;
}

/**
 * The air's temperature through the push and the hold after it, as long
 * again: the run with the wall taking heat, the same push without loss
 * (dashed), the tinder's ignition temperature as a line, the push's end as a
 * dotted mark, and the moment drawn as a dot.
 */
export function TempChart({
  run,
  ideal,
  ignitionK,
  tinder,
  at,
}: {
  run: PistonRun;
  ideal: PistonRun;
  ignitionK: number;
  tinder: Tinder;
  /** The sample the drawing shows. */
  at: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = run.t_s[run.t_s.length - 1];
  const low = celsius(run.temp_k[0]);
  const top = Math.max(celsius(ideal.peak_k), celsius(ignitionK)) * 1.08;
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (k: number) => CHART.base - ((celsius(k) - low) / (top - low)) * (CHART.base - CHART.top);
  const line = (r: PistonRun) => r.t_s.map((s, i) => `${x(s).toFixed(1)},${y(r.temp_k[i]).toFixed(1)}`).join(" ");
  const fire = y(ignitionK);
  const half = x(span / 2);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.piston.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={half}
        y1={CHART.top}
        x2={half}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 3"
      />
      <line x1={CHART.left} y1={fire} x2={CHART.right} y2={fire} stroke={hue(IGNITION_HUE)} strokeWidth={1.5} />
      <polyline points={line(ideal)} fill="none" stroke={hue(IDEAL_HUE)} strokeDasharray="5 3" strokeWidth={1.5} />
      <polyline points={line(run)} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2} />
      <circle cx={x(run.t_s[at])} cy={y(run.temp_k[at])} r={4.5} fill={hue(AIR_HUE)} />
      <text x={CHART.right} y={fire - 4} fontSize={9} textAnchor="end" className="fill-current">
        {`${t(`experiments.piston.play.tinders.${tinder}`)} ${formatNumber(celsius(ignitionK), 0, locale)} °C`}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(low, 0, locale)}
      </text>
      <text x={half} y={CHART.height - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {`${t("experiments.piston.chart.end")} ${timeText(span / 2, locale)}`}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {timeText(span, locale)}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.piston.chart.axis")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units, its squeezes and its pushes' times. */
const TRICK = { width: 320, height: 190, left: 34, right: 308, base: 160, top: 14, most: 30 };
const TRICK_PUSHES_S = [0.01, 0.1, 1, 10] as const;
/** The four pushes' hues: none the ignition line's. */
const TRICK_HUES = [0, 1, 2, 4] as const;
const TRICK_RATIOS = Array.from({ length: TRICK.most }, (_, i) => i + 1);

/**
 * The hottest the air gets against the squeeze, for pushes of a hundredth, a
 * tenth, one and ten seconds, and without loss (dashed): the faster the push,
 * the closer to the dashed curve; cotton's ignition temperature as a line.
 * The page's own piston; the curves are the port's.
 */
export function TrickChart({ piston, ignitionK }: { piston: Piston; ignitionK: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ratios = TRICK_RATIOS;
  const curves = useMemo(
    () => TRICK_PUSHES_S.map((s) => TRICK_RATIOS.map((r) => peakK({ ...piston, ratio: r, stroke_s: s }))),
    [piston],
  );
  const ideal = ratios.map((r) => peakK({ ...piston, ratio: r, wall: "insulates" }));
  const top = celsius(ideal[ideal.length - 1]) * 1.05;
  const low = celsius(piston.room_k);
  const x = (r: number) => TRICK.left + ((r - 1) / (TRICK.most - 1)) * (TRICK.right - TRICK.left);
  const y = (k: number) => TRICK.base - ((celsius(k) - low) / (top - low)) * (TRICK.base - TRICK.top);
  const line = (ks: number[]) => ks.map((k, i) => `${x(ratios[i]).toFixed(1)},${y(k).toFixed(1)}`).join(" ");
  const fire = y(ignitionK);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.piston.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={fire} x2={TRICK.right} y2={fire} stroke={hue(IGNITION_HUE)} strokeWidth={1.5} />
      <polyline points={line(ideal)} fill="none" stroke="currentColor" strokeDasharray="5 3" strokeWidth={1.5} />
      {curves.map((ks, i) => (
        <g key={TRICK_PUSHES_S[i]}>
          <polyline points={line(ks)} fill="none" stroke={hue(TRICK_HUES[i])} strokeWidth={2} />
          <text x={TRICK.right} y={y(ks[ks.length - 1]) - 3} fontSize={8} textAnchor="end" fill={hue(TRICK_HUES[i])}>
            {timeText(TRICK_PUSHES_S[i], locale)}
          </text>
        </g>
      ))}
      <text x={TRICK.right - 40} y={fire + 11} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.piston.play.tinders.cotton")} ${formatNumber(celsius(ignitionK), 0, locale)} °C`}
      </text>
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 0, locale)}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(low, 0, locale)}
      </text>
      <text x={TRICK.left} y={TRICK.height - 8} fontSize={9} className="fill-current">
        1
      </text>
      <text x={TRICK.right} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.piston.trick.axis_ratio")} ${TRICK.most}`}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.piston.chart.axis")}
      </text>
    </svg>
  );
}
