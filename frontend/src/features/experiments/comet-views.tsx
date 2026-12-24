/**
 * The drawings of the comet's page: `TailsView`, `FlightChart`, `GrainView`.
 *
 * Apart from `comet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `comet-sections.tsx` the text below it, and this file the drawings.
 * Every place and angle is the port's (`simulate/comet.ts`). The paths and the dust are to scale; the
 * sun, the comet and the grains are drawn too large, and the ion tail's length is chosen.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  cometAt,
  DAYS,
  DUST_D,
  figures,
  GRAIN_UM,
  grainAt,
  ionWay,
  type CometFigures,
  type CometName,
  type Setup,
  type Vector,
} from "./simulate/comet";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the ion tail, the dust, the sun. */
const ION_HUE = 0;
const DUST_HUE = 4;
const SUN_HUE = 1;

const pointsOf = (places: readonly Vector[]) => places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** `count + 1` numbers from `from` to `to`, evenly. */
const evenly = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

/** The view from above: the sun's place, units to an au, the foot's two lines, the ion tail's drawn length in au. */
const SCENE = { width: 564, height: 332, x: 282, y: 172, au: 130, lines: [304, 324], ion_au: 0.42 } as const;
/** The nearest point lies below the sun and the comet comes in on the left, so the wide path fits a wide picture. */
const place = ([x, y]: Vector): Vector => [SCENE.x + SCENE.au * y, SCENE.y + SCENE.au * x];
const PATH_STEPS = 80;
/** Ages along the dust tail's edge, and the grains shown. */
const EDGE = 40;
const GRAINS = 30;
const ARROW = { from: 8, long: 34, head: 8 } as const;

/** Which way the comet flies. */
function FlightArrow({ at, way }: { at: Vector; way: Vector }) {
  const long = Math.hypot(...way);
  const [ux, uy] = [way[0] / long, way[1] / long];
  const on = (along: number, aside = 0): Vector => [at[0] + along * ux - aside * uy, at[1] + along * uy + aside * ux];
  const [from, neck, tip] = [on(ARROW.from), on(ARROW.long - ARROW.head), on(ARROW.long)];
  return (
    <g stroke="currentColor" fill="currentColor">
      <line x1={from[0]} y1={from[1]} x2={neck[0]} y2={neck[1]} strokeWidth={2} />
      <polygon
        points={pointsOf([tip, on(ARROW.long - ARROW.head, 4), on(ARROW.long - ARROW.head, -4)])}
        stroke="none"
      />
    </g>
  );
}

/** A line's sample and what it stands for. */
function Key({ x, y, hue, text, size, dash }: KeyProps) {
  return (
    <>
      <line
        x1={x}
        y1={y - size / 3}
        x2={x + 22}
        y2={y - size / 3}
        stroke={hue}
        strokeWidth={3}
        strokeDasharray={dash}
      />
      <text x={x + 28} y={y} fontSize={size} className="fill-current">
        {text}
      </text>
    </>
  );
}
interface KeyProps {
  x: number;
  y: number;
  hue: string;
  text: string;
  size: number;
  dash?: string;
}

/** The comet on its way round the sun, seen from above its path, with its two tails. */
export function TailsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { comet, day, grain_um, wind_km_s } = setup;
  const path = useMemo(
    () => pointsOf(evenly(DAYS[0], DAYS[1], PATH_STEPS).map((d) => place(cometAt(comet, d).place))),
    [comet],
  );
  const now = cometAt(comet, day);
  const at = place(now.place);
  const far = Math.hypot(...now.place);
  const beyond = 1 + SCENE.ion_au / far;
  const antisun = place([now.place[0] * beyond, now.place[1] * beyond]);
  const wind = ionWay(now, wind_km_s);
  const reach = SCENE.ion_au / Math.hypot(...wind);
  const ion = place([now.place[0] + reach * wind[0], now.place[1] + reach * wind[1]]);
  const grains = (um: number, count: number) =>
    evenly(0, DUST_D, count)
      .slice(1)
      .map((age) => place(grainAt(comet, um, day - age, day)));
  const f = (key: string, values: Record<string, string> = {}) => t(`experiments.comet.scene.${key}`, values);
  const days = Math.round(Math.abs(day));
  const when = days === 0 ? "nearest" : day < 0 ? "before" : "after";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.comet.view_tails")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={SCENE.x} cy={SCENE.y} r={SCENE.au} fill="none" stroke="currentColor" strokeDasharray="2 5" />
      <text x={SCENE.x} y={SCENE.y - SCENE.au + 18} fontSize={13} textAnchor="middle" className="fill-current">
        {f("earth")}
      </text>
      <polyline points={path} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.25} />
      <line
        x1={SCENE.x}
        y1={SCENE.y}
        x2={antisun[0]}
        y2={antisun[1]}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="5 4"
      />
      <polygon points={pointsOf([at, ...grains(GRAIN_UM[0], EDGE)])} fill={hue(DUST_HUE)} fillOpacity={0.3} />
      {grains(grain_um, GRAINS).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.9} fill={hue(DUST_HUE)} />
      ))}
      <line
        x1={at[0]}
        y1={at[1]}
        x2={ion[0]}
        y2={ion[1]}
        stroke={hue(ION_HUE)}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <circle cx={SCENE.x} cy={SCENE.y} r={9} fill={hue(SUN_HUE)} />
      <FlightArrow at={at} way={[now.velocity[1], now.velocity[0]]} />
      <circle cx={at[0]} cy={at[1]} r={5} fill="currentColor" stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      <Key x={14} y={SCENE.lines[0]} hue={hue(ION_HUE)} text={f("ion")} size={14} />
      <Key x={14} y={SCENE.lines[1]} hue={hue(DUST_HUE)} text={f("dust")} size={14} />
      <text x={SCENE.width - 14} y={SCENE.lines[1]} fontSize={14} textAnchor="end" className="fill-current">
        {f(when, { days: formatNumber(days, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart of the tails' angle to the way the comet flies: its plot's edges. */
const CHART = { width: 340, height: 186, left: 34, right: 330, top: 10, bottom: 142 } as const;
const CHART_STEPS = 80;

/** How far each tail points off the way the comet flies, over the 160 days: straight ahead on top, behind at the foot. */
export function FlightChart({ setup, shown }: { setup: Setup; shown: CometFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { comet, day, grain_um, wind_km_s } = setup;
  const x = (d: number) => CHART.left + ((d - DAYS[0]) / (DAYS[1] - DAYS[0])) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.top + (deg / 180) * (CHART.bottom - CHART.top);
  const curves = useMemo(
    () =>
      evenly(DAYS[0], DAYS[1], CHART_STEPS).map((d) => {
        const at = figures({ comet, day: d, grain_um, wind_km_s });
        return { d, ion: at.ion_flight_deg, dust: at.dust_flight_deg };
      }),
    [comet, grain_um, wind_km_s],
  );
  const lines = [
    { key: "ion", hue: hue(ION_HUE), now: shown.ion_flight_deg, dash: undefined, at: 14 },
    { key: "dust", hue: hue(DUST_HUE), now: shown.dust_flight_deg, dash: "5 3", at: 160 },
  ] as const;
  const word = { fontSize: 10, className: "fill-current" } as const;
  const c = (key: string) => t(`experiments.comet.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.comet.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 90, 180].map((deg) => (
        <g key={deg}>
          <line
            x1={CHART.left}
            y1={y(deg)}
            x2={CHART.right}
            y2={y(deg)}
            stroke="currentColor"
            strokeOpacity={deg === 180 ? 1 : 0.4}
            strokeDasharray={deg === 90 ? "3 3" : undefined}
          />
          <text x={CHART.left - 5} y={y(deg) + 3.5} textAnchor="end" {...word}>
            {`${deg}°`}
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={CHART.top} x2={x(0)} y2={CHART.bottom} stroke="currentColor" strokeOpacity={0.4} />
      <text x={CHART.left + 6} y={y(0) + 14} {...word}>
        {c("ahead")}
      </text>
      <text x={CHART.right - 4} y={y(180) - 6} textAnchor="end" {...word}>
        {c("behind")}
      </text>
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            points={pointsOf(curves.map((at) => [x(at.d), y(at[line.key])] as const))}
            fill="none"
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <circle cx={x(day)} cy={y(line.now)} r={4} fill={line.hue} stroke="var(--bg-surface-2)" />
          <Key x={line.at} y={178} hue={line.hue} text={c(line.key)} size={10} dash={line.dash} />
        </g>
      ))}
      <text x={CHART.left} y={CHART.bottom + 14} {...word}>
        {`−${DAYS[1]}`}
      </text>
      <text x={x(0)} y={CHART.bottom + 14} textAnchor="middle" {...word}>
        0
      </text>
      <text x={CHART.right} y={CHART.bottom + 14} textAnchor="end" {...word}>
        {`${DAYS[1]} ${c("days")}`}
      </text>
    </svg>
  );
}

/** The one grain: when it leaves Halley's comet, how large it is, µm, how long it is followed and how often both are marked, days. */
const LONE = { comet: "halley" as CometName, um: 1, left: -30, until: 45, every: 15 } as const;
const TRICK = { width: 380, height: 228, x: 172, y: 34, au: 160, key: 216 } as const;

/** Comet and grain from the day they part: the same start, and the grain under the weaker sun swings wider. */
export function GrainView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const put = ([x, y]: Vector): Vector => [TRICK.x + TRICK.au * y, TRICK.y + TRICK.au * x];
  const comet = (day: number) => put(cometAt(LONE.comet, day).place);
  const grain = (day: number) => put(grainAt(LONE.comet, LONE.um, LONE.left, day));
  const span = LONE.until - LONE.left;
  const days = evenly(LONE.left, LONE.until, span);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.comet.view_grain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polyline points={pointsOf(days.map(comet))} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline
        points={pointsOf(days.map(grain))}
        fill="none"
        stroke={hue(DUST_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      {evenly(LONE.left, LONE.until, span / LONE.every).map((day) => {
        const [a, b] = [comet(day), grain(day)];
        return (
          <g key={day}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="currentColor" strokeOpacity={0.5} />
            <circle cx={b[0]} cy={b[1]} r={3.5} fill={hue(DUST_HUE)} />
            <circle cx={a[0]} cy={a[1]} r={4} fill="currentColor" />
          </g>
        );
      })}
      <circle cx={TRICK.x} cy={TRICK.y} r={9} fill={hue(SUN_HUE)} />
      <Key x={16} y={TRICK.key} hue="currentColor" text={t("experiments.comet.scene.comet")} size={13} />
      <Key x={190} y={TRICK.key} hue={hue(DUST_HUE)} text={t("experiments.comet.scene.grain")} size={13} dash="5 3" />
    </svg>
  );
}
