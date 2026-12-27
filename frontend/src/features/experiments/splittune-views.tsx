/**
 * The drawings of the page on two songs in one line: `TonesView` (the tones over time, the first song's as discs, the second's as
 * squares, joined as the reader asks) and `ApartView` (how far the two ranges lie apart, beside the distances at which Dowling's
 * listeners had named both songs, and the reader's own marks). The page (`splittune-page.tsx`) holds the state and the play,
 * `splittune-sections.tsx` the text below it.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { BEATS, FIRST, NAMED_ST, SHIFT_ST, SONGS, figures, nearLines, played, type Setup } from "./simulate/splittune";
import { ROUND } from "./splittune-sound";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the lines join: the tones as they come, the nearest ones, or each song's own. */
export type Join = "played" | "near" | "songs";
/** Which song sounds; the other's tones are drawn faint. */
export type Hear = "both" | "first" | "second";

/** The songs' hues. */
const HUES = { first: 1, second: 0 } as const;

/** The tones' drawing in its own units: `place` from tone to tone, `perSt` for a semitone, C4 at `base`. */
const TONES = { width: 360, height: 200, left: 35, right: 354, place: 10, perSt: 6, base: 184, r: 4 };
/** The octaves' lines: their name and their semitones over C4. */
const OCTAVES = [
  ["C4", 0],
  ["C5", 12],
  ["C6", 24],
] as const;

const placeX = (place: number) => TONES.left + (place + 0.5) * TONES.place;
const toneY = (st: number) => TONES.base - st * TONES.perSt;
const point = (place: number, st: number) => `${placeX(place)},${toneY(st).toFixed(1)}`;

function Octaves() {
  return OCTAVES.map(([name, st]) => (
    <g key={name}>
      <line
        x1={TONES.left - 6}
        y1={toneY(st)}
        x2={TONES.right}
        y2={toneY(st)}
        stroke="currentColor"
        strokeWidth={0.6}
        strokeOpacity={0.5}
      />
      <text x={8} y={toneY(st) + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  ));
}

/** The zigzag as it is played; a step too wide to be held together at this tempo is dotted. */
function Zigzag({ tones, holdsSt }: { tones: number[]; holdsSt: number }) {
  return tones.slice(1).map((tone, k) => {
    const torn = Math.abs(tone - tones[k]) > holdsSt;
    return (
      <line
        key={k}
        x1={placeX(k)}
        y1={toneY(tones[k])}
        x2={placeX(k + 1)}
        y2={toneY(tone)}
        stroke="currentColor"
        strokeWidth={torn ? 1 : 1.8}
        strokeDasharray={torn ? "1.5 3" : undefined}
      />
    );
  });
}

function Joins({ setup, join }: { setup: Setup; join: Join }) {
  const hue = useChartHue();
  const tones = played(setup);
  if (join === "played") return <Zigzag tones={tones} holdsSt={figures(setup).holds_st} />;
  if (join === "songs") {
    return ([0, 1] as const).map((song) => (
      <polyline
        key={song}
        points={FIRST.map((_, k) => point(2 * k + song, tones[2 * k + song])).join(" ")}
        fill="none"
        stroke={hue(song === 0 ? HUES.first : HUES.second)}
        strokeWidth={2}
      />
    ));
  }
  // Each line's tone stands at the place of the song it was taken from; with both on one pitch the lower line takes the first song's.
  return nearLines(tones).map((line, lower) => (
    <polyline
      key={lower}
      points={line
        .map((st, k) => {
          const [first, second] = [tones[2 * k], tones[2 * k + 1]];
          const fromSecond = lower === 0 ? second >= first : second < first;
          return point(2 * k + (fromSecond ? 1 : 0), st);
        })
        .join(" ")}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    />
  ));
}

/** The thirty-two tones. `slot` is the running count of places passed; in the pause between two rounds no line stands. */
export function TonesView({ setup, slot, join, hear }: { setup: Setup; slot: number; join: Join; hear: Hear }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = slot % ROUND;
  const strength = (song: "first" | "second") => (hear === "both" || hear === song ? 1 : 0.3);
  return (
    <svg
      viewBox={`0 0 ${TONES.width} ${TONES.height}`}
      role="img"
      aria-label={t(`experiments.splittune.view_tones.${join}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Octaves />
      <Joins setup={setup} join={join} />
      <g fill={hue(HUES.first)} fillOpacity={strength("first")}>
        {FIRST.map((st, k) => (
          <circle key={k} cx={placeX(2 * k)} cy={toneY(st)} r={TONES.r} />
        ))}
      </g>
      <g fill={hue(HUES.second)} fillOpacity={strength("second")}>
        {SONGS[setup.song].map((st, k) => (
          <rect
            key={k}
            x={placeX(2 * k + 1) - TONES.r}
            y={toneY(st + setup.shift_st) - TONES.r}
            width={2 * TONES.r}
            height={2 * TONES.r}
          />
        ))}
      </g>
      {now < 2 * BEATS && (
        <line
          x1={TONES.left + now * TONES.place}
          y1={8}
          x2={TONES.left + now * TONES.place}
          y2={TONES.height - 6}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

/** The scale in its own units: the axis from the songs on top of each other to an octave and a half up. */
const SCALE = { width: 360, height: 96, left: 22, right: 338, axis: 52, top: 32 };
/** The ranges' distance at the slider's two ends, semitones: every second song starts from the first one's lowest tone. */
const APART_ST = SHIFT_ST.map((shift) => shift - Math.max(...FIRST));
const TICKS_ST = [-5, 0, 5, 10];
const apartX = (st: number) =>
  SCALE.left + ((st - APART_ST[0]) / (APART_ST[1] - APART_ST[0])) * (SCALE.right - SCALE.left);

/** How far apart the ranges lie; the band is the middle half of Dowling's trials, the stroke in it their median. */
export function ApartView({ apartSt, marks }: { apartSt: number; marks: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.splittune.scale.${key}`);
  const [first, median, third] = NAMED_ST.map(apartX);
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.splittune.view_scale")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={first}
        y={SCALE.top}
        width={third - first}
        height={SCALE.axis - SCALE.top}
        fill={hue(2)}
        fillOpacity={0.35}
      />
      <line x1={median} y1={SCALE.top - 4} x2={median} y2={SCALE.axis} stroke={hue(2)} strokeWidth={3} />
      {/* A little longer than the slider goes, or the dot would hang off its end. */}
      <line x1={SCALE.left - 12} y1={SCALE.axis} x2={SCALE.right + 12} y2={SCALE.axis} stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={(first + third) / 2} y={20} textAnchor="middle">
          {name("dowling")}
        </text>
        {TICKS_ST.map((st) => (
          <g key={st}>
            <line x1={apartX(st)} y1={SCALE.axis} x2={apartX(st)} y2={SCALE.axis + 8} stroke="currentColor" />
            <text x={apartX(st)} y={SCALE.axis + 20} textAnchor="middle">
              {String(st).replace("-", "−")}
            </text>
          </g>
        ))}
        <text x={SCALE.left - 12} y={SCALE.height - 8}>
          {name("overlap")}
        </text>
        <text x={SCALE.right + 12} y={SCALE.height - 8} textAnchor="end">
          {name("apart")}
        </text>
      </g>
      {marks.map((st, k) => (
        <path
          key={k}
          d={`M${apartX(st) - 4},${SCALE.top + 2} l8,8 m0,-8 l-8,8`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      ))}
      <circle
        cx={apartX(apartSt)}
        cy={SCALE.axis}
        r={6}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}
