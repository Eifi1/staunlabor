/**
 * The drawings of the page of the storm that cuts the power: `SceneView`, `LengthChart`, `TripsView`.
 *
 * Apart from `solarstorm-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `solarstorm-sections.tsx` the text below it. Every number drawn is the port's (`simulate/solarstorm.ts`); heights and
 * distances are drawn freely, as the caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LENGTH_KM, moment, phaseA, SATURATION_A, type Storm, type StormFigures } from "./simulate/solarstorm";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's red for a saturated transformer and its mark, blue for the current, purple for the sky's. */
const WARN_HUE = 4;
const FLOW_HUE = 2;
const SKY_HUE = 1;

/** Words over whatever runs behind them. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;

/** Amperes with the digits they need, and their unit. */
export function amperes(value: number, locale: string): string {
  return `${formatNumber(value, Math.abs(value) < 99.95 ? 1 : 0, locale)}\u00a0A`;
}

/** The scene: the wires' height, the ground, how deep the current's way is drawn, the stations' middles. */
const SCENE = { width: 640, height: 340, wire: 148, ground: 236, deep: 290, left: 100, right: 540 };
const TOWERS = [175, 465] as const;
const DOTS = 20;
/** How far the dots swing to either side, for a weak and a strong current. */
const REACH = [12, 130] as const;

/** A point so far along the loop, clockwise from its upper left corner. */
function onLoop(along: number): readonly [number, number] {
  const { wire, deep, left, right } = SCENE;
  const wide = right - left;
  const high = deep - wire;
  const round = 2 * (wide + high);
  const d = ((along % round) + round) % round;
  if (d < wide) return [left + d, wire];
  if (d < wide + high) return [right, wire + d - wide];
  if (d < 2 * wide + high) return [right - (d - wide - high), deep];
  return [left, deep - (d - 2 * wide - high)];
}

/** How far the dots swing: by the current's order of magnitude, for it runs from a tenth of an ampere to thousands. */
function reachOf(amps: number): number {
  const share = Math.min(1, Math.max(0, Math.log10(amps) / 3.4));
  return REACH[0] + share * (REACH[1] - REACH[0]);
}

/** The current high in the sky that shakes the magnetic field: a band whose arrow turns with the swing. */
function Sky({ share }: { share: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = Math.sin(2 * Math.PI * share);
  const long = 150 * now;
  const head = now < 0 ? -10 : 10;
  return (
    <g>
      <path
        d="M20,30 C120,12 220,44 320,28 S520,14 620,30"
        fill="none"
        stroke={hue(SKY_HUE)}
        strokeWidth={22}
        strokeLinecap="round"
        opacity={0.35}
      />
      {Math.abs(now) < 0.1 ? null : (
        <path
          d={`M${320 - long},28 H${320 + long} M${320 + long - head},21 L${320 + long},28 L${320 + long - head},35`}
          fill="none"
          stroke={hue(SKY_HUE)}
          strokeWidth={3}
        />
      )}
      <text x={320} y={64} fontSize={16} textAnchor="middle" className="fill-current">
        {t("experiments.solarstorm.scene.sky")}
      </text>
    </g>
  );
}

/** The ground, the towers with their three conductors, and at either end a transformer joined to the ground. */
function Line({ saturated }: { saturated: boolean }) {
  const hue = useChartHue();
  const { width, height, wire, ground, deep, left, right } = SCENE;
  return (
    <g>
      <rect x={0} y={ground} width={width} height={height - ground} fill="currentColor" opacity={0.12} />
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={2} />
      {TOWERS.map((x) => (
        <path
          key={x}
          d={`M${x - 14},${ground} L${x - 4},${wire - 22} H${x + 4} L${x + 14},${ground} M${x - 20},${wire - 12} H${x + 20} M${x - 11},${ground - 28} L${x + 8},${ground - 56} M${x + 11},${ground - 28} L${x - 8},${ground - 56}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      {[-7, 0, 7].map((dy) => (
        <line key={dy} x1={left} y1={wire + dy} x2={right} y2={wire + dy} stroke="currentColor" strokeWidth={1.5} />
      ))}
      {[left, right].map((x) => (
        <g key={x}>
          <line x1={x} y1={wire - 7} x2={x} y2={deep} stroke="currentColor" strokeWidth={2} />
          <rect
            x={x - 26}
            y={ground - 42}
            width={52}
            height={42}
            rx={4}
            fill={saturated ? hue(WARN_HUE) : "var(--bg-surface-2)"}
            stroke="currentColor"
            strokeWidth={2}
          />
          <path d={`M${x - 16},${deep} H${x + 16}`} stroke="currentColor" strokeWidth={3} />
        </g>
      ))}
    </g>
  );
}

/** A power line over poor rock under the sky's current, at this share of a swing: the dots are the current in its loop. */
export function SceneView({ storm, shown, share }: { storm: Storm; shown: StormFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, wire, deep, left, right } = SCENE;
  const [field, amps] = moment(storm, share);
  // The charge that has gone by is the current summed over time: a cosine where the current is a sine.
  const gone = -reachOf(shown.current_a) * Math.cos(2 * Math.PI * share + Math.PI / 4);
  const gap = (2 * (right - left + deep - wire)) / DOTS;
  const word = (key: string, values: Record<string, string>) => t(`experiments.solarstorm.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.solarstorm.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Sky share={share} />
      <text x={320} y={92} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
        {word("field", { value: `${formatNumber(field, 0, locale)}\u00a0nT` })}
      </text>
      <Line saturated={Math.abs(amps) / 3 >= SATURATION_A} />
      {Array.from({ length: DOTS }, (_, i) => {
        const [x, y] = onLoop(i * gap + gone);
        return <circle key={i} cx={x} cy={y} r={5} fill={hue(FLOW_HUE)} />;
      })}
      <text x={320} y={192} fontSize={17} fontWeight={600} textAnchor="middle" className="fill-current">
        {word("line", { value: amperes(amps, locale) })}
      </text>
      <text x={320} y={264} fontSize={16} textAnchor="middle" className="fill-current">
        {word("length", { value: `${formatNumber(storm.length_km, 0, locale)}\u00a0km` })}
      </text>
      <text x={320} y={324} fontSize={16} textAnchor="middle" className="fill-current">
        {word("ground", {})}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 216, left: 44, right: 328, top: 26, base: 176 };

/** A step of 1, 2 or 5 times a power of ten that needs at most `most` of them. */
function niceStep(reach: number, most: number): number {
  const rough = reach / most;
  const ten = 10 ** Math.floor(Math.log10(rough));
  return ten * ([1, 2, 5].find((n) => n * ten >= rough) ?? 10);
}

/** The peak current in each conductor by the line's length, with an endless line's and the transformers' mark. */
export function LengthChart({ storm, shown }: { storm: Storm; shown: StormFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const reach = 1.15 * Math.max(shown.endless_a, SATURATION_A);
  const step = niceStep(reach, 4);
  const x = (km: number) => left + (km / LENGTH_KM[1]) * (right - left);
  const y = (amps: number) => base - (amps / reach) * (base - top);
  // Each line's words on the side away from the other line, unless it lies too low for words under it.
  const under = (amps: number) => (base - y(amps) > 16 ? 12 : -5);
  const reached = shown.endless_a >= SATURATION_A;
  const endlessY = y(shown.endless_a) + (reached ? -5 : under(shown.endless_a));
  const markY = y(SATURATION_A) + (reached ? under(SATURATION_A) : -5);
  const curve = Array.from({ length: 101 }, (_, i) => 10 * i);
  const word = (key: string, value: string) => t(`experiments.solarstorm.chart.${key}`, { value });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.solarstorm.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={14} fontSize={10} className="fill-current">
        {t("experiments.solarstorm.chart.y")}
      </text>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {Array.from({ length: Math.floor(reach / step) + 1 }, (_, i) => i * step).map((amps) => (
        <g key={amps}>
          <line x1={left - 3} y1={y(amps)} x2={left} y2={y(amps)} stroke="currentColor" />
          <text x={left - 6} y={y(amps) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(amps, step < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {[0, 250, 500, 750, 1000].map((km) => (
        <g key={km}>
          <line x1={x(km)} y1={base} x2={x(km)} y2={base + 3} stroke="currentColor" />
          <text
            x={x(km)}
            y={base + 14}
            fontSize={10}
            textAnchor={km === 1000 ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      <text x={(left + right) / 2} y={base + 31} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.solarstorm.chart.x")}
      </text>
      <line
        x1={left}
        y1={y(shown.endless_a)}
        x2={right}
        y2={y(shown.endless_a)}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <line
        x1={left}
        y1={y(SATURATION_A)}
        x2={right}
        y2={y(SATURATION_A)}
        stroke={hue(WARN_HUE)}
        strokeWidth={1.5}
        data-testid="solarstorm-mark"
      />
      <polyline
        points={curve.map((km) => `${x(km).toFixed(1)},${y(phaseA(storm, km)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(FLOW_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(storm.length_km)} cy={y(shown.phase_a)} r={5} fill={hue(FLOW_HUE)} />
      <text x={left + 6} y={endlessY} fontSize={10} className="fill-current" style={HALO}>
        {word("endless", amperes(shown.endless_a, locale))}
      </text>
      <text x={right} y={markY} fontSize={10} textAnchor="end" className="fill-current" style={HALO}>
        {word("mark", `${formatNumber(SATURATION_A, 0, locale)}\u00a0A`)}
      </text>
    </svg>
  );
}

const TRIPS = { width: 340, left: 12, right: 328, top: 10, row: 34, end: 90 };
const TRIP_NAMES = ["first", "next", "last", "lines"] as const;

/** Québec, 13 March 1989: what switched itself off how many seconds after the first compensator. */
export function TripsView({ trips }: { trips: StormFigures["trips_s"] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, left, right, top, row, end } = TRIPS;
  const base = top + trips.length * row;
  const x = (s: number) => left + (s / end) * (right - left);
  return (
    <svg
      viewBox={`0 0 ${width} ${base + 34}`}
      role="img"
      aria-label={t("experiments.solarstorm.view_trips")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {trips.map(([from, to], i) => (
        <g key={TRIP_NAMES[i]}>
          <text x={left} y={top + row * i + 10} fontSize={10} className="fill-current">
            {t(`experiments.solarstorm.trips.${TRIP_NAMES[i]}`)}
          </text>
          <line
            x1={left}
            y1={top + row * i + 21}
            x2={right}
            y2={top + row * i + 21}
            stroke="currentColor"
            opacity={0.3}
          />
          <rect
            x={x(from)}
            y={top + row * i + 16}
            width={Math.max(4, x(to) - x(from))}
            height={10}
            rx={2}
            fill={hue(i === trips.length - 1 ? WARN_HUE : FLOW_HUE)}
          />
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {[0, 30, 60, 90].map((s) => (
        <g key={s}>
          <line x1={x(s)} y1={base} x2={x(s)} y2={base + 3} stroke="currentColor" />
          <text
            x={x(s)}
            y={base + 14}
            fontSize={10}
            textAnchor={s === 0 ? "start" : s === end ? "end" : "middle"}
            className="fill-current"
          >
            {s}
          </text>
        </g>
      ))}
      <text x={(left + right) / 2} y={base + 28} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.solarstorm.trips.x")}
      </text>
    </svg>
  );
}
