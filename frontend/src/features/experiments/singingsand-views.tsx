/**
 * The drawings of the dune's page: `DuneView`, `AccountsChart`.
 *
 * Apart from `singingsand-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `singingsand-sections.tsx` the text below it. Every number drawn is the port's (`simulate/singingsand.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  beat,
  DUMONT,
  DUNES,
  figures,
  lift,
  sizes,
  surface,
  turns,
  type Dune,
  type DuneFigures,
} from "./simulate/singingsand";
import { STAGE, VIEW_FRAME } from "./stage";

const SAND_HUE = 1;
const SOUND_HUE = 0;

/** How many times slower than nature the drawing runs. */
export const SLOWER = 150;

const SCENE = { width: 600, height: 312 } as const;
/** The slip face, at 30 degrees: its crest and foot; the avalanche's ends on it and where its sound comes from. */
const SLOPE = {
  crest: [112, 104],
  foot: [271, 196],
  slide: [126, 109, 252, 182],
  from: [192, 144],
} as const;
/** The sound's waves, px: from which radius, how far they run, how many, and half their opening in radians. */
const WAVES = { inner: 22, reach: 78, count: 3, half: 0.6, up: -Math.PI / 3 } as const;
/** The magnifier: its frame, and the bed's row of grains, px. */
const GLASS = { x: 304, y: 36, width: 284, height: 160, bed: 186, radius: 11 } as const;
/** The surface's trace: its ends, its lowest, px a grain diameter, the time it covers, s, and its points. */
const TRACE = { left: 12, right: 588, base: 296, perGrain: 66, seconds: 0.04, points: 240 } as const;
/** From one row's middles to the next one's as it lies in the hollows, in the sum of the two radii. */
const HOLLOW = Math.sqrt(0.75);

/** The dune from the side: the sliding sand on its steep face and, if it sings, the waves it sends out. */
function Slope({ dune, shown, seconds }: { dune: Dune; shown: DuneFigures; seconds: number }) {
  const hue = useChartHue();
  const [x1, y1, x2, y2] = SLOPE.slide;
  const [cx, cy] = SLOPE.from;
  const passed = (seconds * shown.tone_hz) / 3;
  const arc = (r: number) => {
    const at = (angle: number) => `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    return `M${at(WAVES.up - WAVES.half)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${at(WAVES.up + WAVES.half)}`;
  };
  const sings = shown.in_step && dune.sand === "even";
  return (
    <g>
      <path
        d={`M12,196 C60,190 82,122 ${SLOPE.crest.join(",")} L${SLOPE.foot.join(",")} Z`}
        fill={hue(SAND_HUE)}
        fillOpacity={0.3}
        stroke={hue(SAND_HUE)}
      />
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={hue(SAND_HUE)}
        strokeWidth={2 + dune.flow_mm}
        strokeDasharray="7 3"
        strokeDashoffset={-((passed * 20) % 10)}
      />
      {sings &&
        Array.from({ length: WAVES.count }, (_, k) => {
          const way = (((passed + k / WAVES.count) % 1) + 1) % 1;
          return (
            <path
              key={k}
              d={arc(WAVES.inner + WAVES.reach * way)}
              fill="none"
              stroke={hue(SOUND_HUE)}
              strokeWidth={3}
              strokeOpacity={1 - 0.8 * way}
            />
          );
        })}
    </g>
  );
}

/** One row of grains, `shift` px along, every eighth one marked so that the eye can follow it. */
function Row({ y, radius, shift, bed }: { y: number; radius: number; shift: number; bed?: boolean }) {
  const hue = useChartHue();
  const count = 8 * Math.ceil((GLASS.width / (2 * radius) + 3) / 8);
  const span = count * 2 * radius;
  const grains = Array.from({ length: count }, (_, i) => {
    const along = (((shift + 2 * radius * i) % span) + span) % span;
    return (
      <circle
        key={i}
        cx={(GLASS.x - 2 * radius + along).toFixed(1)}
        cy={y.toFixed(1)}
        r={radius}
        fill={bed ? "currentColor" : hue(SAND_HUE)}
        fillOpacity={bed ? 0.35 : i % 8 === 0 ? 1 : 0.4}
        stroke={bed ? "currentColor" : hue(SAND_HUE)}
      />
    );
  });
  return <g>{grains}</g>;
}

/** The six layers from the bottom up: each row's height and how far it has gone, px. */
function stacked(dune: Dune, seconds: number) {
  const turned = turns(dune, seconds);
  const radii = sizes(dune).map((size) => (GLASS.radius * size) / dune.grain_mm);
  const rows: { y: number; radius: number; shift: number }[] = [];
  let y: number = GLASS.bed;
  let shift = 0;
  let below: number = GLASS.radius;
  for (const [k, radius] of radii.entries()) {
    // At rest a layer lies in the hollows of the one below: half a grain on.
    y -= (HOLLOW + lift(turned[k])) * (radius + below);
    shift += (turned[k] + 0.5) * 2 * radius;
    rows.push({ y, radius, shift });
    below = radius;
  }
  return rows;
}

/** Six layers of grains over a resting one, much enlarged: each slides over the one below and climbs over its grains. */
function Magnifier({ dune, seconds }: { dune: Dune; seconds: number }) {
  const clip = useId();
  const rows = stacked(dune, seconds);
  return (
    <g>
      <clipPath id={clip}>
        <rect x={GLASS.x} y={GLASS.y} width={GLASS.width} height={GLASS.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Row y={GLASS.bed} radius={GLASS.radius} shift={0} bed />
        {rows.map((row, k) => (
          <Row key={k} {...row} />
        ))}
      </g>
      <rect
        x={GLASS.x}
        y={GLASS.y}
        width={GLASS.width}
        height={GLASS.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
    </g>
  );
}

/** How the surface has gone up and down in the last 40 ms, on one scale at every setting. */
function Trace({ dune, seconds }: { dune: Dune; seconds: number }) {
  const hue = useChartHue();
  const points = Array.from({ length: TRACE.points + 1 }, (_, i) => {
    const part = i / TRACE.points;
    const stands = surface(dune, seconds - TRACE.seconds * (1 - part));
    const x = TRACE.left + part * (TRACE.right - TRACE.left);
    return `${x.toFixed(1)},${(TRACE.base - TRACE.perGrain * stands).toFixed(1)}`;
  }).join(" ");
  return <polyline points={points} fill="none" stroke={hue(SOUND_HUE)} strokeWidth={2} strokeLinejoin="round" />;
}

/** The dune with its avalanche, six of its layers under a magnifier, and how the surface moves; `seconds` of its own time. */
export function DuneView({ dune, seconds }: { dune: Dune; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(dune);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.singingsand.scene.${key}`, o);
  const hz = (value: number) => formatNumber(value, 0, locale);
  const heard = !shown.in_step
    ? w("rustle")
    : dune.sand === "mixed"
      ? w("rumble", { low: hz(shown.low_hz), high: hz(shown.high_hz) })
      : w("sings", { hz: hz(shown.tone_hz) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.singingsand.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Slope dune={dune} shown={shown} seconds={seconds} />
      <Magnifier dune={dune} seconds={seconds} />
      <Trace dune={dune} seconds={seconds} />
      <text x={12} y={25} fontSize={17} fontWeight={600} fill={hue(SOUND_HUE)}>
        {heard}
      </text>
      <text x={GLASS.x} y={25} fontSize={15} className="fill-current">
        {w("layers", { slower: String(SLOWER) })}
      </text>
      <text x={12} y={220} fontSize={15} className="fill-current">
        {w("surface")}
      </text>
    </svg>
  );
}

/** The chart: its frame, px, its axes' ends and marks, Hz. */
const CHART = { width: 320, height: 250, left: 32, right: 310, top: 42, base: 212 } as const;
const AXES = { x: [30, 180], y: [50, 120], ticksX: [50, 100, 150], ticksY: [60, 80, 100, 120] } as const;

/** What each account calculates, across, against the tone measured, up; on the dashed line the two would be the same. */
export function AccountsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.singingsand.chart.${key}`);
  const x = (hz: number) => CHART.left + ((hz - AXES.x[0]) / (AXES.x[1] - AXES.x[0])) * (CHART.right - CHART.left);
  const y = (hz: number) => CHART.base - ((hz - AXES.y[0]) / (AXES.y[1] - AXES.y[0])) * (CHART.base - CHART.top);
  const [from, to] = AXES.y;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.singingsand.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(from)} y1={y(from)} x2={x(to)} y2={y(to)} stroke="currentColor" strokeDasharray="5 4" />
      {DUMONT.map(([calculated, error, measured], k) => (
        <g key={k} stroke={hue(SOUND_HUE)}>
          <line
            x1={x(calculated - error)}
            y1={y(measured)}
            x2={x(calculated + error)}
            y2={y(measured)}
            strokeOpacity={0.35}
          />
          <circle cx={x(calculated)} cy={y(measured)} r={3.5} fill="var(--bg-surface-2)" strokeWidth={1.8} />
        </g>
      ))}
      {DUNES.map(([grain, measured]) => (
        <circle key={grain} cx={x(beat(grain))} cy={y(measured)} r={4} fill={hue(SAND_HUE)} />
      ))}
      <circle cx={10} cy={10} r={4} fill={hue(SAND_HUE)} />
      <text x={19} y={13.5} fontSize={9.5} fontWeight={600} fill={hue(SAND_HUE)}>
        {c("grain")}
      </text>
      <circle cx={10} cy={24} r={3.5} fill="none" stroke={hue(SOUND_HUE)} strokeWidth={1.8} />
      <text x={19} y={27.5} fontSize={9.5} fontWeight={600} fill={hue(SOUND_HUE)}>
        {c("layer")}
      </text>
      <text x={CHART.left + 5} y={CHART.top + 6} fontSize={9.5} className="fill-current">
        {c("axis")}
      </text>
      {AXES.ticksY.map((hz) => (
        <text key={hz} x={CHART.left - 5} y={y(hz) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      {AXES.ticksX.map((hz) => (
        <text key={hz} x={x(hz)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 9} fontSize={9.5} textAnchor="end" className="fill-current">
        {c("foot")}
      </text>
    </svg>
  );
}
