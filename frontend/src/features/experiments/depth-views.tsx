/**
 * The drawings of the depth amplifier's page: `PlanView`, `SeenView`,
 * `DisparityChart`, `ReachChart`, and `ThingShape`, the scene's things.
 *
 * Apart from `depth-page.tsx` from the first line, as every page since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `depth-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logAxis, logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BASE_MAX_M,
  EYES_M,
  disparityCurve,
  reachCurve,
  type DepthFigures,
  type Device,
  type Kind,
  type Seen,
  type Thing,
} from "./simulate/depth";
import { VIEW_FRAME } from "./stage";

export const MIRRORS_HUE = 0;
export const EYES_HUE = 2;
const ACUITY_HUE = 4;

/** What the page plays with: the mirrors, the scene and the thing looked at. */
export interface Build {
  device: Device;
  scene: Thing[];
  chosen: Kind;
}

/** A distance as a reader writes it: metres below a kilometre, kilometres from there. */
export function distanceText(m: number, locale: string): string {
  if (m >= 1000) return `${formatNumber(m / 1000, m >= 100_000 ? 0 : 1, locale)} km`;
  if (m >= 10) return `${formatNumber(m, 0, locale)} m`;
  return `${formatNumber(m, m >= 1 ? 1 : 2, locale)} m`;
}

/** A round length, a power of ten or 1, 2 or 5 times one, without needless digits. */
function roundText(m: number, locale: string): string {
  if (m >= 1000) return `${formatNumber(m / 1000, 0, locale)} km`;
  return `${formatNumber(m, m >= 1 ? 0 : 1, locale)} m`;
}

/**
 * A thing seen from the side: `x` its middle, `ground` its foot, `h` its
 * height, all in the drawing's units. Filled, or as a dashed outline where the
 * brain puts it.
 */
export function ThingShape({
  kind,
  x,
  ground,
  h,
  color,
  ghost = false,
}: {
  kind: Kind;
  x: number;
  ground: number;
  h: number;
  color: string;
  ghost?: boolean;
}) {
  const paint = ghost
    ? { fill: "none", stroke: color, strokeWidth: 1, strokeDasharray: "2 2" }
    : { fill: color, stroke: "none" };
  const top = ground - h;
  if (kind === "tree")
    return (
      <g {...paint}>
        <rect x={x - 0.05 * h} y={ground - 0.4 * h} width={0.1 * h} height={0.4 * h} />
        <ellipse cx={x} cy={ground - 0.66 * h} rx={0.28 * h} ry={0.34 * h} />
      </g>
    );
  const outline: Record<Exclude<Kind, "tree">, string> = {
    post: `M${x - 0.07 * h},${ground}V${top + 0.06 * h}L${x},${top}L${x + 0.07 * h},${top + 0.06 * h}V${ground}Z`,
    house: `M${x - 0.55 * h},${ground}V${ground - 0.6 * h}L${x},${top}L${x + 0.55 * h},${ground - 0.6 * h}V${ground}Z`,
    tower: `M${x - 0.1 * h},${ground}V${ground - 0.7 * h}L${x},${top}L${x + 0.1 * h},${ground - 0.7 * h}V${ground}Z`,
    mountain: `M${x - 1.5 * h},${ground}L${x - 0.55 * h},${ground - 0.7 * h}L${x - 0.3 * h},${ground - 0.6 * h}L${x},${top}L${x + 1.6 * h},${ground}Z`,
  };
  return <path d={outline[kind]} {...paint} />;
}

// ── from above ───────────────────────────────────────────────────────────────

/** The view from above: its size, the band at its foot for the mirrors and
 *  the eyes, and the distances on a logarithmic scale above it, 10^LOW to 10^HIGH m. */
const PLAN = { width: 320, height: 380, band: 74, pad: 14, left: 40 } as const;
const LOG = { low: -1, high: 5 } as const;
/** Where each thing stands across the view, a share of its width: not to scale. */
const LANES: Record<Kind, number> = { post: 0.28, tree: 0.45, house: 0.78, tower: 0.62, mountain: 0.4 };
const ICON = 18;
/** The eyes, half their distance in the drawing, not to scale; a metre of the
 *  base, so that 3 m spans the view. */
const EYE_HALF = 9;
const BASE_PX_PER_M = (PLAN.width / 2 - PLAN.pad) / (BASE_MAX_M / 2);

const planBottom = PLAN.height - PLAN.band - 8;
function planY(distanceM: number): number {
  const share = (Math.log10(distanceM) - LOG.low) / (LOG.high - LOG.low);
  return planBottom - Math.min(1, Math.max(0, share)) * (planBottom - PLAN.pad);
}
const laneX = (kind: Kind) => PLAN.left + LANES[kind] * (PLAN.width - PLAN.left - PLAN.pad);

/** Where the two viewpoints stand in the band: the large mirrors, or the eyes without them. */
function viewpoints(baseM: number): { half: number; mirrors: boolean } {
  const half = (baseM / 2) * BASE_PX_PER_M;
  return half > EYE_HALF + 5 ? { half, mirrors: true } : { half: EYE_HALF, mirrors: false };
}

/** The mirrors and the eyes, from above: the light from the scene meets each
 *  large mirror, crosses to the small one before the eye and goes into it. */
function DeviceBand({ baseM, color }: { baseM: number; color: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cx = PLAN.width / 2;
  const top = PLAN.height - PLAN.band;
  const mirrorY = top + 24;
  const eyeY = PLAN.height - 14;
  const { half, mirrors } = viewpoints(baseM);
  const zig = Array.from(
    { length: 17 },
    (_, i) => `${i ? "L" : "M"}${(i * PLAN.width) / 16},${top + (i % 2 ? 3 : -3)}`,
  );
  return (
    <g>
      <path d={zig.join("")} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <circle cx={cx + side * EYE_HALF} cy={eyeY} r={4} fill="currentColor" />
          {mirrors ? (
            <>
              <path
                d={`M${cx + side * half},${top + 4}V${mirrorY}H${cx + side * EYE_HALF}V${eyeY - 5}`}
                fill="none"
                stroke={color}
                strokeOpacity={0.8}
              />
              {[half, EYE_HALF].map((at) => (
                <line
                  key={at}
                  x1={cx + side * at - 7}
                  y1={mirrorY - side * 7}
                  x2={cx + side * at + 7}
                  y2={mirrorY + side * 7}
                  stroke="currentColor"
                  strokeWidth={at === half ? 3 : 2}
                />
              ))}
            </>
          ) : (
            <line x1={cx + side * EYE_HALF} y1={top + 4} x2={cx + side * EYE_HALF} y2={eyeY - 5} stroke={color} />
          )}
        </g>
      ))}
      <text x={cx} y={mirrorY - 10} textAnchor="middle" fontSize={10} fill="currentColor">
        {t("experiments.depth.plan.base", { base: formatNumber(baseM, 3, locale) })}
      </text>
    </g>
  );
}

/** The decades up the side, and how far stereo vision reaches, dashed. */
function PlanScale({ shown, color }: { shown: DepthFigures; color: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const reaches = [{ key: "eyes", m: shown.eyes_farthest_m, stroke: "currentColor" }];
  if (shown.farthest_m > shown.eyes_farthest_m * 1.001)
    reaches.push({ key: "mirrors", m: shown.farthest_m, stroke: color });
  return (
    <g>
      {Array.from({ length: LOG.high - LOG.low }, (_, i) => 10 ** (LOG.low + 1 + i)).map((d) => (
        <g key={d}>
          <line
            x1={PLAN.left}
            y1={planY(d)}
            x2={PLAN.width - PLAN.pad}
            y2={planY(d)}
            stroke="currentColor"
            strokeOpacity={0.12}
          />
          <text x={PLAN.left - 4} y={planY(d) + 3} textAnchor="end" fontSize={9} fill="currentColor">
            {roundText(d, locale)}
          </text>
        </g>
      ))}
      {reaches
        .filter((r) => r.m <= 10 ** LOG.high)
        .map((r) => (
          <g key={r.key}>
            <line
              x1={PLAN.left}
              y1={planY(r.m)}
              x2={PLAN.width - PLAN.pad}
              y2={planY(r.m)}
              stroke={r.stroke}
              strokeDasharray="5 3"
            />
            <text x={PLAN.left + 3} y={planY(r.m) - 3} fontSize={9} fill={r.stroke}>
              {t(`experiments.depth.plan.reach_${r.key}`, { distance: distanceText(r.m, locale) })}
            </text>
          </g>
        ))}
    </g>
  );
}

/**
 * The scene from above, its distances on a logarithmic scale: the things
 * where they stand, dashed where the brain puts them, the two lines of sight
 * to the thing looked at, how far stereo vision reaches with the eyes alone
 * and through the mirrors; at the foot, not to scale, the mirrors and the eyes.
 */
export function PlanView({
  build,
  shown,
  onChoose,
}: {
  build: Build;
  shown: DepthFigures;
  onChoose?: (kind: Kind) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const color = hue(MIRRORS_HUE);
  const { half, mirrors } = viewpoints(build.device.base_m);
  const cx = PLAN.width / 2;
  const fromY = mirrors ? PLAN.height - PLAN.band + 4 : PLAN.height - PLAN.band + 4;
  const chosen = shown.things.find((s) => s.kind === build.chosen);
  const wide = build.device.base_m > EYES_M * 1.001;
  return (
    <svg
      viewBox={`0 0 ${PLAN.width} ${PLAN.height}`}
      role="img"
      aria-label={t("experiments.depth.view_plan")}
      className={`${VIEW_FRAME} aspect-[320/380]`}
    >
      <PlanScale shown={shown} color={color} />
      {chosen &&
        [-1, 1].map((side) => (
          <line
            key={side}
            x1={cx + side * half}
            y1={fromY}
            x2={laneX(chosen.kind)}
            y2={planY(chosen.distance_m) - ICON / 2}
            stroke={color}
            strokeOpacity={0.7}
          />
        ))}
      {shown.things.map((s) => (
        <PlanThing
          key={s.kind}
          seen={s}
          chosen={s.kind === build.chosen}
          wide={wide}
          color={color}
          onChoose={onChoose}
        />
      ))}
      <DeviceBand baseM={build.device.base_m} color={color} />
    </svg>
  );
}

function PlanThing({
  seen,
  chosen,
  wide,
  color,
  onChoose,
}: {
  seen: Seen;
  chosen: boolean;
  wide: boolean;
  color: string;
  onChoose?: (kind: Kind) => void;
}) {
  const { t } = useTranslation();
  const x = laneX(seen.kind);
  const at = planY(seen.distance_m);
  const ghost = planY(seen.seen_distance_m);
  const ink = chosen ? color : "currentColor";
  return (
    <g className={onChoose ? "cursor-pointer" : undefined} onClick={onChoose ? () => onChoose(seen.kind) : undefined}>
      {wide && (
        <>
          <line x1={x} y1={at} x2={x} y2={ghost - ICON / 2} stroke={ink} strokeOpacity={0.35} strokeDasharray="1 3" />
          <ThingShape kind={seen.kind} x={x} ground={ghost + ICON / 2} h={ICON} color={ink} ghost />
        </>
      )}
      <ThingShape kind={seen.kind} x={x} ground={at + ICON / 2} h={ICON} color={ink} />
      <text
        x={x + ICON * (seen.kind === "mountain" ? 1.7 : 0.7)}
        y={at + 3}
        fontSize={9}
        fill={ink}
        fontWeight={chosen ? 700 : 400}
      >
        {t(`experiments.depth.kinds.${seen.kind}`)}
      </text>
      <rect x={x - ICON} y={at - ICON} width={2 * ICON} height={2 * ICON} fill="transparent" />
    </g>
  );
}

// ── as the brain sees it ─────────────────────────────────────────────────────

const SEEN_VIEW = { width: 320, height: 220, ground: 196, left: 30, right: 12, top: 30 } as const;
/** The visitor, standing where the eyes are, m tall. */
const PERSON_M = 1.75;

/** A round length for the scale bar: about a fifth of the span, 1, 2 or 5 times a power of ten. */
function roundLength(span: number): number {
  const rough = span / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [5, 2, 1].map((f) => f * power).find((v) => v <= rough) ?? power;
}

/**
 * The scene as the brain builds it, from the side and to one scale both
 * ways: the visitor at the left, each thing where the brain puts it and as
 * tall as it takes it to be; things farther than the thing looked at by a
 * third are named at the right edge with their seeming distance.
 */
export function SeenView({
  build,
  shown,
  onChoose,
}: {
  build: Build;
  shown: DepthFigures;
  onChoose?: (kind: Kind) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const chosen = shown.things.find((s) => s.kind === build.chosen) ?? shown.things[0];
  const span = Math.max(PERSON_M * 1.5, chosen.seen_distance_m * 1.3);
  const near = shown.things.filter((s) => s.seen_distance_m <= span);
  const far = shown.things.filter((s) => s.seen_distance_m > span);
  const tallest = Math.max(PERSON_M, ...near.map((s) => s.seen_height_m));
  const k = Math.min(
    (SEEN_VIEW.width - SEEN_VIEW.left - SEEN_VIEW.right) / span,
    (SEEN_VIEW.ground - SEEN_VIEW.top) / tallest,
  );
  const x = (m: number) => SEEN_VIEW.left + k * m;
  const bar = roundLength(span);
  const g = SEEN_VIEW.ground;
  // The thing's words above it, kept inside the view: from its left at the
  // left, to its right at the right.
  const at = x(chosen.seen_distance_m);
  const labelAnchor = at < SEEN_VIEW.width * 0.35 ? "start" : at > SEEN_VIEW.width * 0.65 ? "end" : "middle";
  const labelX =
    labelAnchor === "start"
      ? Math.max(4, at - 10)
      : labelAnchor === "end"
        ? Math.min(SEEN_VIEW.width - 4, at + 10)
        : at;
  return (
    <svg
      viewBox={`0 0 ${SEEN_VIEW.width} ${SEEN_VIEW.height}`}
      role="img"
      aria-label={t("experiments.depth.view_seen")}
      className={`${VIEW_FRAME} aspect-[320/220]`}
    >
      <line x1={0} y1={g} x2={SEEN_VIEW.width} y2={g} stroke="currentColor" strokeOpacity={0.5} />
      <Person x={x(0)} ground={g} h={Math.max(1, k * PERSON_M)} />
      {near.map((s) => (
        <g
          key={s.kind}
          className={onChoose ? "cursor-pointer" : undefined}
          onClick={onChoose ? () => onChoose(s.kind) : undefined}
        >
          <ThingShape
            kind={s.kind}
            x={x(s.seen_distance_m)}
            ground={g}
            h={Math.max(1, k * s.seen_height_m)}
            color={s.kind === chosen.kind ? hue(MIRRORS_HUE) : "currentColor"}
          />
        </g>
      ))}
      <text x={labelX} y={14} textAnchor={labelAnchor} fontSize={10} fill={hue(MIRRORS_HUE)}>
        {t("experiments.depth.seen.label", {
          thing: t(`experiments.depth.kinds.${chosen.kind}`),
          distance: distanceText(chosen.seen_distance_m, locale),
          height: distanceText(chosen.seen_height_m, locale),
        })}
      </text>
      {far.map((s, i) => (
        <text key={s.kind} x={SEEN_VIEW.width - 4} y={34 + 12 * i} textAnchor="end" fontSize={9} fill="currentColor">
          {t("experiments.depth.seen.far", {
            thing: t(`experiments.depth.kinds.${s.kind}`),
            distance: distanceText(s.seen_distance_m, locale),
          })}
        </text>
      ))}
      <g>
        <line
          x1={SEEN_VIEW.width - 8 - k * bar}
          y1={g + 12}
          x2={SEEN_VIEW.width - 8}
          y2={g + 12}
          stroke="currentColor"
          strokeWidth={2}
        />
        <text x={SEEN_VIEW.width - 12 - k * bar} y={g + 15} textAnchor="end" fontSize={9} fill="currentColor">
          {roundText(bar, locale)}
        </text>
      </g>
    </svg>
  );
}

/** The visitor, a figure `h` tall, its feet at `ground`. */
function Person({ x, ground, h }: { x: number; ground: number; h: number }) {
  const head = 0.07 * h;
  return (
    <g stroke="currentColor" strokeWidth={Math.max(0.6, 0.05 * h)} fill="none" strokeLinecap="round">
      <circle cx={x} cy={ground - h + head} r={head} fill="currentColor" stroke="none" />
      <line x1={x} y1={ground - h + 2 * head} x2={x} y2={ground - 0.48 * h} />
      <line x1={x} y1={ground - 0.48 * h} x2={x - 0.12 * h} y2={ground} />
      <line x1={x} y1={ground - 0.48 * h} x2={x + 0.12 * h} y2={ground} />
      <line x1={x - 0.16 * h} y1={ground - 0.7 * h} x2={x + 0.16 * h} y2={ground - 0.7 * h} />
    </g>
  );
}

// ── the charts ───────────────────────────────────────────────────────────────

/** The disparity against the horizon over distance, both on logarithmic
 *  axes: through the mirrors, with the eyes alone, the stereoacuity across,
 *  and the thing looked at. */
export function DisparityChart({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.depth.chart.${key}`);
  const rows = useMemo(() => {
    const [distances, through, eyes] = disparityCurve(build.device.base_m);
    return distances.map((d, i) => ({ x: Math.log10(d), through: Math.log10(through[i]), eyes: Math.log10(eyes[i]) }));
  }, [build.device.base_m]);
  const thing = build.scene.find((s) => s.kind === build.chosen);
  const series = [
    { key: "through", label: c("mirrors"), color: hue(MIRRORS_HUE) },
    { key: "eyes", label: c("eyes"), color: hue(EYES_HUE), dashed: true },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        references={[
          {
            value: Math.log10(build.device.acuity_arcsec),
            label: c("acuity"),
            color: hue(ACUITY_HUE),
          },
          ...(thing
            ? [
                {
                  key: "thing",
                  axis: "x",
                  value: Math.log10(thing.distance_m),
                  label: t(`experiments.depth.kinds.${thing.kind}`),
                },
              ]
            : []),
        ]}
        axes={[logAxis({ id: "y", title: `${c("angle")} (″)`, locale, domain: [-1, 6] })]}
        x={logX({ key: "x", title: `${c("distance")} (m)`, locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** How far stereo vision reaches against the base, both on logarithmic axes:
 *  the reader's base upright, and across, each thing of the scene the eyes
 *  alone cannot tell from the horizon. */
export function ReachChart({ build, shown }: { build: Build; shown: DepthFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.depth.sweet.${key}`);
  const rows = useMemo(() => {
    const [bases, reach] = reachCurve(build.device.acuity_arcsec);
    return bases.map((b, i) => ({ x: Math.log10(b), reach: Math.log10(reach[i]) }));
  }, [build.device.acuity_arcsec]);
  const beyond = shown.things.filter((s) => !s.eyes_stand_out);
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "reach", label: c("reach"), color: hue(MIRRORS_HUE) }]}
      references={[
        { key: "base", axis: "x", value: Math.log10(build.device.base_m), label: c("now") },
        ...beyond.map((s) => ({
          key: s.kind,
          value: Math.log10(s.distance_m),
          label: t(`experiments.depth.kinds.${s.kind}`),
          color: hue(EYES_HUE),
        })),
      ]}
      axes={[logAxis({ id: "y", title: `${c("reach")} (m)`, locale, domain: [1, 5.5] })]}
      x={logX({ key: "x", title: `${c("base")} (m)`, locale })}
    />
  );
}
