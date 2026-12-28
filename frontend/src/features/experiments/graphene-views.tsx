/**
 * The drawings of the sheet one atom thick: `WindowsView` (four lit windows, one partly covered, to be tapped), `StepsView` (the light
 * behind more and more layers) and `TrickView` (what becomes of the light, by the number of layers).
 *
 * The page (`graphene-page.tsx`) holds the state and the play, `graphene-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/graphene.ts`).
 */

import { useMemo, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, LAYERS } from "./simulate/graphene";
import { STAGE, VIEW_FRAME } from "./stage";

const SWALLOWED_HUE = 0;
const REFLECTED_HUE = 1;
const EDGE_HUE = 1;

/** A share in per cent, neither rounded up to all of it nor down to nothing. */
export function percent(share: number, locale: string): string {
  if (share > 0.9995) return `>${formatNumber(99.9, 1, locale)}`;
  if (share < 0.0005) return `<${formatNumber(0.1, 1, locale)}`;
  return formatNumber(100 * share, 1, locale);
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, o?: Record<string, string>) => t(`experiments.graphene.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    share: (value: number) => percent(value, locale),
  };
}

const greyOf = (level: number) => `rgb(${level},${level},${level})`;

/** The windows in the drawing's own units: a window's size, and each one's upper left corner. */
const PANES = { width: 330, height: 226, wide: 150, high: 88 };
const CORNERS = [
  [10, 20],
  [170, 20],
  [10, 130],
  [170, 130],
] as const;
/** The sheet's outline in its window, another in each. */
const SHEETS = [
  "48,88 62,30 105,14 128,40 150,36 150,88",
  "0,50 34,28 70,40 96,88 0,88",
  "60,0 52,36 84,62 122,50 138,0",
  "30,22 80,12 118,34 104,72 56,76 24,54",
] as const;
/** How many windows there are to hide the sheet in. */
export const WINDOWS = CORNERS.length;

/** One window, lit from behind; with `onPick` a button for the hand and the keyboard. */
function Pane({ at, name, onPick }: { at: number; name: string; onPick: (window: number) => void }) {
  const [x, y] = CORNERS[at];
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPick(at);
  };
  return (
    <rect
      x={x}
      y={y}
      width={PANES.wide}
      height={PANES.high}
      role="button"
      tabIndex={0}
      aria-label={name}
      fill="transparent"
      strokeWidth={3}
      className="cursor-pointer stroke-transparent outline-none focus-visible:stroke-current"
      onClick={() => onPick(at)}
      onKeyDown={onKeyDown}
    />
  );
}

/** Four windows full of light, the sheet in one of them, its edge drawn in once it is out. */
export function WindowsView({
  layers,
  place,
  open,
  onPick,
}: {
  layers: number;
  place: number;
  open: boolean;
  onPick: (window: number) => void;
}) {
  const { w } = useWords();
  const hue = useChartHue();
  const grey = useMemo(() => figures({ layers }).grey, [layers]);
  return (
    <svg
      viewBox={`0 0 ${PANES.width} ${PANES.height}`}
      role="group"
      aria-label={w("view_windows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {CORNERS.map(([x, y], at) => (
        <g key={`${x} ${y}`}>
          <text x={x + PANES.wide / 2} y={y - 6} fontSize={12} textAnchor="middle" className="fill-current">
            {w("windows.name", { window: String(at + 1) })}
          </text>
          <rect x={x} y={y} width={PANES.wide} height={PANES.high} fill="#fff" />
          {at === place && (
            <polygon
              points={SHEETS[at]}
              transform={`translate(${x} ${y})`}
              fill={greyOf(grey)}
              stroke={open ? hue(EDGE_HUE) : "none"}
              strokeWidth={2}
            />
          )}
          {/* Over the sheet: a gap in the frame would give its window away. */}
          <rect x={x} y={y} width={PANES.wide} height={PANES.high} fill="none" stroke="currentColor" />
        </g>
      ))}
      {CORNERS.map(([x, y], at) => (
        <Pane key={`${x} ${y}`} at={at} name={w("windows.name", { window: String(at + 1) })} onPick={onPick} />
      ))}
    </svg>
  );
}

/** The steps in their own units: the first field's edge, a field's width, the light's upper edge, where the layers begin and end. */
const STEPS = { width: 330, height: 190, left: 12, field: 34, top: 40, from: 54, base: 146 };
const STACKS = [1, 2, 5, 10, 20, 50, 100, 200, 500];

/** The same light behind more and more layers, each field in the grey a screen has for it. */
export function StepsView() {
  const { w, n } = useWords();
  const fields = useMemo(() => STACKS.map((layers) => ({ layers, shown: figures({ layers }) })), []);
  const across = STACKS.length * STEPS.field;
  return (
    <svg
      viewBox={`0 0 ${STEPS.width} ${STEPS.height}`}
      role="img"
      aria-label={w("view_steps")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={STEPS.left} y={16} fontSize={12} className="fill-current">
        {w("steps.layers")}
      </text>
      <rect x={STEPS.left} y={STEPS.top} width={across} height={STEPS.base - STEPS.top} fill="#fff" />
      {fields.map(({ layers, shown }, i) => {
        const x = STEPS.left + i * STEPS.field;
        return (
          <g key={layers} fontSize={12} textAnchor="middle" className="fill-current">
            <rect
              x={x}
              y={STEPS.from}
              width={STEPS.field}
              height={STEPS.base - STEPS.from}
              fill={greyOf(shown.grey)}
              shapeRendering="crispEdges"
            />
            <text x={x + STEPS.field / 2} y={STEPS.top - 7}>
              {n(layers, 0)}
            </text>
            <text x={x + STEPS.field / 2} y={STEPS.base + 16}>
              {n(100 * shown.through, 1)}
            </text>
          </g>
        );
      })}
      <rect
        x={STEPS.left}
        y={STEPS.top}
        width={across}
        height={STEPS.base - STEPS.top}
        fill="none"
        stroke="currentColor"
      />
      <text x={STEPS.left} y={STEPS.height - 8} fontSize={12} className="fill-current">
        {w("steps.through")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units. */
const CHART = { width: 330, height: 250, left: 46, right: 312, top: 66, base: 204 };
const TICKS_LAYERS = [1, 10, 100, 1000];
const TICKS_SHARE = [0, 0.25, 0.5, 0.75, 1];
/** The points drawn, so many to a tenfold. */
const POINTS = 20;

/** Every number of layers the chart is drawn at, evenly on its logarithmic scale, each once. */
function stacksDrawn(): number[] {
  const count = Math.round(POINTS * Math.log10(LAYERS[1]));
  return [...new Set(Array.from({ length: count + 1 }, (_, i) => Math.round(10 ** (i / POINTS))))];
}

/** What becomes of the light: the part that goes through from below, the part that comes back from above, the swallowed between. */
export function TrickView() {
  const { w, n } = useWords();
  const hue = useChartHue();
  const runs = useMemo(() => stacksDrawn().map((layers) => ({ layers, shown: figures({ layers }) })), []);
  const x = (layers: number) => CHART.left + (Math.log10(layers) / Math.log10(LAYERS[1])) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const line = (share: (run: (typeof runs)[number]) => number) =>
    runs.map((run) => `${x(run.layers).toFixed(1)},${y(share(run)).toFixed(1)}`);
  const edges = [
    line(() => 1),
    line((run) => 1 - run.shown.reflected),
    line((run) => run.shown.through),
    line(() => 0),
  ];
  const parts = [
    { key: "reflected", fill: hue(REFLECTED_HUE), opacity: 0.8 },
    { key: "swallowed", fill: hue(SWALLOWED_HUE), opacity: 0.8 },
    { key: "through", fill: "currentColor", opacity: 0.12 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(({ key, fill, opacity }, i) => (
        <g key={key}>
          <polygon points={[...edges[i], ...[...edges[i + 1]].reverse()].join(" ")} fill={fill} fillOpacity={opacity} />
          <rect
            x={10}
            y={6 + 17 * i}
            width={12}
            height={11}
            fill={fill}
            fillOpacity={opacity}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
          <text x={28} y={16 + 17 * i} fontSize={12} className="fill-current">
            {w(`trick.${key}`)}
          </text>
        </g>
      ))}
      {TICKS_SHARE.map((share) => (
        <g key={share}>
          <line x1={CHART.left - 4} y1={y(share)} x2={CHART.left} y2={y(share)} stroke="currentColor" />
          <text x={CHART.left - 7} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {w("percent", { share: n(100 * share, 0) })}
          </text>
        </g>
      ))}
      {TICKS_LAYERS.map((layers) => (
        <g key={layers}>
          <line x1={x(layers)} y1={CHART.base} x2={x(layers)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(layers)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {n(layers, 0)}
          </text>
        </g>
      ))}
      <rect
        x={CHART.left}
        y={CHART.top}
        width={CHART.right - CHART.left}
        height={CHART.base - CHART.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {w("steps.layers")}
      </text>
    </svg>
  );
}
