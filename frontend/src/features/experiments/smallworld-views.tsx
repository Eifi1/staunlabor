/**
 * The drawings of the page "Six handshakes round the world?": `RingView`, the people on their ring with the links between them and
 * one shortest way, and `LettersView`, the letters that arrived in 1969 by the people in between.
 *
 * Apart from `smallworld-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `smallworld-sections.tsx` the text below it.
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHAINS, letters, type Move } from "./simulate/smallworld";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: a person, the darker the nearer; a link moved far off; the way. */
const PERSON_HUE = 0;
const MOVED_HUE = 1;
const WAY_HUE = 2;

const WIDTH = 410;
const HEIGHT = 360;
/** The ring's middle and radius, and how far outside it the two words stand. */
const RING = { x: 205, y: 182, r: 140, words: 22 } as const;

const TURN = 2 * Math.PI;
/** Person `i`'s place, clockwise from the top. */
const place = (i: number, people: number, r: number = RING.r) => ({
  x: RING.x + r * Math.sin((TURN * i) / people),
  y: RING.y - r * Math.cos((TURN * i) / people),
});

/** A path through all links at once: a town has up to 2500 of them. */
const strokes = (links: readonly (readonly [number, number])[], people: number) =>
  links
    .map(([a, b]) => {
      const [from, to] = [place(a, people), place(b, people)];
      return `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
    })
    .join("");

/** Where the other person's word stands: outside the ring, beside the reader's own where the two would meet. */
function wordAt(other: number, people: number) {
  const { x, y } = place(other, people, RING.r + RING.words);
  const side = (x - RING.x) / (RING.r + RING.words);
  const anchor: "start" | "end" | "middle" = side > 0.2 ? "start" : side < -0.2 ? "end" : "middle";
  if (y > RING.y - 0.9 * RING.r || Math.abs(x - RING.x) > 40) return { x, y: y + 4, anchor };
  const right = x > RING.x;
  return { x: RING.x + (right ? 40 : -40), y: y + 4, anchor: right ? ("start" as const) : ("end" as const) };
}

/** Everything the drawing needs of a town: its size, the links in their order and how many are moved, the handshakes from the
 *  reader to everyone, the most there were on the ring, and one shortest way to the other person. */
export interface Scene {
  people: number;
  plan: readonly Move[];
  moved: number;
  far: readonly number[];
  most: number;
  way: readonly number[];
  other: number;
}

export function RingView({ scene, onPick }: { scene: Scene; onPick?: (other: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { people, plan, moved, far, most, way, other } = scene;
  const dot = Math.min(7, 340 / people);
  const near = strokes(
    plan.slice(moved).map(([a, old]) => [a, old]),
    people,
  );
  const wide = strokes(
    plan.slice(0, moved).map(([a, , next]) => [a, next]),
    people,
  );
  const route = way.map((i) => place(i, people));
  const [you, them] = [place(0, people), place(other, people)];
  const word = wordAt(other, people);
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The picture keeps its shape in the middle of its box (`xMidYMid meet`).
    const scale = Math.min(box.width / WIDTH, box.height / HEIGHT);
    if (!(scale > 0)) return;
    const x = (event.clientX - box.left - box.width / 2) / scale + WIDTH / 2 - RING.x;
    const y = (event.clientY - box.top - box.height / 2) / scale + HEIGHT / 2 - RING.y;
    const at = Math.round(((Math.atan2(x, -y) + TURN) / TURN) * people) % people;
    if (at !== 0 && Math.hypot(x, y) > RING.r / 2) onPick?.(at);
  };
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.smallworld.view", { people: String(people), moved: String(moved) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-pointer" : ""}`}
      onClick={onPick && pick}
    >
      <path d={near} stroke="currentColor" strokeWidth={people > 100 ? 0.5 : 1} strokeOpacity={0.6} />
      <path
        d={wide}
        stroke={hue(MOVED_HUE)}
        strokeWidth={moved > 100 ? 0.6 : 1.4}
        strokeOpacity={moved > 300 ? 0.35 : moved > 50 ? 0.6 : 0.9}
      />
      <polyline
        points={route.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {far.map((steps, i) => {
        const { x, y } = place(i, people);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={dot}
            fill={steps < 0 ? "var(--bg-surface-2)" : hue(PERSON_HUE)}
            fillOpacity={steps < 0 ? 1 : 1 - (0.85 * Math.max(0, steps - 1)) / Math.max(1, most - 1)}
            stroke={hue(PERSON_HUE)}
            strokeWidth={people > 100 ? 0 : 0.8}
          />
        );
      })}
      {[you, them].map(({ x, y }, i) => (
        <circle
          key={i === 0 ? "you" : "them"}
          cx={x}
          cy={y}
          r={dot + 4}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth={2}
        />
      ))}
      <g fontSize={13} fill="var(--text-primary)" className="font-semibold">
        <text x={RING.x} y={RING.y - RING.r - RING.words + 4} textAnchor="middle">
          {t("experiments.smallworld.you")}
        </text>
        <text x={word.x} y={word.y} textAnchor={word.anchor}>
          {t("experiments.smallworld.goal")}
        </text>
      </g>
    </svg>
  );
}

/** The letters' measures: the foot of the bars, the first bar's middle, the bars' pitch and width, the height of one letter. */
const BARS = { foot: 176, first: 36, pitch: 32, wide: 22, letter: 8.4 } as const;

/** How many letters arrived after so many people in between: bars, their mean as a dashed line. */
export function LettersView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (between: number) => BARS.first + BARS.pitch * (between - 1);
  const mean = letters();
  return (
    <svg
      viewBox="0 0 360 218"
      role="img"
      aria-label={t("experiments.smallworld.view_letters", { mean: formatNumber(mean, 1, locale) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {CHAINS.map((count, i) => (
        <g key={i} fontSize={12} textAnchor="middle" className="tabular-nums">
          <rect
            x={at(i + 1) - BARS.wide / 2}
            y={BARS.foot - BARS.letter * count}
            width={BARS.wide}
            height={BARS.letter * count}
            fill={hue(PERSON_HUE)}
          />
          <text x={at(i + 1)} y={BARS.foot - BARS.letter * count - 5} fill="var(--text-primary)">
            {count}
          </text>
          <text x={at(i + 1)} y={BARS.foot + 16} className="fill-current">
            {i + 1}
          </text>
        </g>
      ))}
      <line x1={14} x2={346} y1={BARS.foot} y2={BARS.foot} stroke="currentColor" />
      <line
        x1={at(mean)}
        x2={at(mean)}
        y1={20}
        // Down to just above the number on the bar it falls on.
        y2={BARS.foot - BARS.letter * CHAINS[Math.round(mean) - 1] - 20}
        stroke={hue(WAY_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <text x={180} y={210} textAnchor="middle" fontSize={12} className="fill-current">
        {t("experiments.smallworld.letters_axis")}
      </text>
    </svg>
  );
}
