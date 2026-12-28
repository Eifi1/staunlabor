/**
 * The drawings of the page "The giant at the end of the corridor": `RunView` (the two figures the visitor
 * makes equal, before the whole corridor, its edges or nothing), `TriesView` (every setting and the means),
 * `ModelView` (the giant beside a figure as tall as the near one) and `DistanceChart`.
 *
 * Apart from `corridor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The corridor is a
 * central projection, 4 m wide and 3 m high, the eye at half its height; the drawing's units are its pixels.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FIGURE_M, NEAR_M, RUN_FAR_M, byDistance, type CorridorFigures, type Setup } from "./simulate/corridor";
import { summary } from "./simulate/misjudge";
import { STAGE, VIEW_FRAME } from "./stage";

export const KINDS = ["whole", "edges", "none"] as const;
export type Kind = (typeof KINDS)[number];

const FIGURE_HUE = 2;
const TRUE_HUE = 3;

const WIDTH = 400;
const HEIGHT = 300;
/** The picture's plane and the end wall, metres away; half the corridor's width and height, metres. */
const HALL = { front: 2.5, back: 14, half: 2, eye: 1.5 } as const;
/** How far left and right of the middle the two figures stand, metres. */
const ASIDE = 0.9;
/** The doors and the lamps, from and to, metres away; a door's top above the eye and a lamp's half width. */
const BAYS = [
  [4, 5],
  [7, 8],
  [10, 11],
] as const;
const DOOR_TOP = 0.6;
const LAMP = 0.4;

/** The drawing's units for one metre at this distance. */
const scaleAt = (far: number) => (HEIGHT / (2 * HALL.eye)) * (HALL.front / far);
/** A point `x` right of the middle and `y` below the eye, metres, at this distance. */
const at = (x: number, y: number, far: number): [number, number] => [
  WIDTH / 2 + x * scaleAt(far),
  HEIGHT / 2 + y * scaleAt(far),
];
const quad = (...points: [number, number][]) => points.map((p) => p.join()).join(" ");

/** A figure with its sign, one decimal, naught without a sign. */
export function signed(value: number, locale: string): string {
  const tenths = Math.round(value * 10) / 10;
  const size = formatNumber(Math.abs(tenths), 1, locale);
  return tenths === 0 ? size : `${tenths > 0 ? "+" : "−"}${size}`;
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {children}
    </svg>
  );
}

/** The four edges and the end wall. */
function Edges() {
  const { front, back, half, eye } = HALL;
  const corners = [
    [-half, -eye],
    [half, -eye],
    [half, eye],
    [-half, eye],
  ] as const;
  return (
    <g data-testid="edges" stroke="currentColor" strokeWidth={2} fill="none">
      {corners.map(([x, y]) => {
        const [x1, y1] = at(x, y, front);
        const [x2, y2] = at(x, y, back);
        return <line key={`${x},${y}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      <polygon points={quad(...corners.map(([x, y]) => at(x, y, back)))} />
    </g>
  );
}

/** What else tells the depth: the floor's tiles, the doors and the lamps. */
function Furnishing() {
  const { front, back, half, eye } = HALL;
  const across = Array.from({ length: back - 3 }, (_, k) => 3 + k);
  return (
    <g data-testid="furnishing" stroke="currentColor" strokeWidth={1}>
      {across.map((far) => {
        const [x1, y] = at(-half, eye, far);
        return <line key={far} x1={x1} x2={WIDTH - x1} y1={y} y2={y} />;
      })}
      {[-1, 0, 1].map((x) => {
        const [x1, y1] = at(x, eye, front);
        const [x2, y2] = at(x, eye, back);
        return <line key={x} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {BAYS.map(([from, to]) => (
        <g key={from} fill="currentColor" fillOpacity={0.3}>
          {[-half, half].map((x) => (
            <polygon
              key={x}
              points={quad(at(x, eye, from), at(x, -DOOR_TOP, from), at(x, -DOOR_TOP, to), at(x, eye, to))}
            />
          ))}
          <polygon
            points={quad(at(-LAMP, -eye, from), at(LAMP, -eye, from), at(LAMP, -eye, to), at(-LAMP, -eye, to))}
          />
        </g>
      ))}
    </g>
  );
}

/** What stands behind the figures; `opacity` is the preview's, which fades it. */
function Corridor({ kind, opacity = 1 }: { kind: Kind; opacity?: number }) {
  if (kind === "none") return null;
  return (
    <g data-testid="corridor" opacity={0.6 * opacity}>
      {kind === "whole" && <Furnishing />}
      <Edges />
    </g>
  );
}

/** A figure like a skittle, standing at `side` of the middle, `far` metres away, `tall` units high. */
function Skittle({ side, far, tall }: { side: -1 | 0 | 1; far: number; tall: number }) {
  const [x, foot] = at(side * ASIDE, HALL.eye, far);
  const wide = 0.34 * tall;
  const head = 0.13 * tall;
  return (
    <>
      <rect x={x - wide / 2} y={foot - 0.72 * tall} width={wide} height={0.72 * tall} rx={0.14 * tall} />
      <circle cx={x} cy={foot - tall + head} r={head} />
    </>
  );
}

/** The two figures before what stands behind them; once told, how tall the near one is, dashed at the far one's place. */
export function RunView({
  kind,
  near,
  far,
  told,
  opacity,
}: {
  kind: Kind;
  near: number;
  far: number;
  told: boolean;
  opacity?: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <Frame label={t(`experiments.corridor.view.${kind}`)}>
      <Corridor kind={kind} opacity={opacity} />
      <g fill={hue(FIGURE_HUE)}>
        <Skittle side={-1} far={NEAR_M} tall={near} />
        <g data-testid="far">
          <Skittle side={1} far={RUN_FAR_M} tall={far} />
        </g>
      </g>
      {told && (
        <g data-testid="same" fill="none" stroke={hue(TRUE_HUE)} strokeWidth={2.5} strokeDasharray="6 4">
          <Skittle side={1} far={RUN_FAR_M} tall={near} />
        </g>
      )}
    </Frame>
  );
}

/** Words on a ground of their own, so that no line runs through them. */
function Label({ x, y, wide, children }: { x: number; y: number; wide: number; children: string }) {
  return (
    <g>
      <rect x={x - wide / 2} y={y - 13} width={wide} height={18} rx={3} fill="var(--bg-surface-2)" />
      <text x={x} y={y} textAnchor="middle" fontSize={14} className="fill-current">
        {children}
      </text>
    </g>
  );
}

/** The two equal pictures, and between them a figure as tall as the near one at the far one's distance. */
export function ModelView({ setup, shown }: { setup: Setup; shown: CorridorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { far_m: far } = setup;
  const tall = FIGURE_M * scaleAt(NEAR_M);
  const [x, foot] = at(ASIDE, HALL.eye, far);
  const metres = (value: number) => `${formatNumber(value, 2, locale)}\u00a0m`;
  return (
    <Frame label={t("experiments.corridor.view.model")}>
      <Corridor kind="whole" />
      <g fill={hue(FIGURE_HUE)}>
        <Skittle side={-1} far={NEAR_M} tall={tall} />
        <Skittle side={1} far={far} tall={tall} />
      </g>
      <g data-testid="same" fill={hue(TRUE_HUE)}>
        <Skittle side={0} far={far} tall={FIGURE_M * scaleAt(far)} />
      </g>
      <Label x={WIDTH / 2} y={foot + 17} wide={54}>
        {metres(FIGURE_M)}
      </Label>
      <Label x={x + 46} y={foot - tall / 2 + 5} wide={54}>
        {metres(shown.height_m)}
      </Label>
    </Frame>
  );
}

/** The settings: per cent from end to end, a row's height, where its words and its dots stand. */
const TRIES = { height: 176, x: 24, length: 352, low: -20, high: 40, row: 48, words: 20, dots: 38, axis: 166 } as const;

function triesX(larger: number): number {
  const { x, length, low, high } = TRIES;
  return x + (length * (Math.min(high, Math.max(low, larger)) - low)) / (high - low);
}

/** One ground's settings, dot by dot; from two on their mean and its band. */
function TriesRow({ kind, larger, top }: { kind: Kind; larger: readonly number[]; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const color = useChartHue()(FIGURE_HUE);
  const all = larger.length > 0 ? summary(larger) : null;
  const y = top + TRIES.dots;
  const zero = triesX(0);
  const range = all?.band == null ? "" : ` ± ${formatNumber(all.band, 1, locale)}`;
  return (
    <g data-testid={`tries-${kind}`}>
      <g className="fill-current" fontSize={14}>
        <text x={TRIES.x} y={top + TRIES.words}>
          {t(`experiments.corridor.run.pick_${kind}`)}
        </text>
        <text x={TRIES.x + TRIES.length} y={top + TRIES.words} textAnchor="end">
          {all && `${signed(all.mean, locale)}${range}\u00a0%`}
        </text>
      </g>
      <line x1={TRIES.x} x2={TRIES.x + TRIES.length} y1={y} y2={y} stroke="currentColor" opacity={0.3} />
      <line x1={zero} x2={zero} y1={y - 8} y2={y + 8} stroke="currentColor" strokeWidth={2} />
      {all?.band != null && (
        <rect
          x={triesX(all.mean - all.band)}
          y={y - 6}
          width={triesX(all.mean + all.band) - triesX(all.mean - all.band)}
          height={12}
          rx={3}
          fill={color}
          opacity={0.3}
        />
      )}
      {larger.map((one, k) => (
        <circle key={k} data-testid="try" cx={triesX(one)} cy={y} r={4} fill={color} />
      ))}
    </g>
  );
}

/** Every setting so far, as by how much larger an equal far figure looked. */
export function TriesView({ tries }: { tries: Record<Kind, readonly number[]> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${TRIES.height}`}
      role="img"
      aria-label={t("experiments.corridor.view.tries")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {KINDS.map((kind, k) => (
        <TriesRow key={kind} kind={kind} larger={tries[kind]} top={k * TRIES.row} />
      ))}
      {[-20, 0, 20, 40].map((larger) => (
        <text key={larger} x={triesX(larger)} y={TRIES.axis} fontSize={13} textAnchor="middle" className="fill-current">
          {`${signed(larger, locale).replace(/[.,]0$/, "")}\u00a0%`}
        </text>
      ))}
    </svg>
  );
}

/** How many times as tall the far figure looks over its distance: for the depth's weight set, and taken for real. */
export function DistanceChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.corridor.chart.${key}`);
  const real = byDistance(1);
  const rows = byDistance(setup.index).map(([far, seen], k) => ({ far, seen, real: real[k][1] }));
  return (
    <SeriesChart
      rows={rows}
      series={[
        { key: "seen", label: c("seen"), color: hue(FIGURE_HUE) },
        { key: "real", label: c("real"), color: hue(TRUE_HUE) },
      ]}
      axes={[{ id: "y", title: c("times"), format: (v) => formatNumber(v, 1, locale), includeZero: true }]}
      x={{ key: "far", title: c("far"), format: (v) => formatNumber(v, 0, locale) }}
      references={[{ axis: "x", value: setup.far_m }]}
      animationMs={0}
    />
  );
}
