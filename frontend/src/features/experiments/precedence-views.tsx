/**
 * The drawings of the page `precedence`: `RoomView` (the two loudspeakers from above, what the listener hears, and both sounds on a
 * strip of time) and `MapChart` (which delay and which level is heard as what). The page (`precedence-page.tsx`) holds the state and
 * the play, `precedence-sections.tsx` the text below it. Every number drawn is the port's (`simulate/precedence.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { swell } from "./precedence-sound";
import { DELAY_MS, EQUAL_DB, figures, LEVEL_DB, ONE_MS, type Echo, type Kind } from "./simulate/precedence";
import { STAGE, VIEW_FRAME } from "./stage";

/** The page's three buttons: a wall beside two people in a room, the helper in a hall, far too late. */
export const PICTURES = [
  { key: "room", delay_ms: 5.8, level_db: -4.4 },
  { key: "hall", delay_ms: 20, level_db: 6 },
  { key: "far", delay_ms: 100, level_db: 0 },
] as const;

/** The room in its own units, the loudspeakers at 45° to either side of the listener, as Haas set them up. */
const ROOM = { width: 360, height: 302, left: 78, right: 282, box: 66, head: 168, ring: 24 };
/** The strip of time under the room: how much of the speech it shows, ms, and where its two rows stand. */
export const STRIP_MS = 600;
const STRIP = { from: 58, to: 350, rows: [244, 272], tall: 17, axis: 278, step: 4 };
const TICKS = [0, 200, 400, 600];
/** How far the sound's three arcs stand from the loudspeaker, and how wide they open to either side, radians. */
const ARCS = [36, 48, 60];
const OPEN = 0.5;

const toX = (ms: number) => STRIP.from + (ms / STRIP_MS) * (STRIP.to - STRIP.from);
/** Each loudspeaker's part of the full height, the louder one at 1, as in the page's sound. */
const heights = (level: number) => [10 ** (Math.min(0, -level) / 20), 10 ** (Math.min(0, level) / 20)];

/** Whether the loudspeaker is heard for itself: the first always, the second as an echo or as loud as the first. */
const ringOf = (kind: Kind, side: 0 | 1) => {
  if (side === 0 || kind === "both" || kind === "echo") return "whole";
  return kind === "edge" ? "faint" : "none";
};

/** A loudspeaker looking at the listener, its sound as arcs while a syllable leaves it, and a ring if it is heard. */
function Box({ side, loud, kind }: { side: 0 | 1; loud: number; kind: Kind }) {
  const hue = useChartHue();
  const x = side === 0 ? ROOM.left : ROOM.right;
  const ring = ringOf(kind, side);
  return (
    <g transform={`translate(${x} ${ROOM.box}) rotate(${side === 0 ? 45 : 135})`}>
      {ring !== "none" && (
        <circle
          r={ROOM.ring}
          fill={hue(side)}
          fillOpacity={ring === "whole" ? 0.22 : 0}
          stroke={hue(side)}
          strokeWidth={ring === "whole" ? 2.4 : 1.4}
          strokeDasharray={ring === "whole" ? undefined : "2 4"}
        />
      )}
      <g stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" fill="var(--bg-surface-2)">
        <rect x={-13} y={-10} width={14} height={20} rx={2} />
        <path d="M1,-5 L11,-11 V11 L1,5 Z" />
      </g>
      {ARCS.map((r) => (
        <path
          key={r}
          d={`M${r * Math.cos(OPEN)},${-r * Math.sin(OPEN)} A${r},${r} 0 0 1 ${r * Math.cos(OPEN)},${r * Math.sin(OPEN)}`}
          fill="none"
          stroke={hue(side)}
          strokeWidth={2.2}
          strokeOpacity={0.12 + 0.88 * loud}
        />
      ))}
    </g>
  );
}

/** The listener from above, the nose towards the space between the loudspeakers. */
function Head() {
  return (
    <g
      transform={`translate(${ROOM.width / 2} ${ROOM.head})`}
      stroke="currentColor"
      strokeWidth={1.4}
      fill="var(--bg-surface-2)"
    >
      <path d="M-4,-13 L0,-20 L4,-13 Z" />
      <ellipse cx={-14} cy={0} rx={3} ry={5} />
      <ellipse cx={14} cy={0} rx={3} ry={5} />
      <circle r={14} />
    </g>
  );
}

/** The outline of one loudspeaker's syllables over the strip, `delay` ms later than the first's. */
const outline = (delay: number, speed: number, tall: number, base: number) =>
  Array.from({ length: STRIP_MS / STRIP.step + 1 }, (_, k) => {
    const ms = k * STRIP.step;
    return `${toX(ms).toFixed(1)},${(base - tall * STRIP.tall * swell(ms - delay, speed)).toFixed(1)}`;
  }).join(" ");

/** Both sounds over time, the first one's outline again behind the second, so that the lag is seen. */
function Strip({ echo, at }: { echo: Echo; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tall = heights(echo.level_db);
  return (
    <g fontSize={11.5} className="fill-current">
      {([0, 1] as const).map((side) => {
        const base = STRIP.rows[side];
        const points = outline(side === 0 ? 0 : echo.delay_ms, echo.speed, tall[side], base);
        return (
          <g key={side}>
            <text x={4} y={base - 2}>
              {t(`experiments.precedence.scene.${side === 0 ? "left" : "right"}`)}
            </text>
            <polygon
              points={`${STRIP.from},${base} ${points} ${STRIP.to},${base}`}
              fill={hue(side)}
              fillOpacity={0.35}
              stroke={hue(side)}
              strokeWidth={1.4}
            />
          </g>
        );
      })}
      <polyline
        points={outline(0, echo.speed, tall[1], STRIP.rows[1])}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="2 3"
      />
      <line x1={STRIP.from} y1={STRIP.axis} x2={STRIP.to} y2={STRIP.axis} stroke="currentColor" />
      {TICKS.map((ms) => (
        <g key={ms}>
          <line x1={toX(ms)} y1={STRIP.axis} x2={toX(ms)} y2={STRIP.axis + 4} stroke="currentColor" />
          <text x={toX(ms)} y={STRIP.axis + 17} textAnchor={ms === STRIP_MS ? "end" : "middle"}>
            {ms === STRIP_MS ? `${ms} ms` : ms}
          </text>
        </g>
      ))}
      <line x1={toX(at)} y1={STRIP.rows[0] - 20} x2={toX(at)} y2={STRIP.axis} stroke="currentColor" strokeWidth={1.6} />
    </g>
  );
}

/** The room from above at `at` ms of the strip: who sounds, who is heard, and both sounds over time. */
export function RoomView({ echo, at }: { echo: Echo; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { kind } = figures(echo);
  const tall = heights(echo.level_db);
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t("experiments.precedence.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Box side={0} loud={tall[0] * swell(at, echo.speed)} kind={kind} />
      <Box side={1} loud={tall[1] * swell(at - echo.delay_ms, echo.speed)} kind={kind} />
      <Head />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={ROOM.left} y={26}>
          {t("experiments.precedence.scene.first")}
        </text>
        <text x={ROOM.right} y={26}>
          {t("experiments.precedence.scene.later", { ms: formatNumber(echo.delay_ms, 1, locale) })}
        </text>
        <text x={ROOM.width / 2} y={208} fontSize={12.5} fontWeight={600}>
          {t(`experiments.precedence.scene.${kind}`)}
        </text>
      </g>
      <Strip echo={echo} at={at} />
    </svg>
  );
}

/** The map in its own units: the delay on a logarithmic scale, the second sound's level upwards. */
const MAP = { width: 340, height: 248, left: 34, right: 330, top: 28, base: 200 };
const DELAYS = [1, 2, 5, 10, 20, 50, 100, 200];
const LEVELS = [-10, 0, 10];
/** The map is drawn for speech at Haas's ordinary speed. */
const ORDINARY = 5.3;
const mapX = (ms: number) => MAP.left + (Math.log(ms) / Math.log(DELAY_MS[1])) * (MAP.right - MAP.left);
const mapY = (db: number) => MAP.base - ((db - LEVEL_DB[0]) / (LEVEL_DB[1] - LEVEL_DB[0])) * (MAP.base - MAP.top);
const corner = ([ms, db]: readonly [number, number]) => `${mapX(ms).toFixed(1)},${mapY(db).toFixed(1)}`;

/** Half the listeners are disturbed to the right of this: the critical delay from the loudest echo down to where it leaves
 *  the map. */
const CRITICAL = Array.from({ length: 101 }, (_, k) => LEVEL_DB[1] - (k * (LEVEL_DB[1] - LEVEL_DB[0])) / 100).flatMap(
  (db) => {
    const ms = figures({ delay_ms: DELAY_MS[0], level_db: db, speed: ORDINARY }).critical_ms;
    return ms === null ? [] : [[ms, db] as const];
  },
);
/** Beyond Haas's last delay "both" keeps his last level and ends where the echo begins. */
const LAST_DB = EQUAL_DB[EQUAL_DB.length - 1][1];
const BESIDE_ECHO = [
  ...CRITICAL.filter(([, db]) => db > LAST_DB),
  [figures({ delay_ms: DELAY_MS[0], level_db: LAST_DB, speed: ORDINARY }).critical_ms ?? DELAY_MS[1], LAST_DB] as const,
].reverse();
const ZONES: { key: Kind; hue: number; points: (readonly [number, number])[] }[] = [
  {
    key: "one",
    hue: 0,
    points: [[DELAY_MS[0], LEVEL_DB[0]], ...EQUAL_DB.filter(([ms]) => ms <= ONE_MS), [ONE_MS, LEVEL_DB[0]]],
  },
  { key: "both", hue: 2, points: [[DELAY_MS[0], LEVEL_DB[1]], ...EQUAL_DB, ...BESIDE_ECHO] },
  {
    key: "echo",
    hue: 1,
    points: [...CRITICAL, [DELAY_MS[1], CRITICAL[CRITICAL.length - 1][1]], [DELAY_MS[1], LEVEL_DB[1]]],
  },
];
/** Where each zone's word stands: its middle, ms and dB. */
const WORDS: { key: string; at: [number, number] }[] = [
  { key: "one", at: [5.5, 2] },
  { key: "both", at: [7, 12] },
  { key: "echo", at: [111, 8] },
  { key: "edge", at: [78, -8.6] },
];

/** Which delay and level are heard as what, at the ordinary speed, with the page's three pictures as numbered dots. */
export function MapChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.precedence.view_map")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ZONES.map((zone) => (
        <polygon
          key={zone.key}
          points={zone.points.map(corner).join(" ")}
          fill={hue(zone.hue)}
          fillOpacity={0.24}
          stroke={hue(zone.hue)}
          strokeWidth={1.4}
        />
      ))}
      <g fontSize={11.5} className="fill-current">
        {LEVELS.map((db) => (
          <g key={db}>
            <line x1={MAP.left - 4} y1={mapY(db)} x2={MAP.left} y2={mapY(db)} stroke="currentColor" />
            <text x={MAP.left - 6} y={mapY(db) + 4} textAnchor="end">
              {db > 0 ? `+${db}` : String(db).replace("-", "−")}
            </text>
          </g>
        ))}
        {DELAYS.map((ms) => (
          <g key={ms}>
            <line x1={mapX(ms)} y1={MAP.base} x2={mapX(ms)} y2={MAP.base + 4} stroke="currentColor" />
            <text x={mapX(ms)} y={MAP.base + 17} textAnchor={ms === DELAY_MS[1] ? "end" : "middle"}>
              {ms}
            </text>
          </g>
        ))}
        <path
          d={`M${MAP.left},${MAP.top} V${MAP.base} H${MAP.right}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
        />
        {WORDS.map(({ key, at }) => (
          <text key={key} x={mapX(at[0])} y={mapY(at[1]) + 4} textAnchor="middle" fontWeight={600}>
            {t(`experiments.precedence.chart.${key}`)}
          </text>
        ))}
        {PICTURES.map((picture, k) => (
          <g key={picture.key}>
            <circle cx={mapX(picture.delay_ms)} cy={mapY(picture.level_db)} r={4} fill="currentColor" />
            <text x={mapX(picture.delay_ms) + 8} y={mapY(picture.level_db) + 4}>
              {k + 1}
            </text>
          </g>
        ))}
        <text x={6} y={16}>
          {t("experiments.precedence.chart.level")}
        </text>
        <text x={MAP.right} y={MAP.height - 9} textAnchor="end">
          {t("experiments.precedence.chart.delay")}
        </text>
      </g>
    </svg>
  );
}
