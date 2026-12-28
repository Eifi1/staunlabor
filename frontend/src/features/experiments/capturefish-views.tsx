/**
 * The drawings of the page "Counting fish without catching them all": `LakeView`, the lake with its marked fish and the second net beside
 * it; `NetsView`, what all the nets so far make of the lake; `EffortView`, how far the estimates scatter with larger nets and more marks.
 *
 * Apart from `capturefish-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `capturefish-sections.tsx` the text below it. Where a fish swims in the drawing is decoration; how many there are is the port's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CapturefishRequest } from "@/shared/types/experiments";
import { chances, drawsOf, estimate, figures, type Haul } from "./simulate/capturefish";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the water and of the marks. */
const HUE = { water: 0, mark: 1 } as const;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const WIDTH = 400;
const HEIGHT = 296;
const LAKE: Box = { left: 8, top: 28, width: 244, height: 236 };
const NET: Box = { left: 266, top: 28, width: 126, height: 236 };
/** A fish of the net is drawn at most so long a stretch from the next. */
const WIDEST = 16;

/** The three sorts of fish: with a mark, with a mark that was lost, never caught before. */
type Sort = "marked" | "lost" | "fresh";
type Shoals = Record<Sort, string>;

/** One fish as a path: `long` from nose to tail, looking right (1) or left (−1). */
function fishAt(x: number, y: number, long: number, way: number): string {
  const p = (across: number, down: number) => `${(x + way * across * long).toFixed(1)} ${(y + down * long).toFixed(1)}`;
  return (
    `M${p(0.5, 0)}Q${p(0.1, -0.42)} ${p(-0.28, 0)}Q${p(0.1, 0.42)} ${p(0.5, 0)}Z` +
    `M${p(-0.2, 0)}L${p(-0.5, -0.2)}L${p(-0.5, 0.2)}Z`
  );
}

const sortOf = (place: number, marked: number, lost: number): Sort =>
  place < marked ? "marked" : place < marked + lost ? "lost" : "fresh";

/** The lake with the fish left in it, each in a cell of its own, the sorts well mixed. */
function swimming(marked: number, lost: number, fresh: number, cells: number, seed: number): Shoals {
  const next = drawsOf(seed);
  const pitch = Math.sqrt((LAKE.width * LAKE.height) / cells);
  const across = Math.ceil(LAKE.width / pitch);
  const down = Math.ceil(cells / across);
  const [wide, high] = [LAKE.width / across, LAKE.height / down];
  const long = Math.min(wide, 14) * 0.85;
  const places = Array.from({ length: across * down }, (_, cell) => ({ cell, by: next() })).sort((a, b) => a.by - b.by);
  const shoals: Shoals = { marked: "", lost: "", fresh: "" };
  places.slice(0, marked + lost + fresh).forEach(({ cell }, i) => {
    const x = LAKE.left + ((cell % across) + 0.5 + 0.1 * (next() - 0.5)) * wide;
    const y = LAKE.top + (Math.floor(cell / across) + 0.5 + 0.4 * (next() - 0.5)) * high;
    shoals[sortOf(i, marked, lost)] += fishAt(x, y, long, next() < 0.5 ? 1 : -1);
  });
  return shoals;
}

/** The net's fish in rows, the marked ones first. */
function sorted({ marked, lost }: Haul, caught: number): Shoals {
  const pitch = Math.min(WIDEST, Math.sqrt((NET.width * NET.height) / caught));
  const across = Math.floor(NET.width / pitch);
  const down = Math.min(pitch, NET.height / Math.ceil(caught / across));
  const wide = NET.width / across;
  const shoals: Shoals = { marked: "", lost: "", fresh: "" };
  for (let i = 0; i < caught; i++) {
    const x = NET.left + ((i % across) + 0.5) * wide;
    const y = NET.top + (Math.floor(i / across) + 0.5) * down;
    shoals[sortOf(i, marked, lost)] += fishAt(x, y, Math.min(wide, 1.4 * down) * 0.85, 1);
  }
  return shoals;
}

/** The fish of one box: grey, filled in the mark's colour, and only its outline where the mark is gone. */
function Shoal({ box, shoals, ground }: { box: Box; shoals: Shoals; ground: string }) {
  const mark = useChartHue()(HUE.mark);
  return (
    <g>
      <rect
        {...{ x: box.left, y: box.top, width: box.width, height: box.height }}
        rx={6}
        fill={ground}
        fillOpacity={0.14}
      />
      <path d={shoals.fresh} fill="currentColor" fillOpacity={0.55} />
      <path d={shoals.lost} fill="none" stroke={mark} strokeWidth={1} />
      <path d={shoals.marked} fill={mark} stroke={mark} strokeWidth={0.6} />
      <rect
        {...{ x: box.left, y: box.top, width: box.width, height: box.height }}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
    </g>
  );
}

export function LakeView({ setup, net, number }: { setup: CapturefishRequest; net: Haul; number: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const water = useChartHue()(HUE.water);
  const { fish, marked, caught, lost_pct } = setup;
  const whole = (value: number) => formatNumber(value, 0, locale);
  const words = (key: string, value: number) => t(`experiments.capturefish.axes.${key}`, { fish: whole(value) });
  const bare = Math.floor((marked * lost_pct) / 100 + 0.5);
  const left = { marked: marked - bare - net.marked, lost: bare - net.lost };
  const others = fish - caught - left.marked - left.lost;
  const lake = useMemo(
    () => swimming(left.marked, left.lost, others, fish, number + 1),
    [left.marked, left.lost, others, fish, number],
  );
  const drawn = useMemo(() => sorted(net, caught), [net, caught]);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.capturefish.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Shoal box={LAKE} shoals={lake} ground={water} />
      <Shoal box={NET} shoals={drawn} ground="currentColor" />
      <g fontSize={12} textAnchor="middle" fill="var(--text-primary)">
        {[
          { box: LAKE, top: words("lake", fish - caught), foot: words("with_mark", left.marked) },
          { box: NET, top: words("net", caught), foot: words("with_mark", net.marked) },
        ].map(({ box, top, foot }) => (
          <g key={box.left}>
            <text x={box.left + box.width / 2} y={18}>
              {top}
            </text>
            <text x={box.left + box.width / 2} y={HEIGHT - 13} fontWeight={600}>
              {foot}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

const CHART = { width: 400, height: 214, left: 14, right: 386, top: 44, foot: 170 } as const;
/** The estimates stand in columns a tenth of the lake wide, up to three times the lake; the last takes all beyond. */
const COLUMNS = 31;
const TENTHS = 10;

/** The column of an estimate; a net without a mark has none and stands with the largest. */
function columnOf(found: number, { fish, marked, caught }: CapturefishRequest): number {
  const guess = estimate(marked, caught, found);
  return guess === null ? COLUMNS - 1 : Math.min(COLUMNS - 1, Math.floor((TENTHS * guess) / fish + 0.5));
}

/** Column by column, the share of the nets so far, and the share there in the long run. */
export function NetsView({ setup, nets }: { setup: CapturefishRequest; nets: readonly Haul[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const expected = useMemo(() => {
    const shares = Array<number>(COLUMNS).fill(0);
    chances(setup).forEach((chance, found) => (shares[columnOf(found, setup)] += chance));
    return shares;
  }, [setup]);
  const shares = Array<number>(COLUMNS).fill(0);
  for (const { marked } of nets) shares[columnOf(marked, setup)] += 1 / nets.length;
  const most = Math.max(...expected, ...shares);
  const wide = (CHART.right - CHART.left) / COLUMNS;
  const x = (column: number) => CHART.left + wide * column;
  const y = (share: number) => CHART.foot - ((CHART.foot - CHART.top) * share) / most;
  const latest = columnOf(nets[nets.length - 1].marked, setup);
  const truth = x(TENTHS + 0.5);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.capturefish.nets.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shares.map((share, i) => (
        <rect
          key={i}
          x={x(i) + 1}
          y={y(share)}
          width={wide - 2}
          height={CHART.foot - y(share)}
          fill={hue(HUE.mark)}
          fillOpacity={0.75}
        />
      ))}
      <path
        d={`M${x(0)} ${CHART.foot}${expected.map((share, i) => `V${y(share)}H${x(i + 1)}`).join("")}V${CHART.foot}`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={1.5}
      />
      <path d={`M${CHART.left} ${CHART.foot}H${CHART.right}`} stroke="currentColor" />
      <line
        x1={truth}
        x2={truth}
        y1={24}
        y2={CHART.foot}
        stroke={hue(HUE.water)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <path d={`M${x(latest + 0.5)} ${CHART.foot + 2}l5 7h-10Z`} fill="var(--text-primary)" />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={truth} y={17} fill="var(--text-primary)" fontWeight={600}>
          {t("experiments.capturefish.nets.truth", { fish: formatNumber(setup.fish, 0, locale) })}
        </text>
        {[0, 1, 2, 3].map((times) => (
          <text key={times} x={x(TENTHS * times + 0.5)} y={CHART.foot + 22}>
            {formatNumber(times * setup.fish, 0, locale)}
          </text>
        ))}
        <text x={CHART.width / 2} y={CHART.foot + 38}>
          {t("experiments.capturefish.nets.axis")}
        </text>
      </g>
    </svg>
  );
}

/** The lake of the page's start, a hundred and three hundred marked, nets of a hundred to five hundred. */
const EFFORT = { marked: [100, 300], caught: [100, 200, 300, 400, 500], most: 2200, step: 500 } as const;
const PLOT = { width: 360, height: 250, left: 42, right: 352, top: 34, foot: 196 } as const;

/** Where 95 of 100 estimates lie, for nets of five sizes, with a hundred marked fish and with three hundred. */
export function EffortView({ start }: { start: CapturefishRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.capturefish.effort.${key}`, values);
  const bars = useMemo(
    () =>
      EFFORT.caught.flatMap((caught, place) =>
        EFFORT.marked.map((marked, i) => ({ place, i, ...figures({ ...start, marked, caught }) })),
      ),
    [start],
  );
  const pitch = (PLOT.right - PLOT.left) / EFFORT.caught.length;
  const middle = (place: number) => PLOT.left + pitch * (place + 0.5);
  const y = (fish: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * fish) / EFFORT.most;
  const colours = [hue(HUE.mark), hue(HUE.water)];
  const ups = [0, 1, 2, 3, 4].map((i) => EFFORT.step * i);
  return (
    <figure className="mx-auto w-full max-w-md space-y-1">
      <svg
        viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
        role="img"
        aria-label={c("view")}
        className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        {ups.map((fish) => (
          <line
            key={fish}
            x1={PLOT.left}
            x2={PLOT.right}
            y1={y(fish)}
            y2={y(fish)}
            stroke="currentColor"
            strokeOpacity={fish === start.fish || fish === 0 ? 1 : 0.25}
          />
        ))}
        {bars.map(({ place, i, low, high }) => (
          <rect
            key={`${place} ${i}`}
            x={middle(place) - 20 + 22 * i}
            y={y(high ?? EFFORT.most)}
            width={18}
            height={y(low) - y(high ?? EFFORT.most)}
            rx={3}
            fill={colours[i]}
            fillOpacity={i ? 0.9 : 0.6}
          />
        ))}
        <g fontSize={12} textAnchor="middle" className="fill-current">
          <text x={6} y={16} textAnchor="start">
            {c("up")}
          </text>
          {ups.map((fish) => (
            <text key={fish} x={PLOT.left - 6} y={y(fish) + 4} textAnchor="end">
              {formatNumber(fish, 0, locale)}
            </text>
          ))}
          {EFFORT.caught.map((caught, place) => (
            <text key={caught} x={middle(place)} y={PLOT.foot + 17}>
              {caught}
            </text>
          ))}
          <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.foot + 36}>
            {c("axis")}
          </text>
        </g>
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 text-caption text-muted">
        {EFFORT.marked.map((marked, i) => (
          <li key={marked} className="flex items-center gap-1">
            <span aria-hidden className="inline-block h-3 w-3 rounded-sm" style={{ background: colours[i] }} />
            {c("marked", { fish: formatNumber(marked, 0, locale) })}
          </li>
        ))}
      </ul>
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
}
