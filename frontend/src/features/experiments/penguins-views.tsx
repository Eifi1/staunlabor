/**
 * The drawings of the penguins' page: `HuddleView` (the huddle from above, the warm air behind it, the wind and the bird
 * under way), `SharesView` (what each bird has borne of the cold) and `TrickView` (the same after five rounds, three
 * times over). The page (`penguins-page.tsx`) holds the state and the play, `penguins-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/penguins.ts`).
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  along,
  COLUMNS,
  INNER,
  LONG_CALM,
  LONG_STILL,
  LONG_WIND,
  round,
  ROW,
  ROWS,
  SPACING_M,
  WIND,
  type Huddle,
} from "./simulate/penguins";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 2;
const WARM_HUE = 3;
const MARK_HUE = 1;
/** The bird that begins in the very middle, which the page rings. */
const MARKED = 0;

/** The scene in its own units: a bird's distance, the huddle's middle, the ruler on the ground. */
const SCENE = { width: 640, height: 316, step: 22, cx: 320, cy: 158, ruler: 288 };
/** A cold share from which on a bird is drawn as cold as the legend goes: twice the mean. */
const COLDEST = 2;

interface Point {
  x: number;
  y: number;
}

/** A cell's place in the scene before the camera moves: the grid's middle column and row at naught. */
const placeOf = (cell: number): Point => ({
  x: (along(cell) - COLUMNS / 2) * SCENE.step,
  y: (Math.floor(cell / COLUMNS) - ROWS / 2) * ROW * SCENE.step,
});

const middleOf = (points: Point[]): Point => ({
  x: points.reduce((sum, one) => sum + one.x, 0) / points.length,
  y: points.reduce((sum, one) => sum + one.y, 0) / points.length,
});

/** The bird's way round the others: the shortest one through open cells, or straight where there is none. */
function wayOf({ cells, mover, left }: Huddle): Point[] {
  const to = cells[mover];
  const taken = new Set(cells);
  const from = new Map<number, number>([[left, left]]);
  const queue = [left];
  for (let k = 0; k < queue.length && !from.has(to); k += 1) {
    for (const cell of round(queue[k])) {
      const inside =
        cell % COLUMNS > 0 && cell % COLUMNS < COLUMNS - 1 && cell > COLUMNS && cell < COLUMNS * (ROWS - 1);
      if (!inside || from.has(cell) || (taken.has(cell) && cell !== to)) continue;
      from.set(cell, queue[k]);
      queue.push(cell);
    }
  }
  if (!from.has(to)) return [placeOf(left), placeOf(to)];
  const way = [to];
  while (way[0] !== left) way.unshift(from.get(way[0]) ?? left);
  return way.map(placeOf);
}

/** Where on its way the bird is when `part` of the walk is over, setting off and stopping gently. */
function walked(way: Point[], part: number): Point {
  const at = part * part * (3 - 2 * part) * (way.length - 1);
  const k = Math.min(way.length - 2, Math.floor(at));
  const [a, b] = [way[k], way[k + 1]];
  return { x: a.x + (b.x - a.x) * (at - k), y: a.y + (b.y - a.y) * (at - k) };
}

/** The colour of a bird by its share of the cold: warm at naught, cold from twice the mean on. */
function useShareColour(): (share: number) => string {
  const hue = useChartHue();
  return (share) =>
    `color-mix(in oklab, ${hue(COLD_HUE)} ${Math.round((100 * Math.min(share, COLDEST)) / COLDEST)}%, ${hue(WARM_HUE)})`;
}

/** A bird from above, its beak to the lee; the ringed one with a ring. */
function Bird({ at, colour, marked }: { at: Point; colour: string; marked: boolean }) {
  const hue = useChartHue();
  const { x, y } = at;
  return (
    <g>
      {marked && <circle cx={x} cy={y} r={12.5} fill="none" stroke={hue(MARK_HUE)} strokeWidth={4} />}
      <circle cx={x} cy={y} r={9} fill={colour} style={{ stroke: "var(--text-primary)" }} strokeWidth={1.5} />
      <path d={`M${x + 4},${y - 3}l6,3l-6,3Z`} style={{ fill: "var(--text-primary)" }} />
    </g>
  );
}

/** The six corners of a cell, for the air's warmth. */
const CORNERS = [30, 90, 150, 210, 270, 330].map((deg) => {
  const r = SCENE.step / Math.sqrt(3) + 0.3;
  return [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)] as const;
});
/** The air's warmth in steps, each a tint: from this share of the birds' own on. */
const TINTS = [0.05, 0.1, 0.2, 0.35, 0.55] as const;

/** The warm air round the huddle and the wind's arrows, standing still over the ground. */
const Air = memo(function Air({ huddle }: { huddle: Huddle }) {
  const hue = useChartHue();
  const { phi, warmth, cells, shift, setup } = huddle;
  const taken = new Set(cells);
  const open = INNER.filter((cell) => !taken.has(cell));
  const cellPath = (cell: number) => {
    const { x, y } = placeOf(cell);
    return `M${CORNERS.map(([dx, dy]) => `${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`).join("L")}Z`;
  };
  const arrows = open.filter((cell) => {
    const [c, r] = [(cell % COLUMNS) + shift[0], Math.floor(cell / COLUMNS)];
    return r % 2 === 1 && (c + (r % 4 === 1 ? 2 : 0)) % 4 === 0 && round(cell).every((j) => !taken.has(j));
  });
  const arrow = (cell: number) => {
    const [e, se, sw, w, nw, ne] = round(cell).map((j) => phi[j]);
    const length = 14 * Math.sqrt(setup.wind / WIND[1]);
    const [dx, dy] = [((e - w) / 2) * length, ((se + sw - ne - nw) / (4 * ROW)) * length];
    const { x, y } = placeOf(cell);
    const [tx, ty] = [x + dx, y + dy];
    const head = `M${(tx - 0.4 * dx - 0.3 * dy).toFixed(1)},${(ty - 0.4 * dy + 0.3 * dx).toFixed(1)}L${tx.toFixed(1)},${ty.toFixed(1)}L${(tx - 0.4 * dx + 0.3 * dy).toFixed(1)},${(ty - 0.4 * dy - 0.3 * dx).toFixed(1)}`;
    return `M${(x - dx).toFixed(1)},${(y - dy).toFixed(1)}L${tx.toFixed(1)},${ty.toFixed(1)}${head}`;
  };
  return (
    <>
      {TINTS.map((from, k) => (
        <path
          key={from}
          d={open
            .filter((cell) => warmth[cell] >= from && warmth[cell] < (TINTS[k + 1] ?? Infinity))
            .map(cellPath)
            .join("")}
          fill={hue(WARM_HUE)}
          fillOpacity={0.09 * (k + 1)}
        />
      ))}
      {setup.wind > 0 && (
        <path d={arrows.map(arrow).join("")} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.3} />
      )}
    </>
  );
});

/** The birds that stand, all but the one under way. */
const Crowd = memo(function Crowd({ huddle }: { huddle: Huddle }) {
  const colour = useShareColour();
  const mean = huddle.sums.reduce((sum, one) => sum + one, 0) / huddle.sums.length;
  return huddle.cells.map((cell, bird) =>
    bird === huddle.mover ? null : (
      <Bird key={bird} at={placeOf(cell)} colour={colour(huddle.sums[bird] / mean)} marked={bird === MARKED} />
    ),
  );
});

/** A ruler on the ground, in metres from where the huddle's middle first stood. */
function Ruler({ from }: { from: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const metre = SCENE.step / SPACING_M;
  const first = Math.ceil((8 - from) / metre);
  const marks = Array.from({ length: 11 }, (_, k) => first + k).filter((m) => from + m * metre < SCENE.width - 8);
  return (
    <>
      <line x1={0} y1={SCENE.ruler} x2={SCENE.width} y2={SCENE.ruler} stroke="currentColor" />
      {marks.map((m) => {
        const x = from + m * metre;
        return (
          <g key={m}>
            <line x1={x} y1={SCENE.ruler - (m === 0 ? 14 : 5)} x2={x} y2={SCENE.ruler + 5} stroke="currentColor" />
            {m % 2 === 0 && x > 30 && x < SCENE.width - 30 && (
              <text x={x} y={SCENE.ruler + 21} fontSize={15} textAnchor="middle" className="fill-current">
                {t("experiments.penguins.scene.metres", { n: formatNumber(m, 0, locale) })}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

/**
 * The huddle from above, the wind from the left. The camera goes along with the huddle's middle; the arrows and the ruler
 * stay on the ground. `part` is how much of the last turn's walk is over.
 */
export function HuddleView({ huddle, part }: { huddle: Huddle; part: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colour = useShareColour();
  const { cells, mover, sums, shift, turn, setup } = huddle;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.penguins.scene.${key}`, values);
  const walking = mover >= 0;
  const mean = sums.reduce((sum, one) => sum + one, 0) / sums.length;
  const at = walking ? walked(wayOf(huddle), part) : null;
  const middle = middleOf(cells.map((cell, bird) => (bird === mover && at ? at : placeOf(cell))));
  const camera = { x: SCENE.cx - middle.x, y: SCENE.cy - middle.y };
  // The first huddle's middle: the grid's column 17 and a half, seventeen and a half birds from its left end.
  const start = camera.x + (17.5 - COLUMNS / 2 - shift[0]) * SCENE.step;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.penguins.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="penguins-share">
          <stop offset="0" stopColor={hue(WARM_HUE)} />
          <stop offset="1" stopColor={hue(COLD_HUE)} />
        </linearGradient>
        <clipPath id="penguins-ground">
          <rect x={0} y={34} width={SCENE.width} height={SCENE.ruler - 34} />
        </clipPath>
      </defs>
      <g clipPath="url(#penguins-ground)">
        <g transform={`translate(${camera.x.toFixed(2)} ${camera.y.toFixed(2)})`}>
          <Air huddle={huddle} />
          <Crowd huddle={huddle} />
          {at && <Bird at={at} colour={colour(sums[mover] / mean)} marked={mover === MARKED} />}
        </g>
      </g>
      <Ruler from={start} />
      <text x={12} y={23} fontSize={17} fontWeight={600} style={{ fill: "var(--text-primary)" }}>
        {s("turn", { n: String(turn) })}
      </text>
      <text x={250} y={23} fontSize={15} textAnchor="middle" className="fill-current">
        {s(setup.wind > 0 ? "wind" : "calm")}
      </text>
      <text x={SCENE.width - 180} y={23} fontSize={15} textAnchor="end" className="fill-current">
        {s("little")}
      </text>
      <rect x={SCENE.width - 172} y={11} width={76} height={13} rx={3} fill="url(#penguins-share)" />
      <text x={SCENE.width - 88} y={23} fontSize={15} className="fill-current">
        {s("much")}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 170, left: 30, right: 330, base: 138, top: 24 };

/**
 * What every bird has borne of the cold so far, over the mean: a bar a bird, those that began in the middle at the left,
 * those that began at the edge at the right; the line is the mean, the ringed bird's bar in its ring's colour.
 */
export function SharesView({ huddle }: { huddle: Huddle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { sums } = huddle;
  const mean = sums.reduce((sum, one) => sum + one, 0) / sums.length;
  const top = Math.max(2, Math.ceil(Math.max(...sums) / mean));
  const wide = (CHART.right - CHART.left) / sums.length;
  const y = (share: number) => CHART.base - (share / top) * (CHART.base - CHART.top);
  const c = (key: string) => t(`experiments.penguins.shares.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.penguins.view_shares")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {sums.map((sum, bird) => (
        <rect
          key={bird}
          x={CHART.left + bird * wide + 0.12 * wide}
          y={y(sum / mean)}
          width={0.76 * wide}
          height={CHART.base - y(sum / mean)}
          fill={hue(bird === MARKED ? MARK_HUE : COLD_HUE)}
        />
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(1)}
        x2={CHART.right}
        y2={y(1)}
        style={{ stroke: "var(--text-primary)" }}
        strokeDasharray="4 3"
      />
      {[0, 1, top].map((share) => (
        <text
          key={share}
          x={CHART.left - 4}
          y={y(share) + (share === 0 ? 0 : 4)}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {t("experiments.penguins.shares.times", { n: formatNumber(share, 0, locale) })}
        </text>
      ))}
      <text x={6} y={13} fontSize={10} className="fill-current">
        {c("axis_cold")}
      </text>
      <text x={CHART.left} y={CHART.base + 14} fontSize={10} className="fill-current">
        {c("middle")}
      </text>
      <text x={CHART.right} y={CHART.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {c("edge")}
      </text>
    </svg>
  );
}

const TRICK = { width: 340, height: 272, left: 30, right: 330, row: 84, bars: 62, first: 82, most: 5 };
const ROWS_DRAWN = [
  ["still", LONG_STILL],
  ["wind", LONG_WIND],
  ["calm", LONG_CALM],
] as const;

/** Sixty birds' shares of the cold after five rounds, from the coldest bird to the warmest: nobody moves; the coldest
 *  moves, in the wind; the coldest moves, in calm air. The dashed line is the mean. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = (TRICK.right - TRICK.left) / LONG_STILL.length;
  const high = (share: number) => (share / TRICK.most) * TRICK.bars;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.penguins.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ROWS_DRAWN.map(([key, shares], row) => {
        const base = TRICK.first + row * TRICK.row;
        return (
          <g key={key}>
            {shares.map((share, k) => (
              <rect
                key={k}
                x={TRICK.left + k * wide + 0.6}
                y={base - high(share)}
                width={wide - 1.2}
                height={high(share)}
                fill={hue(key === "wind" ? WARM_HUE : COLD_HUE)}
              />
            ))}
            <line x1={TRICK.left} y1={base} x2={TRICK.right} y2={base} stroke="currentColor" />
            <line
              x1={TRICK.left}
              y1={base - high(1)}
              x2={TRICK.right}
              y2={base - high(1)}
              style={{ stroke: "var(--text-primary)" }}
              strokeDasharray="4 3"
            />
            <text x={TRICK.left - 4} y={base - high(1) + 4} fontSize={10} textAnchor="end" className="fill-current">
              {t("experiments.penguins.shares.times", { n: formatNumber(1, 0, locale) })}
            </text>
            <text
              x={TRICK.right}
              y={base - 46}
              fontSize={12}
              fontWeight={600}
              textAnchor="end"
              style={{ fill: "var(--text-primary)" }}
            >
              {t(`experiments.penguins.trick.${key}`)}
            </text>
            <text x={TRICK.right} y={base - 31} fontSize={11} textAnchor="end" className="fill-current">
              {t("experiments.penguins.trick.most", { n: formatNumber(shares[0], 1, locale) })}
            </text>
          </g>
        );
      })}
      <text x={TRICK.left} y={TRICK.height - 7} fontSize={10} className="fill-current">
        {t("experiments.penguins.trick.coldest")}
      </text>
      <text x={TRICK.right} y={TRICK.height - 7} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.penguins.trick.warmest")}
      </text>
    </svg>
  );
}
