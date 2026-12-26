/**
 * The drawings of the bicycle speedometer's page: `WheelView`, `RideChart`, `MethodsView`. The page holds the state and the
 * play, `bikecomputer-sections.tsx` the text below it. Every number is the port's (`simulate/bikecomputer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CRUISE_S,
  END_S,
  figures,
  LOWEST_KMH,
  type ComputerFigures,
  type Moment,
  type Setup,
  type Step,
} from "./simulate/bikecomputer";
import { STAGE, VIEW_FRAME } from "./stage";

const TRUE_HUE = 0;
const SHOWN_HUE = 1;
const MAGNET_HUE = 3;
/** Words over a line: the drawing's ground around each letter. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The scene in its own units: the wheel's middle across, the road, the units a metre of radius takes. */
const SCENE = { width: 360, height: 240, cx: 106, road: 212, scale: 270, right: 282 } as const;
/** The fork leans back; the magnet and the switch sit this far out on the spoke; so near, in degrees, the switch closes. */
const FORK_DEG = -18;
const OUT = 0.62;
const NEAR_DEG = 14;

/** The front wheel, its spokes and the magnet on one of them, turned by `deg`. */
function Wheel({ r, deg }: { r: number; deg: number }) {
  const hue = useChartHue();
  const { cx, road } = SCENE;
  const cy = road - r;
  return (
    <>
      <circle cx={cx} cy={cy} r={r - 3} fill="none" stroke="currentColor" strokeWidth={6} strokeOpacity={0.6} />
      <g transform={`rotate(${deg % 360} ${cx} ${cy})`}>
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - r + 6}
            stroke="currentColor"
            strokeWidth={i === 0 ? 2 : 1}
            strokeOpacity={i === 0 ? 0.8 : 0.25}
            transform={`rotate(${30 * i} ${cx} ${cy})`}
          />
        ))}
        <rect x={cx - 6} y={cy - OUT * r - 9} width={12} height={18} rx={3} fill={hue(MAGNET_HUE)} />
      </g>
    </>
  );
}

/** The fork over the wheel and the switch on it, beside the magnet's circle. */
function Fork({ r }: { r: number }) {
  const { cx, road } = SCENE;
  const cy = road - r;
  return (
    <g transform={`rotate(${FORK_DEG} ${cx} ${cy})`}>
      <line x1={cx} y1={cy} x2={cx} y2={cy - r - 14} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill="currentColor" />
      <rect
        x={cx - 17}
        y={cy - OUT * r - 13}
        width={9}
        height={26}
        rx={3}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** The switch enlarged: two thin tongues in a glass tube that touch while the magnet is beside them. */
function Reed({ closed }: { closed: boolean }) {
  const { t } = useTranslation();
  const { right } = SCENE;
  const bend = closed ? 0 : 5;
  return (
    <g>
      <rect
        x={right - 52}
        y={20}
        width={104}
        height={24}
        rx={12}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
        <path d={`M${right - 62},32 L${right - 30},32 L${right + 12},${31 - bend}`} />
        <path d={`M${right + 62},32 L${right + 30},32 L${right - 12},${33 + bend}`} />
      </g>
      <text x={right} y={62} fontSize={12} textAnchor="middle" className="fill-current">
        {t(`experiments.bikecomputer.play.${closed ? "closed" : "open"}`)}
      </text>
    </g>
  );
}

/** The wheel with its magnet, the switch on the fork, enlarged beside it, and the computer's display with the true speed. */
export function WheelView({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, road, scale, right } = SCENE;
  const metres = setup.wheel_mm / 1000;
  const r = (scale * metres) / (2 * Math.PI);
  // The magnet's place from the switch, in turns: a whole number at every click.
  const turns = now.rolled_m / metres + 0.5;
  const away = Math.abs(turns - Math.round(turns)) * 360;
  const gap = 60;
  const shift = (now.rolled_m * scale) % gap;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.bikecomputer.view_wheel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={road + 1} x2={width} y2={road + 1} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 8 }, (_, i) => (
        <line
          key={i}
          x1={i * gap - shift}
          y1={road + 9}
          x2={i * gap - shift + 24}
          y2={road + 9}
          stroke="currentColor"
          strokeWidth={3}
          strokeOpacity={0.4}
        />
      ))}
      <Wheel r={r} deg={FORK_DEG + 360 * turns} />
      <Fork r={r} />
      <Reed closed={away < NEAR_DEG} />
      <rect x={right - 66} y={84} width={132} height={74} rx={10} fill="none" stroke={hue(SHOWN_HUE)} strokeWidth={3} />
      <g textAnchor="middle" className="fill-current">
        <text x={right} y={102} fontSize={12}>
          {t("experiments.bikecomputer.play.display")}
        </text>
        <text x={right} y={134} fontSize={30} fontWeight={700}>
          {formatNumber(now.shown_kmh, 1, locale)}
        </text>
        <text x={right} y={151} fontSize={12}>
          km/h
        </text>
        <text x={right} y={182} fontSize={12}>
          {t("experiments.bikecomputer.play.truly")}
        </text>
        <text x={right} y={199} fontSize={14} fontWeight={600}>
          {`${formatNumber(now.true_kmh, 1, locale)}\u00a0km/h`}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 222, left: 34, right: 346, top: 32, base: 152 } as const;

/** A round step that gives an axis up to `most` three to six marks. */
function stepOf(most: number): number {
  return [1, 2, 5, 10].find((step) => most / step <= 6) ?? 20;
}

/** A line's colour and its name, in a chart's head. */
function Key({ x, hue, name }: { x: number; hue: string; name: string }) {
  return (
    <>
      <line x1={x} y1={12} x2={x + 18} y2={12} stroke={hue} strokeWidth={3} />
      <text x={x + 23} y={16} fontSize={12} className="fill-current">
        {name}
      </text>
    </>
  );
}

/** The display's staircase as a path, each step held until the next, to the ride's end. */
function staircase(steps: readonly Step[], x: (s: number) => number, y: (kmh: number) => number): string {
  const parts = steps.map(([at, kmh], i) => `${i === 0 ? "M" : "L"}${x(at).toFixed(1)},${y(kmh).toFixed(1)}`);
  const held = steps.map((_, i) => `H${x(steps[i + 1]?.[0] ?? END_S).toFixed(1)}`);
  return parts.map((part, i) => `${part} ${held[i]}`).join(" ");
}

/** The whole ride: the true speed, what the display shows, the clicks as strokes below, and the moment shown above. */
export function RideChart({ setup, shown, clock }: { setup: Setup; shown: ComputerFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const highest = 1.12 * Math.max(setup.speed_kmh, ...shown.steps.map(([, kmh]) => kmh));
  const x = (s: number) => left + ((right - left) * s) / END_S;
  const y = (kmh: number) => base - ((base - top) * kmh) / highest;
  const step = stepOf(highest);
  const marks = Array.from({ length: Math.floor(highest / step) + 1 }, (_, i) => i * step);
  const ride = [
    [0, setup.speed_kmh],
    [CRUISE_S, setup.speed_kmh],
    [shown.stop_s, 0],
    [END_S, 0],
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bikecomputer.view_ride")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {marks.map((kmh) => (
          <g key={kmh}>
            <line x1={left} y1={y(kmh)} x2={right} y2={y(kmh)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(kmh) + 4} textAnchor="end">
              {kmh}
            </text>
          </g>
        ))}
        {[0, 4, 8, 12, 16].map((s) => (
          <text key={s} x={x(s)} y={base + 33} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={6} y={16}>
          km/h
        </text>
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {t("experiments.bikecomputer.chart.axis")}
        </text>
      </g>
      <Key x={64} hue={hue(TRUE_HUE)} name={t("experiments.bikecomputer.play.truly")} />
      <Key x={210} hue={hue(SHOWN_HUE)} name={t("experiments.bikecomputer.play.display")} />
      <line x1={x(clock)} y1={top - 6} x2={x(clock)} y2={base + 17} stroke="currentColor" strokeDasharray="4 3" />
      <polyline
        points={ride.map(([s, kmh]) => `${x(s).toFixed(1)},${y(kmh).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(TRUE_HUE)}
        strokeWidth={2}
      />
      <path d={staircase(shown.steps, x, y)} fill="none" stroke={hue(SHOWN_HUE)} strokeWidth={3} />
      {shown.clicks_s.map((s) => (
        <line key={s} x1={x(s)} y1={base + 6} x2={x(s)} y2={base + 16} stroke="currentColor" strokeWidth={1.5} />
      ))}
    </svg>
  );
}

const BOTH = { width: 360, height: 226, left: 34, right: 346, top: 32, base: 176, across: 40, up: 48 } as const;

/** What the display can show at each even speed: timing the clicks a straight line, counting them for a second only whole
 *  steps, two of them at most speeds; the dots are the start's speed. */
export function MethodsView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, across, up } = BOTH;
  const counted = figures({ ...start, method: "count", gate_s: 1 });
  const step = counted.step_kmh;
  const x = (kmh: number) => left + ((right - left) * kmh) / across;
  const y = (kmh: number) => base - ((base - top) * kmh) / up;
  const stairs = Array.from({ length: Math.floor(across / step) + 2 }, (_, n) => n).filter((n) => n * step <= up);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.bikecomputer.view_methods")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[0, 10, 20, 30, 40].map((kmh) => (
          <g key={kmh}>
            <line x1={left} y1={y(kmh)} x2={right} y2={y(kmh)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(kmh) + 4} textAnchor="end">
              {kmh}
            </text>
            <text x={x(kmh)} y={base + 17} textAnchor="middle">
              {kmh}
            </text>
          </g>
        ))}
        <text x={6} y={16}>
          km/h
        </text>
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {t("experiments.bikecomputer.sweet.axis")}
        </text>
      </g>
      <Key x={64} hue={hue(SHOWN_HUE)} name={t("experiments.bikecomputer.sweet.timed")} />
      <Key x={210} hue={hue(MAGNET_HUE)} name={t("experiments.bikecomputer.sweet.counted")} />
      {stairs.map((n) => (
        <line
          key={n}
          x1={x(Math.max(0, (n - 1) * step))}
          y1={y(n * step)}
          x2={x(Math.min(across, (n + 1) * step))}
          y2={y(n * step)}
          stroke={hue(MAGNET_HUE)}
          strokeWidth={3}
        />
      ))}
      <line
        x1={x(LOWEST_KMH)}
        y1={y(LOWEST_KMH)}
        x2={x(across)}
        y2={y(across)}
        stroke={hue(SHOWN_HUE)}
        strokeWidth={2.5}
      />
      {[counted.fewest, counted.most].map((n, i) => (
        <g key={n}>
          <circle cx={x(start.speed_kmh)} cy={y(n * step)} r={5} fill={hue(MAGNET_HUE)} />
          <text
            x={x(start.speed_kmh) + (i === 0 ? 8 : -8)}
            y={y(n * step) + (i === 0 ? 17 : -8)}
            fontSize={13}
            fontWeight={700}
            textAnchor={i === 0 ? "start" : "end"}
            className="fill-current"
            style={HALO}
          >
            {formatNumber(n * step, 1, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}
