/**
 * The drawings of the page of Grover's search: `SceneView`, `ChanceChart`, `TurnView`.
 *
 * Apart from `grover-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `grover-sections.tsx` the text below it, and this file the drawings. Every amplitude and chance drawn is
 * the port's (`simulate/grover.ts`); between two half rounds a bar moves straight from one to the other.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { percent } from "./grover-state";
import {
  chance,
  classical,
  figures,
  fullBoxes,
  lastRound,
  mean,
  walk,
  type Setup,
  type State,
} from "./simulate/grover";
import { STAGE, VIEW_FRAME } from "./stage";

const FULL_HUE = 4;
const EMPTY_HUE = 1;

/** At most so many boxes are drawn; of more, one out of each of so many equal piles. */
const MOST_DRAWN = 64;
/** Up to so many boxes each has its number under it. */
const MOST_NUMBERED = 16;

/** The scene in its own units: the bars' room, an amplitude of naught and of one, the row of boxes under them. */
const SCENE = { width: 640, height: 322, left: 40, right: 540, zero: 142, unit: 112, row: 270 } as const;
const amplitudeY = (a: number) => SCENE.zero - a * SCENE.unit;

/** Where a box stands in the drawing: its own place, or that of the pile it comes from. */
const placeOf = (box: number, boxes: number) => Math.floor(((box - 1) * Math.min(boxes, MOST_DRAWN)) / boxes);

/** The row of boxes, the full ones filled, the opened one framed, with their numbers. */
function BoxRow({ setup, opened }: { setup: Setup; opened: number | null }) {
  const locale = useLocale();
  const hue = useChartHue();
  const boxes = 2 ** setup.qubits;
  const drawn = Math.min(boxes, MOST_DRAWN);
  const pitch = (SCENE.right - SCENE.left) / drawn;
  const size = Math.min(26, 0.8 * pitch);
  const full = fullBoxes(setup);
  const places = new Set(full.map((box) => placeOf(box, boxes)));
  const x = (place: number) => SCENE.left + (place + 0.5) * pitch;
  const numbered =
    boxes <= MOST_NUMBERED ? Array.from({ length: boxes }, (_, i) => i + 1) : opened === null ? full : [opened];
  // A long number at either end stays over its box as far as the drawing lets it.
  const inside = (at: number) => (boxes <= MOST_NUMBERED ? at : Math.min(SCENE.right - 10, Math.max(SCENE.left, at)));
  return (
    <g>
      {Array.from({ length: drawn }, (_, place) => (
        <rect
          key={place}
          x={x(place) - size / 2}
          y={SCENE.row}
          width={size}
          height={22}
          rx={Math.min(3, size / 4)}
          fill={places.has(place) ? hue(FULL_HUE) : "none"}
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      ))}
      {opened !== null && (
        <rect
          x={x(placeOf(opened, boxes)) - size / 2 - 3}
          y={SCENE.row - 4}
          width={size + 6}
          height={30}
          rx={4}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
        />
      )}
      {numbered.map((box) => (
        <text
          key={box}
          x={inside(x(placeOf(box, boxes)))}
          y={SCENE.row + 41}
          fontSize={13}
          textAnchor="middle"
          className={`fill-current ${box === opened ? "font-semibold" : ""}`}
        >
          {formatNumber(box, 0, locale)}
        </text>
      ))}
    </g>
  );
}

/** The bars, every box's amplitude; after a measurement one bar of length one is left. */
function Bars({ setup, state, opened }: { setup: Setup; state: State; opened: number | null }) {
  const hue = useChartHue();
  const boxes = 2 ** setup.qubits;
  const drawn = Math.min(boxes, MOST_DRAWN);
  const pitch = (SCENE.right - SCENE.left) / drawn;
  const wide = Math.min(30, 0.8 * pitch);
  const full = fullBoxes(setup);
  const places = new Set(full.map((box) => placeOf(box, boxes)));
  const openedAt = opened === null ? null : placeOf(opened, boxes);
  return (
    <g>
      {Array.from({ length: drawn }, (_, place) => {
        const isFull = opened === null ? places.has(place) : full.includes(opened);
        const amplitude = openedAt === null ? (isFull ? state.full : state.empty) : place === openedAt ? 1 : 0;
        return (
          <rect
            key={place}
            x={SCENE.left + (place + 0.5) * pitch - wide / 2}
            y={Math.min(SCENE.zero, amplitudeY(amplitude))}
            width={wide}
            height={Math.abs(amplitude) * SCENE.unit}
            fill={hue(isFull ? FULL_HUE : EMPTY_HUE)}
          />
        );
      })}
    </g>
  );
}

/**
 * One bar for every box, its amplitude, up or down from naught; the mean they are mirrored at as a dashed line; the
 * boxes in a row beneath, and at the right the chance that a measurement gives a full one.
 */
export function SceneView({
  setup,
  from,
  to,
  share,
  opened,
}: {
  setup: Setup;
  /** The half round the bars come from, the next one, and how far they are on their way, 0 to 1. */
  from: State;
  to: State;
  share: number;
  /** The box that a measurement gave, or `null` before one. */
  opened: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.grover.scene.${key}`, o);
  const boxes = 2 ** setup.qubits;
  const on = (a: number, b: number) => a + (b - a) * share;
  const state = { full: on(from.full, to.full), empty: on(from.empty, to.empty) };
  // Its own line stands still while the bars are mirrored at it.
  const level = amplitudeY(mean(setup, state));
  const side = SCENE.right + 10;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.grover.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 0, -1].map((a) => (
        <text key={a} x={SCENE.left - 10} y={amplitudeY(a) + 5} fontSize={13} textAnchor="end" className="fill-current">
          {formatNumber(a, 0, locale)}
        </text>
      ))}
      <path
        d={`M${SCENE.left - 4},${amplitudeY(1)} V${amplitudeY(-1)} M${SCENE.left - 4},${SCENE.zero} H${SCENE.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {boxes > MOST_DRAWN && (
        <text x={SCENE.left} y={17} fontSize={13} className="fill-current">
          {w("drawn", { drawn: formatNumber(MOST_DRAWN, 0, locale), boxes: formatNumber(boxes, 0, locale) })}
        </text>
      )}
      <Bars setup={setup} state={state} opened={opened} />
      {opened === null && (
        <g className="fill-current">
          <line
            x1={SCENE.left - 4}
            y1={level}
            x2={SCENE.right + 6}
            y2={level}
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray="7 5"
          />
          <text x={side} y={level + 4} fontSize={13}>
            {w("mean")}
          </text>
        </g>
      )}
      <g className="fill-current">
        <text x={side} y={24} fontSize={13}>
          {w(opened === null ? "chance" : "opened")}
        </text>
        <text x={side} y={45} fontSize={15} className="font-semibold">
          {opened === null
            ? `${percent(chance(setup, share < 1 ? from : to), locale)} %`
            : w(fullBoxes(setup).includes(opened) ? "full" : "empty")}
        </text>
      </g>
      <BoxRow setup={setup} opened={opened} />
    </svg>
  );
}

/** The chart in its own units; its two lines' names stand above it. */
const CHART = { width: 320, height: 214, left: 40, right: 306, base: 172, top: 44 } as const;
const shareY = (share: number) => CHART.base - share * (CHART.base - CHART.top);
/** More rounds than this are one line; fewer have a dot each. Of a long line every so-manieth round is drawn. */
const MOST_DOTS = 34;
const MOST_POINTS = 400;

/** The chance over the rounds, up and down again, and beside it the one of opening as many boxes by hand. */
export function ChanceChart({ setup, best, round }: { setup: Setup; best: number; round: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.grover.chart.${key}`);
  const last = lastRound(setup);
  const states = walk(setup, 2 * last);
  const x = (r: number) => CHART.left + (r / last) * (CHART.right - CHART.left);
  const every = Math.ceil(last / MOST_POINTS);
  const rounds = Array.from({ length: Math.floor(last / every) + 1 }, (_, i) => i * every);
  const line = (value: (r: number) => number) =>
    rounds.map((r) => `${x(r).toFixed(1)},${shareY(value(r)).toFixed(1)}`).join(" ");
  const quantum = (r: number) => chance(setup, states[2 * r]);
  const byHand = (r: number) => classical(setup, r);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.grover.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[
        { key: "quantum", colour: hue(FULL_HUE), y: 14, dash: undefined },
        { key: "by_hand", colour: hue(EMPTY_HUE), y: 30, dash: "5 3" },
      ].map(({ key, colour, y, dash }) => (
        <g key={key}>
          <line
            x1={CHART.left}
            y1={y - 4}
            x2={CHART.left + 18}
            y2={y - 4}
            stroke={colour}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={CHART.left + 24} y={y} fontSize={11} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={CHART.left - 5}
          y={shareY(share) + 4}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {`${100 * share} %`}
        </text>
      ))}
      {[...new Set([0, best, last])].map((r) => (
        <text key={r} x={x(r)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(r, 0, locale)}
        </text>
      ))}
      <polyline points={line(byHand)} fill="none" stroke={hue(EMPTY_HUE)} strokeWidth={2.5} strokeDasharray="5 3" />
      <polyline points={line(quantum)} fill="none" stroke={hue(FULL_HUE)} strokeWidth={last > MOST_DOTS ? 2.5 : 1.2} />
      {last <= MOST_DOTS &&
        rounds.map((r) => <circle key={r} cx={x(r)} cy={shareY(quantum(r))} r={2.6} fill={hue(FULL_HUE)} />)}
      <line
        x1={x(round)}
        y1={CHART.top}
        x2={x(round)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="2 3"
        strokeWidth={1.2}
      />
      <circle cx={x(round)} cy={shareY(quantum(round))} r={4.5} fill={hue(FULL_HUE)} stroke="currentColor" />
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: 64 boxes, one full, and as many rounds as bring the arrow down again. */
const TURN = { width: 400, height: 212, x: 200, y: 180, length: 142, rounds: 12 } as const;
const TURN_SETUP: Setup = { qubits: 6, hits: 1, box: 1 };

/** The register as an arrow: its height is the full box's amplitude, its width what all the empty ones have together. */
export function TurnView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.grover.turn.${key}`);
  const empties = Math.sqrt(2 ** TURN_SETUP.qubits - 1);
  const arrows = walk(TURN_SETUP, 2 * TURN.rounds).filter((_, half) => half % 2 === 0);
  const { best } = figures(TURN_SETUP, 0);
  return (
    <svg
      viewBox={`0 0 ${TURN.width} ${TURN.height}`}
      role="img"
      aria-label={t("experiments.grover.view_turn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${TURN.x - TURN.length},${TURN.y} H${TURN.x + TURN.length + 24}`}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {arrows.map((state, r) => {
        const [along, up] = [state.empty * empties, state.full];
        const tip = [TURN.x + TURN.length * along, TURN.y - TURN.length * up];
        const strong = r === 0 || r === best || r === TURN.rounds;
        const turn = (-180 * Math.atan2(up, along)) / Math.PI;
        return (
          <g key={r} fill={hue(FULL_HUE)} stroke={hue(FULL_HUE)} opacity={strong ? 1 : 0.4}>
            <line
              x1={TURN.x}
              y1={TURN.y}
              x2={tip[0] - 8 * along}
              y2={tip[1] + 8 * up}
              strokeWidth={r === best ? 4 : 2}
            />
            <path
              d="M0,0 l-10,-4.5 v9 Z"
              stroke="none"
              transform={`translate(${tip[0].toFixed(1)},${tip[1].toFixed(1)}) rotate(${turn.toFixed(1)})`}
            />
          </g>
        );
      })}
      {arrows.map((state, r) => (
        <text
          key={r}
          x={TURN.x + (TURN.length + 13) * state.empty * empties}
          y={TURN.y - (TURN.length + 13) * state.full + 4}
          fontSize={r === best ? 15 : 11}
          textAnchor="middle"
          className={`fill-current ${r === best ? "font-semibold" : ""}`}
        >
          {r}
        </text>
      ))}
      <text x={10} y={20} fontSize={12} className="fill-current">
        {`↑ ${c("full")}`}
      </text>
      <text x={TURN.width - 10} y={TURN.height - 9} fontSize={12} textAnchor="end" className="fill-current">
        {`${c("empty")} →`}
      </text>
    </svg>
  );
}
