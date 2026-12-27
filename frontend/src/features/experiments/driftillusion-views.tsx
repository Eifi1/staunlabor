/**
 * The drawings of the page "It stands still and yet it turns": `WheelsView`, `GreyMap`, `DetectorsView`.
 *
 * `driftillusion-page.tsx` holds the state and the play, `driftillusion-sections.tsx` the text below it.
 * The wheels are drawn in light, not in the theme's colours, in either appearance: their greys are the
 * exhibit, and no word stands on them.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BEFORE,
  figures,
  MARKED_FIRST,
  MARKED_SECOND,
  OPPOSITE,
  STRONGEST,
  type DriftFigures,
  type Pattern,
} from "./simulate/driftillusion";
import { levelOf } from "./simulate/machbands";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of a movement in the order black, first grey, white, second grey, and against it. */
const ALONG_HUE = 0;
const AGAINST_HUE = 3;

/** A share of white's light as the screen's colour. */
const grey = (light: number) => {
  const level = levelOf(light);
  return `rgb(${level} ${level} ${level})`;
};

const VIEW = { width: 560, height: 290, left: 145, right: 415, middle: 145 } as const;
/** The rings' edges, each four fifths of the one before, and the cycles of four greys in a ring. */
const EDGES = [132, 105.6, 84.5, 67.6, 54.1, 43.2] as const;
const CYCLES = 10;
const CELLS = 4 * CYCLES;

const at = (radius: number, cell: number) => {
  const angle = (2 * Math.PI * cell) / CELLS;
  return `${(radius * Math.cos(angle)).toFixed(2)},${(radius * Math.sin(angle)).toFixed(2)}`;
};

/** All cells of one tone (0 black, 1 first grey, 2 white, 3 second grey), clockwise; each ring lies half a cycle on. */
function tonePath(tone: number): string {
  let path = "";
  for (let ring = 0; ring < EDGES.length - 1; ring++) {
    const [outer, inner] = [EDGES[ring], EDGES[ring + 1]];
    for (let cell = (tone + 2 * ring) % 4; cell < CELLS; cell += 4) {
      path += `M${at(outer, cell)}A${outer},${outer} 0 0 1 ${at(outer, cell + 1)}`;
      path += `L${at(inner, cell + 1)}A${inner},${inner} 0 0 0 ${at(inner, cell)}Z`;
    }
  }
  return path;
}
const TONES = [0, 1, 2, 3].map(tonePath);

function Wheel({ fills, place, turned }: { fills: readonly string[]; place: string; turned: number }) {
  return (
    <g transform={`${place} rotate(${turned.toFixed(3)})`}>
      {TONES.map((d, tone) => (
        <path key={tone} d={d} fill={fills[tone]} />
      ))}
    </g>
  );
}

/**
 * The two wheels, the right one the left one's mirror image, on the even grey the model starts from.
 * `turnedDeg` is how far both have been turned back against the order of their greys; `gone` leaves the
 * even grey alone.
 */
export function WheelsView({ pattern, turnedDeg, gone }: { pattern: Pattern; turnedDeg: number; gone: boolean }) {
  const { t } = useTranslation();
  const fills = [grey(0), grey(pattern.first_percent / 100), grey(1), grey(pattern.second_percent / 100)];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.driftillusion.${gone ? "view_gone" : "view_wheels"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <rect width={VIEW.width} height={VIEW.height} fill={grey(BEFORE)} />
      {!gone && (
        <>
          <Wheel fills={fills} place={`translate(${VIEW.left} ${VIEW.middle})`} turned={-turnedDeg} />
          <Wheel fills={fills} place={`translate(${VIEW.right} ${VIEW.middle}) scale(-1 1)`} turned={-turnedDeg} />
        </>
      )}
      {[VIEW.left, VIEW.right].map((x) => (
        <circle key={x} cx={x} cy={VIEW.middle} r={5} fill="#fde047" stroke="#000" strokeWidth={1.5} />
      ))}
    </svg>
  );
}

/** The plane of the two greys: its square, and cells of five per cent. */
const MAP = { width: 360, height: 326, x: 58, y: 12, side: 264 } as const;
const CELL_PERCENT = 5;
const mapX = (percent: number) => MAP.x + (MAP.side * percent) / 100;
const mapY = (percent: number) => MAP.y + MAP.side * (1 - percent / 100);

function MapAxes({ first, second }: { first: string; second: string }) {
  const middle = MAP.y + MAP.side / 2;
  return (
    <g className="fill-current" fontSize={12}>
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <text x={mapX(v)} y={MAP.y + MAP.side + 17} textAnchor="middle">
            {v}
          </text>
          <text x={MAP.x - 7} y={mapY(v) + 4} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      <text x={MAP.x + MAP.side / 2} y={MAP.y + MAP.side + 38} textAnchor="middle">
        {first}
      </text>
      <text x={16} y={middle} textAnchor="middle" transform={`rotate(-90 16 ${middle})`}>
        {second}
      </text>
    </g>
  );
}

/** What the model gives for every pair of greys, with what was measured and the reader's own pair. */
export function GreyMap({ pattern }: { pattern: Pattern }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const m = (key: string) => t(`experiments.driftillusion.map.${key}`);
  const { curve, steepness } = pattern;
  const cells = useMemo(() => {
    const out: { first: number; second: number; share: number }[] = [];
    for (let first = 0; first < 100; first += CELL_PERCENT)
      for (let second = 0; second < 100; second += CELL_PERCENT) {
        const half = CELL_PERCENT / 2;
        const middle = { first_percent: first + half, second_percent: second + half, curve, steepness };
        out.push({ first, second, share: figures(middle).share ?? 0 });
      }
    return out;
  }, [curve, steepness]);
  const side = (MAP.side * CELL_PERCENT) / 100;
  const [x, y] = [mapX(pattern.first_percent), mapY(pattern.second_percent)];
  const series = [
    { key: "along", label: m("along"), color: hue(ALONG_HUE) },
    { key: "against", label: m("against"), color: hue(AGAINST_HUE) },
  ];
  return (
    <>
      <svg
        viewBox={`0 0 ${MAP.width} ${MAP.height}`}
        role="img"
        aria-label={t("experiments.driftillusion.view_map")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        {cells.map((c) => (
          <rect
            key={`${c.first} ${c.second}`}
            x={mapX(c.first)}
            y={mapY(c.second + CELL_PERCENT)}
            width={side}
            height={side}
            fill={hue(c.share < 0 ? AGAINST_HUE : ALONG_HUE)}
            fillOpacity={0.85 * Math.abs(c.share)}
          />
        ))}
        <rect
          x={MAP.x}
          y={MAP.y}
          width={MAP.side}
          height={MAP.side}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
        />
        <rect
          x={mapX(MARKED_FIRST[0])}
          y={mapY(MARKED_SECOND[1])}
          width={mapX(MARKED_FIRST[1]) - mapX(MARKED_FIRST[0])}
          height={mapY(MARKED_SECOND[0]) - mapY(MARKED_SECOND[1])}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="6 4"
        />
        {[STRONGEST, OPPOSITE].map(([first, second]) => (
          <path
            key={first}
            d={`M${mapX(first)},${mapY(second) - 7}l7,7l-7,7l-7,-7z`}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
        <circle cx={x} cy={y} r={11} fill="none" stroke="var(--bg-surface-2)" strokeWidth={6} />
        <circle cx={x} cy={y} r={11} fill="none" stroke="currentColor" strokeWidth={3} />
        <MapAxes first={m("first")} second={m("second")} />
      </svg>
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The row of cells, the detectors' bars between them, and the two rows of numbers under them. */
const ROW = { width: 560, height: 306, x: 130, cell: 70, y: 10, tall: 34, zero: 146, scale: 84, sum: 515 } as const;
const BAR = 20;

/** A bar from the zero line, up for a movement to the right. */
function Bar({ x, value, fill }: { x: number; value: number; fill: string }) {
  const height = Math.abs(value) * ROW.scale;
  return (
    <rect
      x={x}
      y={value > 0 ? ROW.zero - height : ROW.zero}
      width={BAR}
      height={height}
      fill={fill}
      stroke="currentColor"
      strokeWidth={1.5}
    />
  );
}

/** One cycle and the four detectors across its edges: each output before and after the curve, and the two sums. */
export function DetectorsView({ pattern, shown }: { pattern: Pattern; shown: DriftFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = (key: string) => t(`experiments.driftillusion.row.${key}`);
  const tones = [0, pattern.first_percent / 100, 1, pattern.second_percent / 100, 0];
  // Four bars between the cells, and the sums: before the curve that one is naught whatever the greys.
  const pairs = shown.raw.map((raw, k) => ({ x: ROW.x + ROW.cell * (k + 1), raw, bent: shown.bent[k] }));
  const all = [...pairs, { x: ROW.sum, raw: 0, bent: shown.net }];
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.height}`}
      role="img"
      aria-label={t("experiments.driftillusion.view_row")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {tones.map((light, k) => (
        <rect
          key={k}
          x={ROW.x + ROW.cell * k}
          y={ROW.y}
          width={ROW.cell}
          height={ROW.tall}
          fill={grey(light)}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
      <line x1={ROW.x} x2={ROW.width - 10} y1={ROW.zero} y2={ROW.zero} stroke="currentColor" />
      {all.map(({ x, raw, bent }) => (
        <g key={x}>
          <Bar x={x - BAR - 1} value={raw} fill="none" />
          <Bar x={x + 1} value={bent} fill={hue(bent < 0 ? AGAINST_HUE : ALONG_HUE)} />
        </g>
      ))}
      <g className="fill-current" fontSize={17}>
        <text x={8} y={ROW.zero - 40}>
          {r("right")}
        </text>
        <text x={8} y={ROW.zero + 50}>
          {r("left")}
        </text>
        <text x={8} y={268}>
          {r("before")}
        </text>
        <text x={8} y={292}>
          {r("after")}
        </text>
        <text x={ROW.sum} y={ROW.y + 23} textAnchor="middle">
          {r("sum")}
        </text>
        {all.map(({ x, raw, bent }) => (
          <g key={x} textAnchor="middle">
            <text x={x} y={268}>
              {formatNumber(raw, 2, locale)}
            </text>
            <text x={x} y={292}>
              {formatNumber(bent, 2, locale)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
