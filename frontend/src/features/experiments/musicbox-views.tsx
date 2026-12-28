/**
 * The drawings of the page of the pins that are music: `DrumView`, the drum over its comb, and `PinGrid`, the drum unrolled, whose
 * places the reader presses.
 *
 * Apart from `musicbox-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `musicbox-sections.tsx` the text below it. Every number drawn is the port's (`simulate/musicbox.ts`).
 */

import { memo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { NOTES, SCALE, STEPS, type Box, type Comb } from "./simulate/musicbox";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drum lies across, seen from the front: its underside, `middle + radius`, is where the pins meet the teeth's tips. */
const DRUM = { left: 16, track: 41, middle: 76, radius: 64 };
const RIGHT = DRUM.left + DRUM.track * NOTES;
const TIPS = DRUM.middle + DRUM.radius + 3;
/** A millimetre of tooth, the lowest edge of the comb's back, and where the notes' names stand in it. */
const MM = 2.25;
const BACK = 238;
const NAMES = 230;
/** The widest a tooth is drawn, and the gap that is left between two. */
const TOOTH = { widest: 14, gap: 3 };
const VIEW = { width: 360, height: 246 };
/** A tooth's light falls to a twentieth, e⁻³, in the resting time. */
const FALLS = 3;

const share = (x: number) => x - Math.floor(x);

/** The middle of a note's tooth. */
const toothX = (note: number, tooth: number, many: number) => DRUM.left + DRUM.track * (note + (tooth + 0.5) / many);

/** The notes' names in the reader's language. */
function useNotes() {
  const { t } = useTranslation();
  return SCALE.map((_, note) => t(`experiments.musicbox.notes.n${note}`));
}

/** How bright a tooth is: by the time since its last pin passed, naught before the first one has. */
function glow(steps: readonly number[], turns: number, begun: number, box: Box): number {
  const since = Math.min(...steps.map((step) => share(turns - step / STEPS)));
  return since <= turns - begun ? Math.exp((-FALLS * since * box.turn_s) / box.rest_s) : 0;
}

/** The comb's back, its upper edge a stair: the longer a note's teeth, the lower it begins. */
function backPath(lengths: readonly number[]): string {
  const stairs = lengths.map((mm, note) => {
    const y = (TIPS + mm * MM).toFixed(1);
    return `L${DRUM.left + DRUM.track * note},${y} L${DRUM.left + DRUM.track * (note + 1)},${y}`;
  });
  return `M${DRUM.left},${BACK} ${stairs.join(" ")} L${RIGHT},${BACK} Z`;
}

/** A pin on the drum's front, `ahead` of a turn before it meets the comb; nothing while it is behind. */
function Pin({ x, ahead, caught, hue }: { x: number; ahead: number; caught: boolean; hue: string }) {
  if (ahead > 0.5) return null;
  const angle = 2 * Math.PI * ahead;
  return (
    <ellipse
      cx={x}
      cy={DRUM.middle + DRUM.radius * Math.cos(angle)}
      rx={3.2}
      ry={1.4 + 1.8 * Math.sin(angle)}
      fill={caught ? "var(--bg-surface-2)" : hue}
      stroke={hue}
      strokeWidth={1.6}
    />
  );
}

/** The drum with its pins, turning towards the reader, and the comb below it, each tooth lit while it rings. `turns` counts the
 *  drum's turns, from `begun` on. */
export function DrumView({
  box,
  pins,
  made,
  lengths,
  turns,
  begun,
}: {
  box: Box;
  pins: readonly number[];
  made: Comb;
  lengths: readonly number[];
  turns: number;
  begun: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const names = useNotes();
  const seam = share(-0.5 / STEPS - turns);
  const stepsOf = (note: number, tooth: number) =>
    pins.flatMap((pin, n) => (pin % NOTES === note && made.plucks[n] === tooth ? [Math.floor(pin / NOTES)] : []));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.musicbox.view_drum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={4} y={DRUM.middle - 5} width={VIEW.width - 8} height={10} rx={3} fill="currentColor" fillOpacity={0.5} />
      <rect
        x={DRUM.left}
        y={DRUM.middle - DRUM.radius}
        width={RIGHT - DRUM.left}
        height={2 * DRUM.radius}
        rx={4}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
      />
      <rect
        x={DRUM.left}
        y={DRUM.middle - DRUM.radius}
        width={RIGHT - DRUM.left}
        height={2 * DRUM.radius}
        rx={4}
        fill="currentColor"
        fillOpacity={0.12}
      />
      {seam < 0.5 && (
        <line
          x1={DRUM.left}
          x2={RIGHT}
          y1={DRUM.middle + DRUM.radius * Math.cos(2 * Math.PI * seam)}
          y2={DRUM.middle + DRUM.radius * Math.cos(2 * Math.PI * seam)}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="5 4"
        />
      )}
      {pins.map((pin, n) => {
        const note = pin % NOTES;
        return (
          <Pin
            key={pin}
            x={toothX(note, made.plucks[n], made.teeth[note])}
            ahead={share(Math.floor(pin / NOTES) / STEPS - turns)}
            caught={made.caught[n]}
            hue={hue(0)}
          />
        );
      })}
      {made.teeth.flatMap((many, note) =>
        Array.from({ length: many }, (_, tooth) => {
          const width = Math.min(TOOTH.widest, DRUM.track / many - TOOTH.gap);
          const steps = stepsOf(note, tooth);
          const place = {
            x: toothX(note, tooth, many) - width / 2,
            y: TIPS,
            width,
            height: lengths[note] * MM,
          };
          return (
            <g key={`${note}-${tooth}`} data-testid="tooth">
              <rect {...place} fill="currentColor" fillOpacity={0.3} />
              <rect
                {...place}
                fill={hue(1)}
                fillOpacity={steps.length > 0 ? glow(steps, turns, begun, box).toFixed(3) : 0}
                stroke="currentColor"
                strokeWidth={0.8}
              />
            </g>
          );
        }),
      )}
      <path d={backPath(lengths)} fill="currentColor" fillOpacity={0.18} stroke="currentColor" />
      {names.map((name, note) => (
        <text
          key={note}
          x={DRUM.left + DRUM.track * (note + 0.5)}
          y={NAMES}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {name}
        </text>
      ))}
    </svg>
  );
}

/** Where an arrow key leads from a place, round the drum and no farther than its ends. */
function moved(cell: number, key: string): number | null {
  const step = Math.floor(cell / NOTES);
  const note = cell % NOTES;
  switch (key) {
    case "ArrowUp":
      return ((step + STEPS - 1) % STEPS) * NOTES + note;
    case "ArrowDown":
      return ((step + 1) % STEPS) * NOTES + note;
    case "ArrowLeft":
      return note > 0 ? cell - 1 : null;
    case "ArrowRight":
      return note < NOTES - 1 ? cell + 1 : null;
    default:
      return null;
  }
}

/** The drum unrolled: a column for each note, a row for each of the 16 places, a pin or none in each. One stop for the Tab key, the
 *  arrow keys go from place to place. `now` is the row that is at the comb. */
export const PinGrid = memo(function PinGrid({
  pins,
  made,
  now,
  onPin,
}: {
  pins: readonly number[];
  made: Comb;
  now: number | null;
  onPin: (pin: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const names = useNotes();
  const grid = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState(0);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const to = moved(stop, event.key);
    if (to === null) return;
    event.preventDefault();
    setStop(to);
    grid.current?.querySelector<HTMLButtonElement>(`[data-pin="${to}"]`)?.focus();
  };
  return (
    <div
      ref={grid}
      role="group"
      aria-label={t("experiments.musicbox.play.grid")}
      onKeyDown={onKeyDown}
      className="mx-auto grid w-full max-w-sm grid-cols-[1.5rem_repeat(8,minmax(0,1fr))] gap-0.5 text-caption text-muted"
    >
      <span />
      {names.map((name, note) => (
        <span key={note} className="text-center" aria-hidden>
          {name}
        </span>
      ))}
      {Array.from({ length: STEPS }, (_, step) => [
        <span
          key={`row-${step}`}
          aria-hidden
          className={`self-center pr-1 text-right tabular-nums ${step === now ? "font-bold text-primary" : ""}`}
        >
          {step + 1}
        </span>,
        ...names.map((name, note) => {
          const pin = step * NOTES + note;
          const at = pins.indexOf(pin);
          return (
            <button
              key={pin}
              type="button"
              data-pin={pin}
              tabIndex={pin === stop ? 0 : -1}
              aria-pressed={at >= 0}
              aria-label={t("experiments.musicbox.play.place", { note: name, place: String(step + 1) })}
              onFocus={() => setStop(pin)}
              onClick={() => onPin(pin)}
              className={`flex h-6 items-center justify-center rounded-sm border bg-surface-2 ${
                step === now ? "border-current" : "border-subtle"
              }`}
            >
              {at >= 0 && (
                <span
                  className="size-3 rounded-full border-2"
                  style={{ borderColor: hue(0), background: made.caught[at] ? "transparent" : hue(0) }}
                />
              )}
            </button>
          );
        }),
      ])}
    </div>
  );
});
