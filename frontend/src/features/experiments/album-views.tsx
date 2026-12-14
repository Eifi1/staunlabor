/**
 * The drawings of the sticker album's page: `AlbumView`, a page of the album
 * with a place for every sticker and, under it, the last packet opened.
 *
 * Apart from `album-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `album-sections.tsx` the
 * text below it, and this file the drawings. The stickers are the site's own
 * squares, schematic; no picture of a real album or of a player.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { VIEW_FRAME } from "./stage";

/** The hues of a filled place (and the album's curve in the charts), of the
 *  last round's stickers, and of the expectation. */
export const FILL_HUE = 1;
const FRESH_HUE = 4;
export const EXPECTED_HUE = 2;

/** The drawing: its width, the album's page above, the packet's row under it. */
const VIEW = { width: 320, page: 196, row: 204, card: 26, height: 236 } as const;

/** A sticker of the last packet: its number from 1, and whether it filled a
 *  place (else it is a double nobody needs). */
export interface Opened {
  sticker: number;
  fresh: boolean;
}

/** The columns and the size of a place, for `stickers` places on the page. */
function layout(stickers: number): { cols: number; cell: number; left: number; top: number } {
  const cols = Math.ceil(Math.sqrt((stickers * VIEW.width) / VIEW.page));
  const rows = Math.ceil(stickers / cols);
  const cell = Math.min(VIEW.width / cols, VIEW.page / rows);
  return { cols, cell, left: (VIEW.width - cols * cell) / 2, top: (VIEW.page - rows * cell) / 2 };
}

/** One path of squares: each place `i` of `places`, filled from the bottom to `share` of its height. */
function squares(stickers: number, places: readonly number[], share: number): string {
  const { cols, cell, left, top } = layout(stickers);
  const gap = Math.max(0.6, cell * 0.14);
  const side = cell - gap;
  return places
    .map((i) => {
      const x = left + (i % cols) * cell + gap / 2;
      const y = top + Math.floor(i / cols) * cell + gap / 2 + side * (1 - share);
      return `M ${x.toFixed(2)} ${y.toFixed(2)} h ${side.toFixed(2)} v ${(side * share).toFixed(2)} h ${(-side).toFixed(2)} Z`;
    })
    .join(" ");
}

/** The places, grouped by how many of the group's albums hold the sticker. */
function levels(copies: readonly number[], collectors: number): number[][] {
  const out: number[][] = Array.from({ length: collectors + 1 }, () => []);
  copies.forEach((c, i) => out[Math.min(c, collectors)].push(i));
  return out;
}

/** The last packet opened, a card for each sticker under the page. */
function PacketRow({ opened }: { opened: readonly Opened[] }) {
  const hue = useChartHue();
  const width = Math.min(30, VIEW.width / Math.max(opened.length, 1) - 4);
  const left = (VIEW.width - opened.length * (width + 4) + 4) / 2;
  return (
    <g>
      {opened.map((o, j) => (
        <g key={j}>
          <rect
            x={left + j * (width + 4)}
            y={VIEW.row}
            width={width}
            height={VIEW.card}
            rx={3}
            fill={o.fresh ? hue(FILL_HUE) : "none"}
            fillOpacity={o.fresh ? 0.3 : 0}
            stroke={o.fresh ? hue(FILL_HUE) : "currentColor"}
            strokeDasharray={o.fresh ? undefined : "3 2"}
            strokeWidth={1.2}
            vectorEffect="non-scaling-stroke"
          />
          <text
            x={left + j * (width + 4) + width / 2}
            y={VIEW.row + VIEW.card / 2 + 3.5}
            textAnchor="middle"
            fontSize={o.sticker >= 1000 ? 8 : 10}
            className="fill-current tabular-nums"
          >
            {o.sticker}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The album's page: a square for each sticker, filled once it is glued in;
 * with friends, filled to the share of the group's albums that hold it. The
 * last round's stickers are ringed, and the last packet's cards stand under
 * the page, the doubles dashed.
 */
export function AlbumView({
  stickers,
  collectors,
  copies,
  fresh,
  opened,
}: {
  stickers: number;
  collectors: number;
  /** Each sticker's copies in the group. */
  copies: readonly number[];
  /** The stickers the last round brought. */
  fresh: readonly number[];
  /** The last packet, the reader's own in the round. */
  opened: readonly Opened[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const byLevel = levels(copies, collectors);
  const filled = copies.reduce((sum, c) => sum + Math.min(c, collectors), 0);
  const all = copies.map((_, i) => i);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.album.view", { filled, places: stickers * collectors })}
      className={`select-none ${VIEW_FRAME}`}
    >
      <path
        d={squares(stickers, all, 1)}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={0.75}
        vectorEffect="non-scaling-stroke"
      />
      {byLevel.map((places, level) =>
        level === 0 || places.length === 0 ? null : (
          <path key={level} d={squares(stickers, places, level / collectors)} fill={hue(FILL_HUE)} />
        ),
      )}
      {fresh.length > 0 && (
        <path
          d={squares(stickers, [...new Set(fresh)], 1)}
          fill="none"
          stroke={hue(FRESH_HUE)}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <PacketRow opened={opened} />
    </svg>
  );
}
