/**
 * The drawings of the steam locomotive's page: `CylinderView` and `SteamChart`.
 *
 * Apart from `steamlocomotive-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `steamlocomotive-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/steamlocomotive.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CUTOFF_PCT,
  measured,
  moment,
  pressureAt,
  steamKgKwh,
  type Moment,
  type Setup,
} from "./simulate/steamlocomotive";
import { STAGE, VIEW_FRAME } from "./stage";

/** Where the steam is expanded so far that it holds the piston back. */
const LOSS = "#f97316";
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The view in its own units: the piston's stroke from `from` to `to`, the same for the cylinder and the diagram under it. */
const VIEW = { width: 360, height: 328, from: 76, to: 276, piston: 10 } as const;
const STROKE = VIEW.to - VIEW.from;
/** The cylinder's bore, its ports in the end walls (in above, out below) and the rod. */
const BORE = { top: 40, bottom: 102, port: 15, inlet: 43, outlet: 84, rod: 66, thick: 10 } as const;
/** The diagram: `most` bar at `top`, naught at `base`. */
const PLOT = { top: 134, base: 280, most: 18 } as const;
const DIAL = { x: 322, y: 205, r: 25 } as const;
const POINTS = 60;

const along = (way: number) => VIEW.from + STROKE * way;
const up = (bar: number) => PLOT.base - ((PLOT.base - PLOT.top) * bar) / PLOT.most;
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([way, bar], k) => `${k ? "L" : "M"}${along(way).toFixed(2)},${up(bar).toFixed(2)}`).join(" ");

/** One end's two pipes, each with a gate at the cylinder's wall that is there only while the valve is shut. */
function Ports({
  side,
  wall,
  inOpen,
  outOpen,
}: {
  side: "left" | "right";
  wall: number;
  inOpen: boolean;
  outOpen: boolean;
}) {
  const hue = useChartHue();
  const x = side === "left" ? 12 : wall;
  const width = side === "left" ? wall - 12 : 348 - wall;
  const rows = [
    { key: "in", y: BORE.inlet, open: inOpen, opacity: 0.75 },
    { key: "out", y: BORE.outlet, open: outOpen, opacity: 0.12 },
  ];
  return (
    <g>
      {rows.map(({ key, y, open, opacity }) => (
        <g key={key}>
          <rect x={x} y={y} width={width} height={BORE.port} fill={hue(0)} fillOpacity={opacity} />
          <path d={`M${x},${y} h${width} M${x},${y + BORE.port} h${width}`} stroke="currentColor" />
          {!open && (
            <path
              data-testid={`gate-${side}-${key}`}
              d={`M${wall},${y - 1} v${BORE.port + 2}`}
              stroke="var(--text-primary)"
              strokeWidth={6}
            />
          )}
        </g>
      ))}
    </g>
  );
}

/** The cylinder cut open, the steam the darker the higher its pressure; the clearance at both ends is to scale with the stroke. */
function Cylinder({ setup, now }: { setup: Setup; now: Moment }) {
  const hue = useChartHue();
  const room = (STROKE * setup.clearance_pct) / 100;
  const [left, right] = [VIEW.from - room, VIEW.to + VIEW.piston + room];
  const face = along(now.way);
  const back = face + VIEW.piston;
  const high = BORE.bottom - BORE.top;
  const shade = (bar: number) => 0.05 + (0.8 * bar) / PLOT.most;
  const rightIn = now.phase === "out" && 1 - now.way <= setup.cutoff_pct / 100;
  // The walls stand open where the ports are.
  const wall = (x: number) =>
    `M${x},${BORE.top} V${BORE.inlet} M${x},${BORE.inlet + BORE.port} V${BORE.outlet} M${x},${BORE.outlet + BORE.port} V${BORE.bottom}`;
  return (
    <g>
      <rect
        data-testid="steam-left"
        x={left}
        y={BORE.top}
        width={face - left}
        height={high}
        fill={hue(0)}
        fillOpacity={shade(now.left_bar)}
      />
      <rect x={back} y={BORE.top} width={right - back} height={high} fill={hue(0)} fillOpacity={shade(now.right_bar)} />
      <rect x={back} y={BORE.rod} width={VIEW.width - back} height={BORE.thick} fill="var(--text-primary)" />
      <Ports side="left" wall={left} inOpen={now.phase === "in"} outOpen={now.phase === "out"} />
      <Ports side="right" wall={right} inOpen={rightIn} outOpen={now.phase !== "out"} />
      <path
        d={`M${left},${BORE.top} H${right} M${left},${BORE.bottom} H${right} ${wall(left)} ${wall(right)}`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2.5}
      />
      <rect
        data-testid="piston"
        x={face}
        y={BORE.top + 1}
        width={VIEW.piston}
        height={high - 2}
        fill="var(--text-primary)"
      />
    </g>
  );
}

/** The pressure left of the piston over its way: the work with the valve open, the work after it, and what the end takes back. */
function Diagram({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { pressure_bar: fresh, back_bar: behind } = setup;
  const cut = setup.cutoff_pct / 100;
  const curve = Array.from({ length: POINTS + 1 }, (_, k) => {
    const way = Math.min(1, cut + ((1 - cut) * k) / POINTS);
    return [way, pressureAt(setup, way)] as const;
  });
  const down = [
    [1, behind],
    [0, behind],
  ] as const;
  const area = (points: readonly (readonly [number, number])[]) => `${line([[cut, behind], ...points, [1, behind]])} Z`;
  const x = (key: string) => t(`experiments.steamlocomotive.scene.${key}`);
  return (
    <g>
      <path
        data-testid="work-open"
        d={`${line([
          [0, behind],
          [0, fresh],
          [cut, fresh],
          [cut, behind],
        ])} Z`}
        fill={hue(0)}
        fillOpacity={0.45}
      />
      <path
        data-testid="work-after"
        d={area(curve.map(([way, bar]) => [way, Math.max(bar, behind)] as const))}
        fill={hue(2)}
        fillOpacity={0.55}
      />
      <path d={area(curve.map(([way, bar]) => [way, Math.min(bar, behind)] as const))} fill={LOSS} />
      <path d={`M${VIEW.from},${PLOT.top} V${PLOT.base} H${VIEW.to}`} fill="none" stroke="currentColor" />
      <path
        d={`${line([[0, fresh], ...curve, ...down])} Z`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle
        data-testid="pencil"
        cx={along(now.way)}
        cy={up(now.left_bar)}
        r={5.5}
        fill={LOSS}
        stroke="var(--text-primary)"
      />
      <g fontSize={13} className="fill-current">
        {[0, 5, 10, 15].map((bar) => (
          <text key={bar} x={VIEW.from - 7} y={up(bar) + 4.5} textAnchor="end">
            {formatNumber(bar, 0, locale)}
          </text>
        ))}
        {[0, 50, 100].map((share) => (
          <text key={share} x={along(share / 100)} y={PLOT.base + 18} textAnchor="middle">
            {formatNumber(share, 0, locale)}
          </text>
        ))}
        <text x={VIEW.from - 30} y={124}>
          {x("pressure")}
        </text>
        <text x={(VIEW.from + VIEW.to) / 2} y={PLOT.base + 38} textAnchor="middle">
          {x("way")}
        </text>
      </g>
    </g>
  );
}

/** The wheel's crank, small and beside the diagram: what turns as the piston goes to and fro. */
function Crank({ turned }: { turned: number }) {
  const { t } = useTranslation();
  const angle = (turned * Math.PI) / 180;
  const [x, y] = [DIAL.x - 17 * Math.cos(angle), DIAL.y - 17 * Math.sin(angle)];
  return (
    <g>
      <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill="none" stroke="currentColor" strokeWidth={2} />
      <path d={`M${DIAL.x},${DIAL.y} L${x},${y}`} stroke="var(--text-primary)" strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill="var(--text-primary)" />
      <text x={DIAL.x} y={DIAL.y + DIAL.r + 18} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.steamlocomotive.scene.wheel")}
      </text>
    </g>
  );
}

/** The cylinder and, under it on the same way, the pressure left of the piston, once the crank has turned by `turned` degrees. */
export function CylinderView({ setup, turned }: { setup: Setup; turned: number }) {
  const { t } = useTranslation();
  const now = moment(setup, turned);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.steamlocomotive.view_cylinder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={VIEW.width / 2} y={24} fontSize={13} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {t(`experiments.steamlocomotive.scene.${now.phase}`)}
      </text>
      <Cylinder setup={setup} now={now} />
      <Diagram setup={setup} now={now} />
      <Crank turned={turned} />
    </svg>
  );
}

/** What the diagram's colours mean, in words under it. */
export function DiagramLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    { key: "open", colour: hue(0) },
    { key: "after", colour: hue(2) },
    { key: "loss", colour: LOSS },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {rows.map(({ key, colour }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-3 rounded-sm" style={{ background: colour }} />
          {t(`experiments.steamlocomotive.legend.${key}`)}
        </li>
      ))}
    </ul>
  );
}

/** The chart in its own units: the cut-off along, 0 to 100 per cent; kilograms of steam for a kilowatt-hour up, to `most`. */
const CHART = { width: 360, height: 280, left: 40, right: 340, top: 44, base: 226, most: 30 } as const;
const chartX = (cutoff: number) => CHART.left + ((CHART.right - CHART.left) * cutoff) / 100;
const chartY = (steam: number) => CHART.base - ((CHART.base - CHART.top) * steam) / CHART.most;

/** Steam for the work over the cut-off: the model's line with the setting's dot, and the seven tests of 1915. */
export function SteamChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.steamlocomotive.chart.${key}`);
  const [least, most] = CUTOFF_PCT;
  const curve = Array.from({ length: POINTS + 1 }, (_, k) => least + ((most - least) * k) / POINTS);
  const needs = (cutoff_pct: number) => chartY(steamKgKwh({ ...setup, cutoff_pct }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.steamlocomotive.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0, 10, 20, 30].map((steam) => (
          <text key={steam} x={CHART.left - 6} y={chartY(steam) + 4.5} textAnchor="end">
            {formatNumber(steam, 0, locale)}
          </text>
        ))}
        {[0, 25, 50, 75, 100].map((cutoff) => (
          <text key={cutoff} x={chartX(cutoff)} y={CHART.base + 18} textAnchor="middle">
            {formatNumber(cutoff, 0, locale)}
          </text>
        ))}
        <text x={CHART.left - 24} y={22}>
          {c("up")}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 40} textAnchor="middle">
          {c("along")}
        </text>
      </g>
      <path
        d={curve.map((cut, k) => `${k ? "L" : "M"}${chartX(cut).toFixed(2)},${needs(cut).toFixed(2)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={3}
      />
      {measured().map(({ cutoff_pct: cut, steam_kg_kwh: steam }) => (
        <rect
          key={cut}
          data-testid="test"
          x={chartX(cut) - 4}
          y={chartY(steam) - 4}
          width={8}
          height={8}
          fill={LOSS}
          stroke="var(--text-primary)"
        />
      ))}
      <circle
        data-testid="setting"
        cx={chartX(setup.cutoff_pct)}
        cy={needs(setup.cutoff_pct)}
        r={6}
        fill={hue(0)}
        stroke="var(--text-primary)"
      />
      <g fontSize={13} fontWeight={600} fill="var(--text-primary)">
        <text x={chartX(34)} y={chartY(20.5)} textAnchor="middle" {...HALO}>
          {c("measured")}
        </text>
        <text x={CHART.right + 6} y={needs(most) - 13} textAnchor="end" {...HALO}>
          {c("model")}
        </text>
      </g>
    </svg>
  );
}
