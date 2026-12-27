/**
 * The drawings of the page "stand on the right, walk on the left?": `RaceView` (two escalators with the same crowd before each, one with a
 * walking side, one on which everyone stands), `ShareChart` (people a minute against the share that walks) and `PlacesView` (how much of each
 * side is used).
 *
 * Apart from `escalator-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `escalator-sections.tsx` the text. Every number drawn is the port's (`simulate/escalator.ts`); where people wait at the foot is not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { curve, lanes, moment, type EscalatorFigures, type Lane, type Setup } from "./simulate/escalator";
import { STAGE, VIEW_FRAME } from "./stage";

/** Who would walk and who stands: the same in both themes. */
const WALKS = "rgb(222 98 48)";
const STANDS = "rgb(58 134 202)";

/** The page's words and the language numbers are written in. */
export function useStairWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.escalator.${key}`, values);
  return { say, locale };
}

/** The scene in its own units: an escalator's top and foot, units a metre, a side's width, the crowd's field below. */
const SCENE = { width: 400, height: 310, top: 44, foot: 205, perM: 11.5, side: 34, crowd: 214, wide: 180, deep: 68 };
/** How much of the escalator is drawn, m. */
const DRAWN_M = (SCENE.foot - SCENE.top) / SCENE.perM;
const PERSON = 3.2;

type Spot = readonly [number, number];

/** Round spots as one path: a crowd of a thousand is redrawn with every frame. */
function Spots({ at, size, colour }: { at: readonly Spot[]; size: number; colour: string }) {
  if (at.length === 0) return null;
  const d = at.map(([x, y]) => `M${x.toFixed(1)},${y.toFixed(1)}h0`).join("");
  return <path d={d} fill="none" stroke={colour} strokeWidth={2 * size} strokeLinecap="round" />;
}

/** Whether the person at this place of the crowd would walk: the walkers are spread evenly. */
const wouldWalk = (place: number, walkers: number, people: number) =>
  Math.floor(((place + 1) * walkers) / people) > Math.floor((place * walkers) / people);

/** The people of one side on the drawn part of the escalator: who, counted from the first, and how high up, in the scene's units. */
function riders(lane: Lane, time: number): [number, number][] {
  const found: [number, number][] = [];
  for (let k = 0; k < lane.people; k += 1) {
    const metres = (time - (k + 0.5) * lane.every_s) * lane.speed_m_s;
    if (metres < 0) break;
    if (metres <= DRAWN_M) found.push([k, SCENE.foot - metres * SCENE.perM]);
  }
  return found;
}

/** The places of a crowd at the foot, `count` of them, in columns from `left` on. */
function places(count: number, left: number, columns: number, cell: number): Spot[] {
  return Array.from({ length: count }, (_, k) => [
    left + ((k % columns) + 0.5) * cell,
    SCENE.crowd + (Math.floor(k / columns) + 0.5) * cell,
  ]);
}

/** One escalator from above, its two sides and the words above and below it. */
function Belt({ left, title, up, waiting }: { left: number; title: string; up: number; waiting: number }) {
  const { say, locale } = useStairWords();
  const middle = left + SCENE.wide / 2;
  const n = (value: number) => formatNumber(value, 0, locale);
  const text = (y: number, words: string, bold: boolean) => (
    <text x={middle} y={y} fontSize={12} fontWeight={bold ? 600 : 400} textAnchor="middle" className="fill-current">
      {words}
    </text>
  );
  return (
    <g>
      {text(16, title, true)}
      {text(34, say("scene.up", { n: n(up) }), false)}
      <rect
        x={middle - SCENE.side}
        y={SCENE.top}
        width={2 * SCENE.side}
        height={SCENE.foot - SCENE.top}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <line
        x1={middle}
        y1={SCENE.top}
        x2={middle}
        y2={SCENE.foot}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="4 4"
      />
      {text(SCENE.height - 8, say("scene.waiting", { n: n(waiting) }), false)}
    </g>
  );
}

/** The two escalators `time` seconds after the crowds came. */
export function RaceView({ setup, time }: { setup: Setup; time: number }) {
  const { say } = useStairWords();
  const now = moment(setup, time);
  const [right, walking, one, other] = lanes(setup);
  const { people } = setup;
  const walkers = walking.people;
  const lefts = [10, 210] as const;
  const [first, second] = lefts.map((left) => left + SCENE.wide / 2);
  const side = SCENE.side / 2;
  const cell = 0.96 * Math.min(7, Math.sqrt((SCENE.wide * SCENE.deep) / people));
  const columns = Math.floor(SCENE.wide / cell);
  const inset = (SCENE.wide - columns * cell) / 2;

  const walks: Spot[] = riders(walking, time).map(([, y]) => [first - side, y]);
  const stands: Spot[] = riders(right, time).map(([, y]) => [first + side, y]);
  const everyone = [one, other].flatMap((lane, k) =>
    riders(lane, time).map(([index, y]) => ({
      walks: wouldWalk(2 * index + k, walkers, people),
      at: [second + (k === 0 ? side : -side), y] as Spot,
    })),
  );

  const crowd = (count: number, left: number) =>
    places(count, left + inset, columns, cell).map((at, k) => ({ walks: wouldWalk(k, walkers, people), at }));
  // Sorted, the two queues stand side by side before the sides they are for.
  const share = columns * (walkers / people);
  const forWalkers = Math.min(columns - 1, Math.max(1, share < columns / 2 ? Math.ceil(share) : Math.floor(share)));
  const before =
    setup.queue === "mixed"
      ? crowd(now.keep_standing + now.keep_walking, lefts[0])
      : [
          ...places(now.keep_walking, lefts[0] + inset, walkers === people ? columns : forWalkers, cell).map((at) => ({
            walks: true,
            at,
          })),
          ...places(
            now.keep_standing,
            lefts[0] + inset + (walkers === 0 ? 0 : forWalkers * cell),
            walkers === 0 ? columns : columns - forWalkers,
            cell,
          ).map((at) => ({ walks: false, at })),
        ];
  const waiting = [...before, ...crowd(now.all_waiting, lefts[1])];
  const spots = (all: { walks: boolean; at: Spot }[], walk: boolean) =>
    all.filter((p) => p.walks === walk).map((p) => p.at);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_race")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Belt left={lefts[0]} title={say("scene.keep")} up={now.keep_up} waiting={now.keep_standing + now.keep_walking} />
      <Belt left={lefts[1]} title={say("scene.all")} up={now.all_up} waiting={now.all_waiting} />
      <Spots at={[...walks, ...spots(everyone, true)]} size={PERSON} colour={WALKS} />
      <Spots at={[...stands, ...spots(everyone, false)]} size={PERSON} colour={STANDS} />
      <Spots at={spots(waiting, true)} size={0.4 * cell} colour={WALKS} />
      <Spots at={spots(waiting, false)} size={0.4 * cell} colour={STANDS} />
    </svg>
  );
}

const CHART = { width: 340, height: 214, left: 40, right: 326, top: 30, base: 170 } as const;

/** People a minute against the share that walks: with a walking side, and with everyone standing; the band is where walking pays, the ring
 *  the reader's share. */
export function ShareChart({ setup, f }: { setup: Setup; f: EscalatorFigures }) {
  const { say, locale } = useStairWords();
  const most = 1.12 * Math.max(f.all_min, f.best_min);
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (perMinute: number) => CHART.base - (perMinute / most) * (CHART.base - CHART.top);
  // The curve's points, and between them its peak.
  const points = curve(setup).map((q, i, all) => [i / (all.length - 1), q]);
  const line = [...points, [f.best_share, f.best_min]]
    .sort(([a], [b]) => a - b)
    .map(([share, q]) => `${x(share).toFixed(1)},${y(q).toFixed(1)}`);
  const step = most > 125 ? 50 : 25;
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {say("chart.up")}
      </text>
      {f.pays_to !== null && (
        <rect
          x={x(0.5)}
          y={CHART.top}
          width={x(Math.min(1, f.pays_to)) - x(0.5)}
          height={CHART.base - CHART.top}
          fill={WALKS}
          fillOpacity={0.2}
        />
      )}
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={CHART.left}
            y1={y(tick)}
            x2={CHART.right}
            y2={y(tick)}
            stroke="currentColor"
            strokeOpacity={tick === 0 ? 0.8 : 0.15}
          />
          <text x={CHART.left - 6} y={y(tick) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((share) => (
        <text key={share} x={x(share)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(100 * share, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {say("chart.share")}
      </text>
      <line
        x1={CHART.left}
        y1={y(f.all_min)}
        x2={CHART.right}
        y2={y(f.all_min)}
        stroke={STANDS}
        strokeWidth={2.5}
        strokeDasharray="7 4"
      />
      <polyline points={line.join(" ")} fill="none" stroke={WALKS} strokeWidth={2.5} />
      <circle
        cx={x(setup.share)}
        cy={y(f.keep_min)}
        r={5}
        fill="var(--bg-surface-2)"
        stroke={WALKS}
        strokeWidth={2.5}
      />
    </svg>
  );
}

const PLACES = { width: 340, height: 164, left: 10, wide: 320 } as const;

/** What each side could carry a minute, as frames, and what it does carry, filled. */
export function PlacesView({ f }: { f: EscalatorFigures }) {
  const { say, locale } = useStairWords();
  const n = (value: number) => formatNumber(value, 1, locale);
  const scale = PLACES.wide / Math.max(f.stand_min, f.walk_min);
  const rows = [
    { key: "right", used: f.right_min, room: f.stand_min, colour: STANDS },
    { key: "left", used: f.left_min, room: f.walk_min, colour: WALKS },
    { key: "all", used: f.stand_min, room: f.stand_min, colour: STANDS },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLACES.width} ${PLACES.height}`}
      role="img"
      aria-label={say("view_places")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, used, room, colour }, i) => (
        <g key={key}>
          <text x={PLACES.left} y={18 + 52 * i} fontSize={11.5} className="fill-current">
            {say(`places.${key}`, { used: n(used), room: n(room) })}
          </text>
          <rect x={PLACES.left} y={25 + 52 * i} width={used * scale} height={18} fill={colour} />
          <rect
            x={PLACES.left}
            y={25 + 52 * i}
            width={room * scale}
            height={18}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        </g>
      ))}
    </svg>
  );
}
