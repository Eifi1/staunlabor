/**
 * The drawings of a spray can growing cold: `CanView` (the can cut open, its jet and a thermometer), `CoolingChart` (the can's
 * temperature over the seconds) and `FillingChart` (the temperature after ten seconds, over what was in the can).
 *
 * Apart from `spraycan-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `spraycan-sections.tsx` the text below it. Every number drawn is the port's (`simulate/spraycan.ts`); the can's shape, the jet's
 * spread and where the frost sits are a sketch.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { END_S, FILL_G, FLOW_G_S, moment, run, type Can, type Sample, type Tap } from "./simulate/spraycan";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];

/** A figure as it is written, without a minus before naught. */
export const plain = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits + 0;

/** The scene in its own units; the can stands at the left, the thermometer in the middle, the readings at the right. */
const SCENE = { width: 360, height: 290 } as const;
/** The can's inside, which the half litre fills. */
const INSIDE = { x: 32, y: 82, width: 96, height: 186 } as const;
const NOZZLE = { x: 92, y: 45 } as const;
const JET_LONG = 190;
/** The thermometer's tube, for -30 to 30 °C. */
const TUBE = { x: 194, width: 10, top: 106, base: 256, low: -30, high: 30 } as const;
const MARKS = [-20, 0, 20] as const;
const READINGS_X = 218;

/** What frost looks like, the same by day and night. */
const FROST = "#ffffff";
const FROST_EDGE = "#7fa6c4";
/** Crystals along both walls, scattered once: how far down the inside, and which wall. */
const CRYSTALS = Array.from({ length: 34 }, (_, k): Point => [((k * 0.618) % 1) * 0.96 + 0.02, k % 2]);

const heightAt = (celsius: number) =>
  TUBE.base - ((celsius - TUBE.low) / (TUBE.high - TUBE.low)) * (TUBE.base - TUBE.top);

/** The jet, as long as the flow is strong. */
function Jet({ flow, tap }: { flow: number; tap: Tap }) {
  const hue = useChartHue();
  const long = JET_LONG * Math.min(1, flow / FLOW_G_S[1]);
  if (long < 1) return null;
  const { x, y } = NOZZLE;
  const spread = long * 0.13;
  return (
    <g>
      <path
        d={`M${x},${y - 2}L${x + long},${y - spread - 2}V${y + spread + 2}L${x},${y + 2}Z`}
        fill={hue(0)}
        fillOpacity={tap === "liquid" ? 0.45 : 0.22}
      />
      {tap === "liquid" &&
        [-0.6, 0, 0.6].map((off) => (
          <path
            key={off}
            d={`M${x + 4},${y}L${x + long},${y + off * spread}`}
            stroke={hue(0)}
            strokeWidth={2}
            strokeDasharray="2 7"
          />
        ))}
    </g>
  );
}

/** Frost on the walls where liquid stands behind them. */
function Frost({ surface }: { surface: number }) {
  const { x, y, width, height } = INSIDE;
  return (
    <g fill={FROST} stroke={FROST_EDGE} strokeWidth={0.8}>
      {CRYSTALS.map(([down, side]) => [x + side * width + (side ? 5 : -5), y + down * height] as const)
        .filter(([, cy]) => cy >= surface)
        .map(([cx, cy]) => (
          <circle key={cy} cx={cx} cy={cy} r={3.6} />
        ))}
    </g>
  );
}

function CutCan({ now, tap }: { now: Sample; tap: Tap }) {
  const hue = useChartHue();
  const { x, y, width, height } = INSIDE;
  const middle = x + width / 2;
  // Half a litre is the inside's whole height.
  const surface = y + height * (1 - now.liquid_l / 0.5);
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={8} fill={hue(0)} fillOpacity={0.12} />
      <rect
        x={x}
        y={surface}
        width={width}
        height={y + height - surface}
        rx={Math.min(8, (y + height - surface) / 2)}
        fill={hue(0)}
        fillOpacity={0.55}
      />
      <rect x={x} y={y} width={width} height={height} rx={8} fill="none" stroke="currentColor" strokeWidth={4} />
      <path
        d={`M${middle - 26},${y - 2}q4,-16 14,-16h24q10,0 14,16`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      <rect x={middle - 9} y={NOZZLE.y - 9} width={NOZZLE.x - middle + 9} height={28} rx={3} fill="currentColor" />
      {tap === "liquid" && (
        <path
          d={`M${middle},${y - 18}V${y + height - 10}`}
          stroke="currentColor"
          strokeWidth={3}
          strokeDasharray="9 3"
        />
      )}
      {now.t_c <= 0 && <Frost surface={surface} />}
    </g>
  );
}

function Thermometer({ now, boilingC }: { now: Sample; boilingC: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { x, width, top, base } = TUBE;
  const level = heightAt(now.t_c);
  return (
    <g>
      <rect x={x - width / 2} y={top} width={width} height={base - top} rx={5} fill="var(--bg-surface-2)" />
      <rect x={x - 2.5} y={level} width={5} height={base - level} fill={hue(4)} />
      <circle cx={x} cy={base + 5} r={9} fill={hue(4)} />
      <rect
        x={x - width / 2}
        y={top}
        width={width}
        height={base - top}
        rx={5}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {MARKS.map((v) => (
        <g key={v}>
          <path d={`M${x - 11},${heightAt(v)}h6`} stroke="currentColor" />
          <text x={x - 14} y={heightAt(v) + 4} textAnchor="end" fontSize={12} className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${x - 8},${heightAt(boilingC)}h16`} stroke={hue(1)} strokeWidth={3} />
    </g>
  );
}

/** The can cut open with its valve held down: the liquid, what leaves, a thermometer and the readings of the moment. */
export function CanView({ can, now, boilingC }: { can: Can; now: Sample; boilingC: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const d = (key: string, v: number, digits: number) =>
    t(`experiments.spraycan.drawn.${key}`, { value: formatNumber(plain(v, digits), digits, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spraycan.view_can")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Jet flow={now.flow_g_s} tap={can.tap} />
      <CutCan now={now} tap={can.tap} />
      <Thermometer now={now} boilingC={boilingC} />
      <g fontSize={13} className="fill-current">
        <text x={READINGS_X} y={122}>
          {d("clock", now.s, 0)}
        </text>
        <text x={READINGS_X} y={156} fontSize={22} fontWeight={600}>
          {d("temperature", now.t_c, 1)}
        </text>
        <text x={READINGS_X} y={186}>
          {d("pressure", now.bar, 2)}
        </text>
        <text x={READINGS_X} y={208}>
          {d("out", now.sprayed_g, 1)}
        </text>
        <text x={READINGS_X} y={230}>
          {d("flow", now.flow_g_s, 2)}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
/** A chart's frame in its own units; what it spans, with its ticks. */
const FRAME = { width: 340, height: 224, left: 36, right: 324, top: 26, base: 180 } as const;
const DEGREES = [-30, -20, -10, 0, 10, 20, 30] as const;
const SECONDS = [0, 15, 30, 45, 60] as const;
const GRAMS = [0, 50, 100, 150, 200, 250] as const;

const yOf = (v: number) => FRAME.base - ((v + 30) / 60) * (FRAME.base - FRAME.top);
const xOf = (across: readonly number[], v: number) =>
  FRAME.left + (v / across[across.length - 1]) * (FRAME.right - FRAME.left);
const line = (across: readonly number[], points: readonly Point[]) =>
  points.map(([x, y]) => `${xOf(across, x).toFixed(1)},${yOf(y).toFixed(1)}`).join(" ");

/** A chart with its axes and their names, and a line at 0 °C. */
function Chart({
  across,
  label,
  names,
  children,
}: {
  across: readonly number[];
  label: string;
  names: readonly [string, string];
  children: ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base, width, height } = FRAME;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
        <path d={`M${left},${yOf(0)}H${right}`} stroke="currentColor" strokeDasharray="2 4" />
        {DEGREES.map((v) => (
          <text key={v} x={left - 5} y={yOf(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {across.map((v) => (
          <g key={v}>
            <path d={`M${xOf(across, v)},${base}v4`} stroke="currentColor" />
            <text x={xOf(across, v)} y={base + 16} textAnchor="middle">
              {formatNumber(v, 0, locale)}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {names[1]}
        </text>
        <text x={right} y={height - 8} textAnchor="end">
          {names[0]}
        </text>
      </g>
      {children}
    </svg>
  );
}

/** The can's temperature over the seconds, the propellant's boiling point, and the moment the clock shows. */
export function CoolingChart({
  samples,
  now,
  boilingC,
}: {
  samples: readonly Sample[];
  now: Sample;
  boilingC: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.spraycan.chart.${key}`);
  const points = samples.map((x): Point => [x.s, x.t_c]);
  return (
    <>
      <Chart across={SECONDS} label={t("experiments.spraycan.view_cooling")} names={[c("time"), c("temperature")]}>
        <path
          d={`M${FRAME.left},${yOf(boilingC)}H${FRAME.right}`}
          stroke={hue(1)}
          strokeWidth={2}
          strokeDasharray="8 4"
        />
        <polyline points={line(SECONDS, points)} fill="none" stroke={hue(4)} strokeWidth={2.4} />
        <circle cx={xOf(SECONDS, now.s)} cy={yOf(now.t_c)} r={5} fill={hue(4)} />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(4)}>{c("can")}</Key>
        <Key stroke={hue(1)} dash="8 4">
          {c("boiling")}
        </Key>
      </p>
    </>
  );
}

/** How long both cans of the trick's chart spray, s, and every how many grams they are reckoned. */
const TRICK_S = 10;
const FILLINGS = Array.from({ length: 23 }, (_, k) => FILL_G[0] + (k * (FILL_G[1] - FILL_G[0])) / 22);

const afterTen = (start: Can, tap: Tap) =>
  FILLINGS.map((fill_g): Point => [fill_g, moment(run({ ...start, tap, fill_g }, TRICK_S), END_S).t_c]);

/** The emptier the can, the colder it is after the same ten seconds: with vapour let out, and with liquid. */
export function FillingChart({ start }: { start: Can }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.spraycan.chart.${key}`);
  const [vapour, liquid] = useMemo(() => [afterTen(start, "vapour"), afterTen(start, "liquid")], [start]);
  return (
    <>
      <Chart across={GRAMS} label={t("experiments.spraycan.view_filling")} names={[c("filling"), c("after_ten")]}>
        <polyline points={line(GRAMS, vapour)} fill="none" stroke={hue(4)} strokeWidth={2.4} />
        <polyline points={line(GRAMS, liquid)} fill="none" stroke={hue(0)} strokeWidth={2.4} strokeDasharray="9 3" />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(4)}>{c("vapour")}</Key>
        <Key stroke={hue(0)} dash="9 3">
          {c("liquid")}
        </Key>
      </p>
    </>
  );
}
