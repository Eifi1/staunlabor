/**
 * The drawings of the dice exhibit's page: `TableView`.
 *
 * Apart from `dice-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `dice-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { FACES, type Die, type Duel } from "./simulate/dice";
import { VIEW_FRAME } from "./stage";

/** The latest games drawn as dots under the dice. */
export const STRIP = 30;

/** The drawing: its width and height, the big dice's size and centres, the
 *  small faces under them, and the strip of the latest games. */
const VIEW = { width: 320, height: 186, big: 64, top: 30, small: 19, gap: 3, faces: 116, strip: 168 } as const;
const CENTRES = [80, 240] as const;

export const YOU_HUE = 2;
export const THEM_HUE = 1;

/** Where a face's pips sit, in its half size: none on the blank 0. */
const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};

/** A die's face, `size` across, centred on the origin: its pips, none on a 0. */
function Face({ face, size, ink }: { face: number; size: number; ink: string }) {
  return (
    <>
      {PIPS[face].map(([x, y], k) => (
        <circle key={k} cx={x * size * 0.27} cy={y * size * 0.27} r={size * 0.09} fill={ink} />
      ))}
    </>
  );
}

/** The table: the two dice of the latest game, the face each shows, the winner
 *  ringed in its colour; each die's six faces under it, those of the face
 *  shown tinted; and the latest games as dots, the opponent's wins filled. */
export function TableView({ die, against, run, games }: { die: Die; against: Die; run: Duel | null; games: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const played = run && games > 0 ? games : 0;
  const shown = played > 0 && run ? [run.first[played - 1], run.second[played - 1]] : null;
  const winner = shown ? (shown[1] > shown[0] ? 1 : 0) : null;
  const dice = [die, against] as const;
  const colours = [hue(YOU_HUE), hue(THEM_HUE)];
  const labels = [t("experiments.dice.view_you", { die }), t("experiments.dice.view_them", { die: against })];
  const from = Math.max(0, played - STRIP);
  const row = VIEW.small * 6 + VIEW.gap * 5;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.dice.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {dice.map((name, side) => {
        const cx = CENTRES[side];
        const won = winner === side;
        return (
          <g key={side}>
            <text x={cx} y={18} textAnchor="middle" fontSize={12} className="fill-current">
              {labels[side]}
            </text>
            <rect
              x={cx - VIEW.big / 2}
              y={VIEW.top}
              width={VIEW.big}
              height={VIEW.big}
              rx={10}
              fill="var(--bg-surface)"
              stroke={won ? colours[side] : "currentColor"}
              strokeWidth={won ? 3 : 1}
              vectorEffect="non-scaling-stroke"
            />
            <g transform={`translate(${cx} ${VIEW.top + VIEW.big / 2})`}>
              {shown ? (
                <Face face={shown[side]} size={VIEW.big} ink="currentColor" />
              ) : (
                <text textAnchor="middle" dominantBaseline="central" fontSize={28} className="fill-current">
                  {name}
                </text>
              )}
            </g>
            {FACES[name].map((face, k) => {
              const x = cx - row / 2 + k * (VIEW.small + VIEW.gap);
              const lit = shown !== null && shown[side] === face;
              return (
                <g key={k}>
                  <rect
                    x={x}
                    y={VIEW.faces}
                    width={VIEW.small}
                    height={VIEW.small}
                    rx={3}
                    fill={lit ? colours[side] : "var(--bg-surface)"}
                    fillOpacity={lit ? 0.3 : 1}
                    stroke="currentColor"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                  <g transform={`translate(${x + VIEW.small / 2} ${VIEW.faces + VIEW.small / 2})`}>
                    <Face face={face} size={VIEW.small} ink="currentColor" />
                  </g>
                </g>
              );
            })}
          </g>
        );
      })}
      {run &&
        Array.from({ length: played - from }, (_, k) => {
          const i = from + k;
          const theirs = run.second[i] > run.first[i];
          return (
            <circle
              key={i}
              cx={15 + k * ((VIEW.width - 30) / (STRIP - 1))}
              cy={VIEW.strip}
              r={4}
              fill={theirs ? colours[1] : "var(--bg-surface)"}
              stroke={theirs ? colours[1] : colours[0]}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
    </svg>
  );
}
