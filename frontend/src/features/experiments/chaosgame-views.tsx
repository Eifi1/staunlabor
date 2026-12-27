/**
 * The drawings of the page "Random jumps draw a pattern": `GameView` (the polygon and every place landed on, in the colour of the
 * corner it was a jump towards) and `FernView` (the same game with four other rules).
 *
 * Apart from `chaosgame-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every place drawn is the port's
 * (`simulate/chaosgame.ts`); here are only the scale and the colours. The points are drawn in blocks, each a path a colour, and a
 * full block is not drawn again: ten thousand circles, new at every frame, would be too slow.
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { corners, FERN, fern, type Jump } from "./simulate/chaosgame";
import { STAGE, VIEW_FRAME } from "./stage";

/** Up to so many jumps each one is drawn with its way, and the page says that nothing is to be seen yet. */
export const FEW = 12;
/** So many points make a block. */
const BLOCK = 500;
/** The points' width in the picture: in the figure, while they are few, and if they fall on a handful of places. */
const DOT = { fine: 1.8, few: 8, turn: 8 } as const;

/** Where the picture's 0 stands and how long 1 is in it. */
interface Place {
  x: number;
  y: number;
  k: number;
}

const GAME = { width: 400, height: 370, margin: 22 } as const;

/** The polygon as large as fits, in the middle of the picture. */
function placeOf(sides: number): Place {
  const at = corners(sides);
  const [xs, ys] = [at.map(([x]) => x), at.map(([, y]) => y)];
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((GAME.width - 2 * GAME.margin) / (right - left), (GAME.height - 2 * GAME.margin) / (high - low));
  return { x: GAME.width / 2 - (k * (left + right)) / 2, y: GAME.height / 2 + (k * (low + high)) / 2, k };
}

const onPicture = (place: Place, x: number, y: number) => [place.x + place.k * x, place.y - place.k * y] as const;
const spot = (place: Place, x: number, y: number) =>
  onPicture(place, x, y)
    .map((value) => value.toFixed(1))
    .join(" ");

/** The points from one number up to another, one path a colour. */
const Block = memo(function Block({
  track,
  from,
  to,
  place,
  width,
}: {
  track: readonly Jump[];
  from: number;
  to: number;
  place: Place;
  width: number;
}) {
  const hue = useChartHue();
  const paths = useMemo(() => {
    const parts = new Map<number, string[]>();
    for (const { x, y, corner } of track.slice(from, to)) {
      const dots = parts.get(corner) ?? [];
      dots.push(`M${spot(place, x, y)}h0`);
      parts.set(corner, dots);
    }
    return [...parts].map(([corner, dots]) => ({ corner, d: dots.join("") }));
  }, [track, from, to, place]);
  return paths.map(({ corner, d }) => (
    <path
      key={corner}
      data-testid="dots"
      d={d}
      fill="none"
      stroke={hue(corner)}
      strokeWidth={width}
      strokeLinecap="round"
    />
  ));
});

function Points({
  track,
  count,
  place,
  width,
}: {
  track: readonly Jump[];
  count: number;
  place: Place;
  width: number;
}) {
  const starts = Array.from({ length: Math.ceil(count / BLOCK) }, (_, n) => n * BLOCK);
  return starts.map((from) => (
    <Block key={from} track={track} from={from} to={Math.min(count, from + BLOCK)} place={place} width={width} />
  ));
}

/** The first jumps' way, and dashed the rest of the last one's: on to the corner. */
function Way({ track, count, place, sides }: { track: readonly Jump[]; count: number; place: Place; sides: number }) {
  if (count < 1 || count > FEW) return null;
  const stops = [spot(place, 0, 0), ...track.slice(0, count).map(({ x, y }) => spot(place, x, y))];
  const [x, y] = corners(sides)[track[count - 1].corner];
  return (
    <g data-testid="way" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path d={`M${stops.join("L")}`} strokeLinejoin="round" />
      <path d={`M${stops[count]}L${spot(place, x, y)}`} strokeDasharray="4 4" />
    </g>
  );
}

/** The polygon, its corners in their colours, the start as a ring, and the first `count` places of `track`. */
export function GameView({
  sides,
  track,
  count,
  turn,
}: {
  sides: number;
  track: readonly Jump[];
  count: number;
  /** Whether the corners come in turn: the points then fall on a handful of places and are drawn larger. */
  turn: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const place = useMemo(() => placeOf(sides), [sides]);
  const at = corners(sides);
  const [startX, startY] = onPicture(place, 0, 0);
  const width = count <= FEW ? DOT.few : turn ? DOT.turn : DOT.fine;
  return (
    <svg
      viewBox={`0 0 ${GAME.width} ${GAME.height}`}
      role="img"
      aria-label={t("experiments.chaosgame.view_game")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${at.map(([x, y]) => spot(place, x, y)).join("L")}Z`}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <Way track={track} count={count} place={place} sides={sides} />
      <Points track={track} count={count} place={place} width={width} />
      <circle cx={startX} cy={startY} r={6} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {at.map(([x, y], n) => {
        const [cx, cy] = onPicture(place, x, y);
        return <circle key={n} data-testid="corner" cx={cx} cy={cy} r={8} fill={hue(n)} />;
      })}
    </svg>
  );
}

/** The fern: its picture, how many points, from which seed, and where its rules' names stand. */
const LEAF = { width: 400, height: 400, points: 8000, seed: 1, words: 14, top: 150, step: 46 } as const;
/** The foot of the stem, and one unit of the table the rules are from. */
const LEAF_PLACE: Place = { x: 288, y: 388, k: 37 };
const RULES = ["stem", "rest", "left", "right"] as const;

/** Barnsley's fern, every point in the colour of the rule that put it there. */
export function FernView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const track = useMemo(() => fern(LEAF.points, LEAF.seed), []);
  return (
    <svg
      viewBox={`0 0 ${LEAF.width} ${LEAF.height}`}
      role="img"
      aria-label={t("experiments.chaosgame.view_fern")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Points track={track} count={track.length} place={LEAF_PLACE} width={DOT.fine} />
      <g fontSize={LEAF.words} className="fill-current">
        {RULES.map((rule, n) => {
          const y = LEAF.top + n * LEAF.step;
          return (
            <g key={rule} data-testid="rule">
              <circle cx={20} cy={y - 5} r={6} fill={hue(n)} />
              <text x={34} y={y}>
                {t(`experiments.chaosgame.fern.${rule}`)}
              </text>
              <text x={34} y={y + 18}>
                {formatNumber(100 * FERN[n][5], 0, locale)} %
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
