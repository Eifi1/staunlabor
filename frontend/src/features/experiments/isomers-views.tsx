/**
 * The drawings of the page of the isomers: `BoardView` (the molecule on squared paper, which
 * a press adds to and takes from), `AlbumView` (those found, with their boiling points),
 * `SameView` (three drawings, two molecules) and `CountView` (how many there are).
 *
 * Apart from `isomers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `isomers-sections.tsx` the text below it,
 * `isomers-paper.ts` what a press does, and this file the drawings. Every name, number and
 * temperature drawn is the port's (`simulate/isomers.ts`).
 */

import { useMemo, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ends, freeArms, SIDES, type Side } from "./isomers-paper";
import { boilsC, count, known, laid, MOST_COUNTED, type Isomer, type Laid } from "./simulate/isomers";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: carbon and its bonds, the curve. */
const CARBON_HUE = 0;
const COUNT_HUE = 1;

/** The board: its size, the middle of the paper, the room for the drawing, a square's side;
 *  how far along its arm a hydrogen atom stands, with room behind it and without. */
const BOARD = { width: 340, height: 260, x: 170, y: 146, wide: 328, high: 214, cell: 46, arm: 0.56, short: 0.36 };
/** The lines left round the outermost atoms for their hydrogen, in squares, both sides together. */
const RIM = 1.36;

const fixed = (x: number) => x.toFixed(1);
const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";
const lowered = (n: number) => String(n).replace(/\d/g, (digit) => SUBSCRIPTS[Number(digit)]);

/** `C₆H₁₄`: so many carbon atoms and the hydrogen that goes with them. */
export const formulaOf = (carbons: number) => `C${carbons > 1 ? lowered(carbons) : ""}H${lowered(2 * carbons + 2)}`;

/** The middle and the size of a drawing, in squares. */
function boundsOf({ places }: Laid) {
  const xs = places.map(([x]) => x);
  const ys = places.map(([, y]) => y);
  const [left, right, top, foot] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: (left + right) / 2, y: (top + foot) / 2, wide: right - left, high: foot - top };
}

/** Where a press works: a circle over an atom, named for a screen reader, reached by the keyboard too. */
function Pressable({
  x,
  y,
  r,
  label,
  onPress,
}: {
  x: number;
  y: number;
  r: number;
  label: string;
  onPress: () => void;
}) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress();
  };
  return (
    <circle
      cx={fixed(x)}
      cy={fixed(y)}
      r={r}
      role="button"
      tabIndex={0}
      aria-label={label}
      fill="transparent"
      strokeWidth={2.4}
      className="cursor-pointer stroke-transparent outline-none focus-visible:stroke-current"
      onClick={onPress}
      onKeyDown={onKeyDown}
    />
  );
}

/** The hydrogen atoms: a ring round those a carbon atom can take the place of. */
function Hydrogen({ board, onJoin }: { board: Laid; onJoin?: (atom: number, side: Side) => void }) {
  const { t } = useTranslation();
  return freeArms(board).map(({ atom, side, blocked }) => {
    const [dx, dy] = SIDES[side];
    const [x, y] = board.places[atom].map((v) => v * BOARD.cell);
    const far = BOARD.cell * (blocked ? BOARD.short : BOARD.arm);
    const open = onJoin && !blocked;
    const [hx, hy] = [x + far * dx, y + far * dy];
    return (
      <g key={`${atom} ${side}`}>
        {!blocked && (
          <line
            x1={fixed(x + 11 * dx)}
            y1={fixed(y + 11 * dy)}
            x2={fixed(hx - 7 * dx)}
            y2={fixed(hy - 7 * dy)}
            stroke="currentColor"
            strokeOpacity={0.6}
          />
        )}
        {open && (
          <circle
            cx={fixed(hx)}
            cy={fixed(hy)}
            r={8.5}
            fill="none"
            stroke="var(--text-primary)"
            strokeDasharray="3 2"
          />
        )}
        <text
          x={fixed(hx)}
          y={fixed(hy + 3.7)}
          fontSize={blocked ? 8 : 10.5}
          textAnchor="middle"
          fill={open ? "var(--text-primary)" : "currentColor"}
        >
          H
        </text>
        {open && (
          <Pressable
            x={hx}
            y={hy}
            r={12}
            label={t("experiments.isomers.press.join", {
              atom: atom + 1,
              side: t(`experiments.isomers.press.${side}`),
            })}
            onPress={() => onJoin(atom, side)}
          />
        )}
      </g>
    );
  });
}

/**
 * The molecule as a structural formula on squared paper, always in the paper's middle: a C
 * for every carbon atom, an H on every arm left over. While atoms are missing, a press on an
 * H puts a carbon atom there; a press on a carbon atom at an end takes it off.
 */
export function BoardView({
  board,
  onJoin,
  onTakeOff,
}: {
  board: Laid;
  /** Left out once the molecule has all its carbon atoms, and in the preview. */
  onJoin?: (atom: number, side: Side) => void;
  onTakeOff?: (end: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, wide, high } = boundsOf(board);
  const size = Math.min(1, BOARD.wide / ((wide + RIM) * BOARD.cell), BOARD.high / ((high + RIM) * BOARD.cell));
  const shift = `translate(${fixed(BOARD.x - x * BOARD.cell * size)}px, ${fixed(BOARD.y - y * BOARD.cell * size)}px)`;
  const at = board.places.map((place) => place.map((v) => v * BOARD.cell));
  return (
    <svg
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role={onTakeOff ? "group" : "img"}
      aria-label={t("experiments.isomers.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <text x={12} y={21} fontSize={13.5} fontWeight={600} fill="var(--text-primary)">
        {`${formulaOf(board.skeleton.length)} · ${t(`experiments.isomers.name.${known(board.skeleton)}`)}`}
      </text>
      <g
        className="motion-safe:transition-transform motion-safe:duration-300"
        style={{ transform: `${shift} scale(${size.toFixed(3)})` }}
      >
        <Hydrogen board={board} onJoin={onJoin} />
        {board.skeleton.map((parent, atom) =>
          parent < 0 ? null : (
            <line
              key={atom}
              x1={at[parent][0]}
              y1={at[parent][1]}
              x2={at[atom][0]}
              y2={at[atom][1]}
              stroke={hue(CARBON_HUE)}
              strokeWidth={4}
            />
          ),
        )}
        {at.map(([cx, cy], atom) => (
          <g key={atom}>
            <circle cx={cx} cy={cy} r={11} fill="var(--bg-surface-2)" stroke={hue(CARBON_HUE)} strokeWidth={2} />
            <text x={cx} y={cy + 5} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--text-primary)">
              C
            </text>
          </g>
        ))}
        {onTakeOff &&
          ends(board).map((end) => (
            <Pressable
              key={end}
              x={at[end][0]}
              y={at[end][1]}
              r={13}
              label={t("experiments.isomers.press.take", { atom: end + 1 })}
              onPress={() => onTakeOff(end)}
            />
          ))}
      </g>
    </svg>
  );
}

/** A skeleton alone, its bonds and a dot for every carbon atom, in the middle of a box. */
function Small({ drawing, x, y, step }: { drawing: Laid; x: number; y: number; step: number }) {
  const hue = useChartHue();
  const middle = boundsOf(drawing);
  const at = drawing.places.map(([px, py]) => [x + (px - middle.x) * step, y + (py - middle.y) * step]);
  const bonds = drawing.skeleton
    .map((parent, k) => (parent < 0 ? "" : `M${at[parent].map(fixed).join(" ")}L${at[k].map(fixed).join(" ")}`))
    .join("");
  return (
    <g>
      <path d={bonds} stroke={hue(CARBON_HUE)} strokeWidth={step / 5} fill="none" />
      {at.map(([cx, cy], k) => (
        <circle key={k} cx={fixed(cx)} cy={fixed(cy)} r={fixed(step / 4.2)} fill={hue(CARBON_HUE)} />
      ))}
    </g>
  );
}

const ALBUM = { width: 340, height: 192 } as const;
/** Columns, rows and the length of a bond, by the number of carbon atoms: room for all of them. */
const PAGES: Record<number, readonly [number, number, number]> = {
  4: [2, 1, 26],
  5: [3, 1, 19],
  6: [3, 2, 16],
  7: [3, 3, 11.5],
  8: [6, 3, 6.4],
};

/** The molecules found, each once, with the temperature it boils at; a frame round the one on the board. */
export function AlbumView({
  carbons,
  found,
  current,
}: {
  carbons: number;
  found: readonly Isomer[];
  current: Isomer | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [columns, rows, step] = PAGES[carbons];
  const [wide, high] = [ALBUM.width / columns, ALBUM.height / rows];
  return (
    <svg
      viewBox={`0 0 ${ALBUM.width} ${ALBUM.height}`}
      role="img"
      aria-label={t("experiments.isomers.view_album")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {found.length === 0 && (
        <text x={ALBUM.width / 2} y={ALBUM.height / 2 + 5} fontSize={14} textAnchor="middle" className="fill-current">
          {t("experiments.isomers.album.empty")}
        </text>
      )}
      {found.map((isomer, k) => {
        const [x, y] = [((k % columns) + 0.5) * wide, (Math.floor(k / columns) + 0.5) * high];
        return (
          <g key={isomer}>
            {isomer === current && (
              <rect
                x={fixed(x - wide / 2 + 3)}
                y={fixed(y - high / 2 + 3)}
                width={fixed(wide - 6)}
                height={fixed(high - 6)}
                rx={6}
                fill="none"
                stroke="var(--text-primary)"
                strokeWidth={1.5}
              />
            )}
            <Small drawing={laid(isomer)} x={x} y={y - 9} step={step} />
            <text
              x={fixed(x)}
              y={fixed(y + high / 2 - 9)}
              fontSize={columns > 3 ? 10.5 : 12}
              textAnchor="middle"
              fill="var(--text-primary)"
            >
              {`${formatNumber(boilsC(isomer) ?? 0, 1, locale)} °C`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const TRIO = { width: 340, height: 128, y: 48, step: 21, foot: 106 } as const;
/** Three drawings: the second is the first, bent; the third looks like the second, but one end hangs elsewhere. */
// prettier-ignore
const DRAWINGS: readonly Laid[] = [
  laid("2m5"),
  { skeleton: [-1, 0, 1, 2, 3, 1], places: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [1, -1]] },
  { skeleton: [-1, 0, 1, 2, 2, 1], places: [[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, -1]] },
];

export function SameView() {
  const { t } = useTranslation();
  const wide = TRIO.width / DRAWINGS.length;
  return (
    <svg
      viewBox={`0 0 ${TRIO.width} ${TRIO.height}`}
      role="img"
      aria-label={t("experiments.isomers.view_same")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {DRAWINGS.map((drawing, k) => (
        <g key={k}>
          <Small drawing={drawing} x={(k + 0.5) * wide} y={TRIO.y} step={TRIO.step} />
          <text x={(k + 0.5) * wide} y={TRIO.foot} fontSize={11} textAnchor="middle" fill="var(--text-primary)">
            {t(`experiments.isomers.name.${known(drawing.skeleton)}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame, and its top: ten to the tenth. */
const CHART = { width: 340, height: 232, left: 40, right: 328, top: 24, base: 190, decades: 10 } as const;
const POWERS = [
  ["1", 0],
  ["10³", 3],
  ["10⁶", 6],
  ["10⁹", 9],
] as const;
/** The numbers written in, by their carbon atoms. */
const WRITTEN = [8, 10, 20, 30] as const;

/** How many molecules there are for one to thirty carbon atoms; each line up is a thousand times the last. */
export function CountView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const counts = useMemo(() => Array.from({ length: MOST_COUNTED }, (_, k) => count(k + 1)), []);
  const { left, right, top, base, decades } = CHART;
  const x = (carbons: number) => left + ((carbons - 0.5) / MOST_COUNTED) * (right - left);
  const y = (power: number) => base - (power / decades) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.isomers.view_count")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {POWERS.map(([word, power]) => (
        <g key={word}>
          <line x1={left} y1={y(power)} x2={right} y2={y(power)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 5} y={y(power) + 3.5} fontSize={11} textAnchor="end" className="fill-current">
            {word}
          </text>
        </g>
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {counts.map((molecules, k) => (
        <circle key={k} cx={fixed(x(k + 1))} cy={fixed(y(Math.log10(molecules)))} r={3.2} fill={hue(COUNT_HUE)} />
      ))}
      {WRITTEN.map((carbons) => (
        <g key={carbons}>
          <text
            x={fixed(x(carbons) - 7)}
            y={fixed(y(Math.log10(counts[carbons - 1])) - 3)}
            fontSize={12}
            fontWeight={600}
            textAnchor="end"
            fill="var(--text-primary)"
          >
            {formatNumber(counts[carbons - 1], 0, locale)}
          </text>
          <text x={fixed(x(carbons))} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
            {carbons}
          </text>
        </g>
      ))}
      <text x={left - 32} y={14} fontSize={11} className="fill-current">
        {t("experiments.isomers.chart.axis_count")}
      </text>
      <text x={right} y={base + 32} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.isomers.chart.axis_carbons")}
      </text>
    </svg>
  );
}
