/**
 * The drawings of the page "The hollow ball from a 3D printer": `SectionView` (the ball cut open, as far as it is printed, with its
 * supports) and `ThreadView` (the rim of the last layer, enlarged: thread upon thread, and which of them lie in the air).
 *
 * Apart from `layerprint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every length is the port's
 * (`simulate/layerprint.ts`); here are only the scale and the colours. A ball of two thousand layers is drawn in some 250 steps:
 * more could not be told apart.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { LayerprintFigures, Rim, Setup } from "./simulate/layerprint";
import { STAGE, VIEW_FRAME } from "./stage";

const WALL_HUE = 0;
/** Grey, the picture's own ink: beside the wall's colour and the red it cannot be mistaken. */
const SUPPORT = "currentColor";
const SUPPORT_OPACITY = 0.35;
const AIR = "var(--danger)";
const WORDS = 14;

const SECTION = { width: 400, height: 300, plate: 262, ball: 216, halves: 175, steps: 250 } as const;
/** Where the pieces' axes stand: one ball, or two halves side by side. */
const AXES = { whole: [200], halves: [104, 296] } as const;

const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** The scale of the cut, in px a mm, and how high a height above the ball's middle is drawn. */
interface Place {
  k: number;
  y: (z: number) => number;
}

/** A body of layers, each as wide as `radius` says, as one closed outline about the axis `x`. */
function stackPath(layers: readonly Rim[], radius: (rim: Rim) => number, h: number, x: number, place: Place): string {
  const stride = Math.max(1, Math.ceil(layers.length / SECTION.steps));
  const right: string[] = [];
  const left: string[] = [];
  for (let n = 0; n < layers.length; n += stride) {
    const reach = place.k * radius(layers[n]);
    if (reach <= 0) continue;
    const low = place.y(layers[n].z_mm - h / 2);
    const high = place.y(layers[Math.min(n + stride, layers.length) - 1].z_mm + h / 2);
    right.push(at(x + reach, low), at(x + reach, high));
    left.push(at(x - reach, low), at(x - reach, high));
  }
  return right.length > 0 ? `M${[...right, ...left.reverse()].join("L")}Z` : "";
}

/** The outline the print is to have: the circle or the half of it that this piece is. */
function goalPath(setup: Setup, radius: number, x: number, place: Place): string {
  const [r, y] = [place.k * radius, place.y(0)];
  const arc = (sweep: 0 | 1) => `M${at(x - r, y)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${at(x + r, y)}`;
  return [setup.way !== "bowls" ? arc(1) : "", setup.way !== "domes" ? arc(0) : ""].join("");
}

/** One piece: its supports, its wall, and in red what no support holds up. */
function Piece({
  setup,
  shown,
  layers,
  x,
  place,
}: {
  setup: Setup;
  shown: LayerprintFigures;
  layers: readonly Rim[];
  x: number;
  place: Place;
}) {
  const hue = useChartHue();
  const h = setup.layer_mm;
  const radius = setup.diameter_mm / 2;
  const { outside_mm: outside, inside_mm: inside } = shown;
  const body = (of: (rim: Rim) => number) => stackPath(layers, of, h, x, place);
  const ball = body((rim) => rim.outer_mm);
  const inAir =
    setup.support === "on"
      ? []
      : layers
          .filter((rim) => Math.max(rim.out_mm, rim.in_mm) > setup.width_mm / 2)
          .map((rim) => {
            const [from, to] =
              rim.out_mm > rim.in_mm
                ? [rim.outer_mm - rim.out_mm, rim.outer_mm]
                : [rim.inner_mm, rim.inner_mm + rim.in_mm];
            const y = place.y(rim.z_mm);
            return [1, -1].map((s) => `M${at(x + s * place.k * from, y)}L${at(x + s * place.k * to, y)}`).join("");
          });
  return (
    <g data-testid="piece">
      <path
        data-testid="support-outside"
        d={body((rim) => (rim.z_mm < 0 && rim.outer_mm < outside ? outside : 0))}
        fill={SUPPORT}
        fillOpacity={SUPPORT_OPACITY}
      />
      <path d={ball} fill="var(--bg-surface)" />
      <path
        data-testid="support-inside"
        d={body((rim) => Math.min(inside, rim.inner_mm))}
        fill={SUPPORT}
        fillOpacity={SUPPORT_OPACITY}
      />
      <path data-testid="wall" d={ball + body((rim) => rim.inner_mm)} fillRule="evenodd" fill={hue(WALL_HUE)} />
      <path
        d={goalPath(setup, radius, x, place) + goalPath(setup, radius - setup.wall_mm, x, place)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      {inAir.length > 0 && <path data-testid="in-air" d={inAir.join("")} fill="none" stroke={AIR} strokeWidth={2.5} />}
    </g>
  );
}

/** Which rim of the last layer is looked at, the one that reaches further, and its radius. */
function rimOf(top: Rim): { side: "out" | "in"; edge: number } {
  return top.in_mm > top.out_mm ? { side: "in", edge: top.inner_mm } : { side: "out", edge: top.outer_mm };
}

/** The ball cut through its middle, as far as it is printed, with the nozzle above the wall and a ring where `ThreadView` looks. */
export function SectionView({ setup, shown, rims }: { setup: Setup; shown: LayerprintFigures; rims: readonly Rim[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { way, layer_mm: h, diameter_mm } = setup;
  const layers = useMemo(() => rims.slice(0, shown.printed), [rims, shown.printed]);
  const axes: readonly number[] = way === "whole" ? AXES.whole : AXES.halves;
  const k = (way === "whole" ? SECTION.ball : SECTION.halves) / diameter_mm;
  const floor = rims[0].z_mm - h / 2;
  const place: Place = { k, y: (z) => SECTION.plate - k * (z - floor) };
  const top = layers.at(-1);
  const head = top
    ? at(axes[axes.length - 1] - (k * (top.outer_mm + top.inner_mm)) / 2, place.y(top.z_mm + h / 2))
    : at(axes[axes.length - 1], SECTION.plate);
  return (
    <svg
      viewBox={`0 0 ${SECTION.width} ${SECTION.height}`}
      role="img"
      aria-label={t("experiments.layerprint.view_section")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {axes.map((x) => (
        <Piece key={x} setup={setup} shown={shown} layers={layers} x={x} place={place} />
      ))}
      <path d={`M8 ${SECTION.plate}H392`} stroke="currentColor" strokeWidth={2} />
      {shown.printed < shown.layers && (
        <path data-testid="nozzle" d={`M${head}l-4 -8h-5v-18h18v18h-5z`} fill="currentColor" />
      )}
      {top && (
        <circle
          data-testid="lens"
          cx={axes[0] + k * rimOf(top).edge}
          cy={place.y(top.z_mm)}
          r={9}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth={2}
        />
      )}
      <path d={`M16 278v10h${(10 * k).toFixed(1)}v-10`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={24 + 10 * k} y={289} fontSize={WORDS} className="fill-current">
        {formatNumber(10, 0, locale)}
        {"\u00a0mm"}
      </text>
    </svg>
  );
}

/** The enlarged rim: a thread is so many px wide, the last layer's top stands at `top`, its rim at `out` or `in`. */
const LENS = { width: 400, height: 260, thread: 90, top: 48, out: 270, in: 130, measure: 34 } as const;

interface Thread {
  key: string;
  x: number;
  y: number;
  inAir: boolean;
}

/** The threads of one layer that the enlarged picture shows, from its rim inwards. `x` turns a radius into a place. */
function threadsOf(
  rim: Rim,
  row: { n: number; y: number },
  side: "out" | "in",
  setup: Setup,
  x: (r: number) => number,
): Thread[] {
  const { width_mm: w, layer_mm: h } = setup;
  // Threads side by side overlap a little, so that they fill the layer (Slic3r's "Flow Math").
  const apart = w - h * (1 - Math.PI / 4);
  const { outer_mm: outer, inner_mm: inner } = rim;
  const runs: readonly (readonly [number, number])[] =
    side === "out"
      ? [[outer, inner > 0 ? inner : -outer]]
      : [
          [inner, outer],
          [-inner, -outer],
        ];
  const step = side === "out" ? rim.out_mm : rim.in_mm;
  return runs.flatMap(([from, to], run) => {
    const way = Math.sign(to - from);
    const count = Math.max(1, Math.floor((Math.abs(to - from) - w) / apart + 1.5));
    const found: Thread[] = [];
    for (let m = 0; m < count; m += 1) {
      const start = from + way * m * apart;
      const left = x(Math.min(start, start + way * w));
      if (way > 0 ? left > LENS.width : left + LENS.thread < 0) break;
      if (left > LENS.width || left + LENS.thread < 0) continue;
      found.push({ key: `${row.n}-${run}-${m}`, x: left, y: row.y, inAir: step - m * apart > w / 2 });
    }
    return found;
  });
}

/** The supports level with a layer, each from one radius to another: outside the ball, and across the hollow. */
function supportsOf(rim: Rim, shown: LayerprintFigures): (readonly [number, number])[] {
  const reach = Math.min(shown.inside_mm, rim.inner_mm);
  const outside = rim.z_mm < 0 && rim.outer_mm < shown.outside_mm;
  return [
    ...(outside ? [[rim.outer_mm, shown.outside_mm] as const] : []),
    ...(reach > 0 ? [[-reach, reach] as const] : []),
  ];
}

/** How far the last layer reaches past the one beneath, measured above it. */
function Measure({ from, to, step }: { from: number; to: number; step: number }) {
  const locale = useLocale();
  const outwards = to > from;
  return (
    <g>
      <path
        data-testid="reach"
        d={`M${at(from, LENS.measure)}H${to.toFixed(1)}M${at(from, LENS.measure - 6)}V${LENS.top}M${at(to, LENS.measure - 6)}V${LENS.top}`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={1.5}
      />
      <text
        x={outwards ? to + 4 : to - 4}
        y={LENS.measure - 14}
        textAnchor={outwards ? "end" : "start"}
        fontSize={WORDS}
        fill="var(--text-primary)"
      >
        {formatNumber(step, 2, locale)}
        {"\u00a0mm"}
      </text>
    </g>
  );
}

/** The rim of the last layer and of those beneath it, thread upon thread; those with more than half their width in the air in red. */
export function ThreadView({ setup, shown, rims }: { setup: Setup; shown: LayerprintFigures; rims: readonly Rim[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = LENS.thread / setup.width_mm;
  const high = k * setup.layer_mm;
  const top = shown.printed > 0 ? rims[shown.printed - 1] : null;
  const { side, edge } = top ? rimOf(top) : { side: "out" as const, edge: 0 };
  const x = (r: number) => LENS[side] + k * (r - edge);
  const count = Math.min(shown.printed, Math.ceil((LENS.height - LENS.top) / high));
  const rows = Array.from({ length: count }, (_, n) => ({
    n,
    y: LENS.top + n * high,
    rim: rims[shown.printed - 1 - n],
  }));
  const step = shown.step_mm ?? 0;
  // The plate itself, where the lowest layer is in sight or nothing is printed yet.
  const plate = count === shown.printed ? LENS.top + (top ? count * high : LENS.height / 2) : null;
  return (
    <svg
      viewBox={`0 0 ${LENS.width} ${LENS.height}`}
      role="img"
      aria-label={t("experiments.layerprint.view_threads")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows
        .flatMap(({ n, y, rim }) =>
          supportsOf(rim, shown).map(([from, to], i) => ({
            key: `${n}-${i}`,
            y,
            from: Math.max(0, x(from)),
            to: Math.min(LENS.width, x(to)),
          })),
        )
        .filter(({ from, to }) => to > from)
        .map(({ key, y, from, to }) => (
          <rect
            key={key}
            data-testid="lens-support"
            x={from}
            y={y}
            width={to - from}
            height={high}
            fill={SUPPORT}
            fillOpacity={SUPPORT_OPACITY}
          />
        ))}
      {rows
        .flatMap(({ n, y, rim }) => threadsOf(rim, { n, y }, side, setup, x))
        .map((thread) => (
          <rect
            key={thread.key}
            data-testid={thread.inAir ? "thread-in-air" : "thread"}
            x={thread.x}
            y={thread.y}
            width={LENS.thread}
            height={high}
            rx={high / 2}
            fill={thread.inAir ? AIR : hue(WALL_HUE)}
            stroke="var(--bg-surface-2)"
            strokeWidth={Math.min(1.5, high / 6)}
          />
        ))}
      {plate !== null && <path d={`M0 ${plate.toFixed(1)}H${LENS.width}`} stroke="currentColor" strokeWidth={3} />}
      {step >= 0.005 && (
        <Measure from={LENS[side] + (side === "out" ? -k * step : k * step)} to={LENS[side]} step={step} />
      )}
    </svg>
  );
}

/** What the colours stand for. */
export function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colours = [
    { key: "wall", colour: hue(WALL_HUE), opacity: 1 },
    { key: "support", colour: SUPPORT, opacity: SUPPORT_OPACITY },
    { key: "air", colour: AIR, opacity: 1 },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {colours.map(({ key, colour, opacity }) => (
        <li key={key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
            <rect width={12} height={12} rx={3} fill={colour} fillOpacity={opacity} />
          </svg>
          {t(`experiments.layerprint.legend.${key}`)}
        </li>
      ))}
    </ul>
  );
}
