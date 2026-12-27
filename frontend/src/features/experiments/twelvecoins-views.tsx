/**
 * The drawings of the twelve coins' page: `SceneView` with its `SceneKey`, `FirstChart`, `TreeView`.
 *
 * Apart from `twelvecoins-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `twelvecoins-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/twelvecoins.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANSWERS,
  best,
  casesLeft,
  firstWeighings,
  weighing,
  type Answer,
  type Setup,
  type Weighing,
} from "./simulate/twelvecoins";
import { STAGE, VIEW_FRAME } from "./stage";

/** The balance above, the coins under it in a row, and under every coin its two cases. */
const SCENE = { width: 400, height: 284, middle: 200, column: 26 };
const BEAM = { y: 26, arm: 120, drop: 98, pan: 54, foot: 158, tilt: 9 };
const COIN = { r: 11, pitch: 23, perRow: 4 };
const ROWS = { coins: 175, heavy: { word: 202, cell: 207 }, light: { word: 246, cell: 251 } };
const CELL = { width: 22, height: 21 };

const HUE: Record<Answer, number> = { left: 0, right: 1, level: 2 };
/** The balance swings this long before it stands, seconds. */
export const SWING_S = 1.1;

/** What the scene shows: marks, coins on the pans, and the balance's answer with the seconds since it was let go. */
export interface Scene {
  marks: string;
  /** Whether the last coin is the good one beside the others. */
  spare: boolean;
  left: readonly number[];
  right: readonly number[];
  answer: Answer | null;
  swing: number;
}

/** The beam's angle, degrees, the left end down where it is positive: it swings and comes to rest. */
function beamAngle(answer: Answer | null, seconds: number): number {
  if (!answer) return 0;
  const left = 1 - Math.min(1, seconds / SWING_S);
  if (answer === "level") return 5 * left ** 2 * Math.sin(9 * seconds);
  const reached = 1 - left ** 2 * Math.cos(6 * seconds);
  return (answer === "left" ? 1 : -1) * BEAM.tilt * reached;
}

/** A coin's number as the page writes it: the good one beside the others is 0. */
export const coinName = (place: number, marks: string, spare: boolean) =>
  spare && place === marks.length - 1 ? "0" : String(place + 1);

/** The answer that would leave this case, or null while the pans tell nothing. */
function answerOf(scene: Scene, place: number, heavy: boolean): Answer | null {
  const { left, right } = scene;
  if (!left.length || left.length !== right.length) return null;
  if (left.includes(place)) return heavy ? "left" : "right";
  if (right.includes(place)) return heavy ? "right" : "left";
  return "level";
}

function Coin({ x, y, name, mark, found }: { x: number; y: number; name: string; mark: string; found: boolean }) {
  const good = mark === "=";
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r={COIN.r}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={good ? 0.4 : 1}
        strokeWidth={found ? 3.5 : 1.5}
      />
      <text
        x={x}
        y={y + 4.2}
        fontSize={12}
        fontWeight={found ? 700 : 400}
        textAnchor="middle"
        className="fill-current"
        fillOpacity={good ? 0.6 : 1}
      >
        {name}
      </text>
    </>
  );
}

/** A case: coloured by the answer that would leave it, which a bar at its edge says without the colour. */
function CaseCell({ x, y, name, answer }: { x: number; y: number; name: string; answer: Answer | null }) {
  const hue = useChartHue();
  const { width, height } = CELL;
  const colour = answer ? hue(HUE[answer]) : "currentColor";
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={2} fill="var(--bg-surface)" />
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={2}
        fill={answer ? colour : "none"}
        fillOpacity={0.25}
        stroke={colour}
      />
      {answer && <EdgeBar x={x} y={y} answer={answer} colour={colour} />}
      <text x={x + width / 2} y={y + 14.5} fontSize={12} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** At the left for the left pan down, at the right for the right one, at the foot for level. */
function EdgeBar({ x, y, answer, colour }: { x: number; y: number; answer: Answer; colour: string }) {
  const { width, height } = CELL;
  if (answer === "level") return <rect x={x} y={y + height - 3} width={width} height={3} fill={colour} />;
  return <rect x={answer === "left" ? x : x + width - 3} y={y} width={3} height={height} fill={colour} />;
}

/** The balance with its beam at an angle, and where its two pans hang. */
function Balance({ angle }: { angle: number }) {
  const { y, arm, drop, pan, foot } = BEAM;
  const { middle } = SCENE;
  const turn = (angle * Math.PI) / 180;
  const ends = [-1, 1].map((side) => ({ x: middle + side * arm * Math.cos(turn), y: y - side * arm * Math.sin(turn) }));
  return (
    <g fill="none" stroke="currentColor">
      <path d={`M${middle},${y} V${foot} M${middle - 40},${foot} H${middle + 40}`} strokeWidth={4} />
      <line x1={ends[0].x} y1={ends[0].y} x2={ends[1].x} y2={ends[1].y} strokeWidth={4} strokeLinecap="round" />
      {ends.map((end) => (
        <g key={end.x < middle ? "left" : "right"}>
          <path
            d={`M${end.x - pan},${end.y + drop} L${end.x},${end.y} L${end.x + pan},${end.y + drop}`}
            strokeOpacity={0.6}
          />
          <path
            d={`M${end.x - pan},${end.y + drop} H${end.x + pan} Q${end.x},${end.y + drop + 14} ${end.x - pan},${end.y + drop}`}
            fill="currentColor"
            fillOpacity={0.3}
          />
        </g>
      ))}
      <circle cx={middle} cy={y} r={5} fill="currentColor" />
    </g>
  );
}

/** The balance, the coins on it or in their row, and the cases still possible; `onPick` lets a click move a coin. */
export function SceneView({ scene, onPick }: { scene: Scene; onPick?: (place: number) => void }) {
  const { t } = useTranslation();
  const { marks, spare, left, right, answer, swing } = scene;
  const angle = beamAngle(answer, swing);
  const found = casesLeft(marks) === 1;
  const first = SCENE.middle - (marks.length * SCENE.column) / 2;
  const columnOf = (place: number) => first + (place + 0.5) * SCENE.column;
  const turn = (angle * Math.PI) / 180;
  const at = (place: number) => {
    const onLeft = left.includes(place);
    const pan = onLeft ? left : right;
    const rank = pan.indexOf(place);
    if (rank < 0) return { x: columnOf(place), y: ROWS.coins };
    const side = onLeft ? -1 : 1;
    const row = Math.floor(rank / COIN.perRow);
    const inRow = Math.min(COIN.perRow, pan.length - row * COIN.perRow);
    return {
      x: SCENE.middle + side * BEAM.arm * Math.cos(turn) + ((rank % COIN.perRow) - (inRow - 1) / 2) * COIN.pitch,
      y: BEAM.y - side * BEAM.arm * Math.sin(turn) + BEAM.drop - COIN.r - 1 - row * COIN.pitch,
    };
  };
  const kinds = [
    { heavy: true, live: "?+", rows: ROWS.heavy, word: t("experiments.twelvecoins.drawing.heavy") },
    { heavy: false, live: "?-", rows: ROWS.light, word: t("experiments.twelvecoins.drawing.light") },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.twelvecoins.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Balance angle={angle} />
      {[...marks].map((mark, place) => (
        <g
          key={place}
          className={onPick ? "cursor-pointer" : undefined}
          onClick={onPick ? () => onPick(place) : undefined}
        >
          <Coin {...at(place)} name={coinName(place, marks, spare)} mark={mark} found={found && mark !== "="} />
        </g>
      ))}
      {kinds.map(({ heavy, live, rows, word }) => (
        <g key={String(heavy)}>
          <text x={SCENE.middle} y={rows.word} fontSize={12} textAnchor="middle" className="fill-current">
            {word}
          </text>
          {[...marks].map((mark, place) => {
            if (spare && place === marks.length - 1) return null;
            const x = columnOf(place) - CELL.width / 2;
            const name = String(place + 1);
            if (live.includes(mark)) {
              const says = answerOf(scene, place, heavy);
              return <CaseCell key={place} x={x} y={rows.cell} name={name} answer={says} />;
            }
            return (
              <line
                key={place}
                x1={x + 6}
                x2={x + CELL.width - 6}
                y1={rows.cell + CELL.height / 2}
                y2={rows.cell + CELL.height / 2}
                stroke="currentColor"
                strokeOpacity={0.5}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** What the colours mean, with the cases each answer would leave once the pans hold equal numbers. */
export function SceneKey({ shown }: { shown: Weighing | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {ANSWERS.map((answer, i) => {
        const words = t(`experiments.twelvecoins.answers.${answer}`);
        const colour = hue(HUE[answer]);
        return (
          <li key={answer} className="flex items-center gap-1.5">
            <svg viewBox="0 0 22 21" className="size-5 shrink-0" aria-hidden="true" data-no-dock>
              <rect width={CELL.width} height={CELL.height} rx={2} fill={colour} fillOpacity={0.25} />
              <EdgeBar x={0} y={0} answer={answer} colour={colour} />
            </svg>
            {shown
              ? t("experiments.twelvecoins.drawing.leaves", { answer: words, left: String(shown.heaps[i]) })
              : words}
          </li>
        );
      })}
    </ul>
  );
}

/** The bars are none of the three answers. */
const BAR_HUE = 3;
const CHART = { width: 360, height: 226, left: 40, right: 350, top: 52, base: 182, most: 1.7 };

/** Every first weighing: what its answer tells on average, and over it how many weighings are surely enough. */
export function FirstChart({ setup, placed }: { setup: Setup; placed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, most } = CHART;
  const rows = useMemo(() => firstWeighings(setup), [setup]);
  const fewestOf = Math.min(...rows.map((row) => row.total));
  const step = (right - left) / rows.length;
  const y = (bits: number) => base - (bits / most) * (base - top);
  const c = (key: string) => t(`experiments.twelvecoins.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.twelvecoins.view_first")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={(left + right) / 2} y={16} fontSize={11} textAnchor="middle" className="fill-current">
        {c("enough")}
      </text>
      {rows.map((row, i) => {
        const x = left + (i + 0.5) * step;
        const wide = Math.min(20, step - 4);
        const good = row.total === fewestOf;
        return (
          <g key={row.placed}>
            <text x={x} y={36} fontSize={13} fontWeight={good ? 700 : 400} textAnchor="middle" className="fill-current">
              {row.total}
            </text>
            <rect
              x={x - wide / 2}
              y={y(row.bits)}
              width={wide}
              height={base - y(row.bits)}
              fill={hue(BAR_HUE)}
              fillOpacity={good ? 0.9 : 0.4}
              stroke="currentColor"
              strokeWidth={row.placed === placed ? 2.5 : 0}
            />
            <text x={x} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
              {row.placed}
            </text>
          </g>
        );
      })}
      <path d={`M${left},${top - 6} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line
        x1={left}
        x2={right}
        y1={y(Math.log2(3))}
        y2={y(Math.log2(3))}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {[0.5, 1, Math.log2(3)].map((bits) => (
        <text key={bits} x={left - 5} y={y(bits) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(bits, 2, locale)}
        </text>
      ))}
      <text x={right} y={height - 10} fontSize={11} textAnchor="end" className="fill-current">
        {c("placed")}
      </text>
    </svg>
  );
}

const TREE = { width: 400, left: 11, slot: 14, slots: 27, top: 10, row: 32, gap: 12 };
/** The answers from left to right as the balance stands: left pan down, level, right pan down. */
const IN_ORDER = [0, 2, 1];

interface Heap {
  depth: number;
  /** Its first of the 27 slots. */
  slot: number;
  marks: string;
  answer: Answer | null;
}

/** The heaps after no, one, two and three of the best weighings, from `marks` on. */
function heapsOf(marks: string, depth = 0, slot = 0, answer: Answer | null = null): Heap[] {
  const here = { depth, slot, marks, answer };
  if (casesLeft(marks) < 2) return [here];
  const { after } = weighing(marks, ...best(marks));
  const step = TREE.slots / 3 ** (depth + 1);
  return [here, ...IN_ORDER.flatMap((i, at) => heapsOf(after[i], depth + 1, slot + at * step, ANSWERS[i]))];
}

/** The one case a heap is down to: the coin's number and + or −; nothing for an answer that never comes. */
function LastCase({ x, y, marks }: { x: number; y: number; marks: string }) {
  const place = [...marks].findIndex((mark) => mark !== "=");
  if (place < 0) return null;
  return (
    <>
      <text x={x} y={y + 13} fontSize={10.5} textAnchor="middle" className="fill-current">
        {place + 1}
      </text>
      <text x={x} y={y + 27} fontSize={13} textAnchor="middle" className="fill-current">
        {marks[place] === "+" ? "+" : "−"}
      </text>
    </>
  );
}

/** Three weighings as a stair of heaps: 24 cases, three times 8, then 3, 3 and 2, then one each and three slots empty. */
export function TreeView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, left, slot, slots, top, row, gap } = TREE;
  const heaps = useMemo(() => heapsOf("?".repeat(12)), []);
  return (
    <svg
      viewBox={`0 0 ${width} ${2 * top + 4 * row + 3 * gap}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.twelvecoins.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {heaps.map(({ depth, slot: first, marks, answer }) => {
        const wide = (slots / 3 ** depth) * slot - 1.5;
        const x = left + first * slot;
        const y = top + depth * (row + gap);
        const remaining = casesLeft(marks);
        const colour = answer ? hue(HUE[answer]) : "currentColor";
        return (
          <g key={`${depth} ${first}`}>
            <rect
              x={x}
              y={y}
              width={wide}
              height={row}
              rx={2}
              fill={remaining ? colour : "none"}
              fillOpacity={answer ? 0.25 : 0.1}
              stroke={remaining ? colour : "currentColor"}
              strokeDasharray={remaining ? undefined : "3 2"}
            />
            {depth === 3 ? (
              <LastCase x={x + wide / 2} y={y} marks={marks} />
            ) : (
              <text x={x + wide / 2} y={y + 21} fontSize={14} textAnchor="middle" className="fill-current">
                {remaining}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
