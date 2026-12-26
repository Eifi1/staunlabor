/**
 * The drawings of the page of the missing piece: `TuneView`, `TrickView`.
 *
 * Apart from `missingpiece-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `missingpiece-sections.tsx` the text below it. Every chance drawn is the port's (`simulate/missingpiece.ts`).
 */

import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEAT_MS, heardPart } from "./missingpiece-beats";
import { choices, PITCHES, TUNES, type GapFigures, type Setup, type Tune } from "./simulate/missingpiece";
import { STAGE, VIEW_FRAME } from "./stage";

const TONE_HUE = 0;
const NOISE_HUE = 1;
const GUESS_HUE = 2;

/** The names of the twelve notes, C first, in the reader's language. */
export function useNoteName(): (pitch: number) => string {
  const { t } = useTranslation();
  const names = t("experiments.missingpiece.notes").split(" ");
  return (pitch) => names[pitch % 12];
}

/** The tune's frame: time across on the left, the chances on the right, and pitch up for both, a row a semitone. */
const TUNE = { width: 440, height: 352, left: 44, right: 316, bars: 330, top: 26, row: 12, widest: 24 } as const;
const FOOT = TUNE.top + PITCHES.length * TUNE.row;
/** The longest bar and the chance it stands for: none on the page is higher. */
const BAR = { long: 62, chance: 0.55 } as const;
/** The rows with a name at their left: the white keys, which leave room for it. */
const NAMED = [0, 2, 4, 5, 7, 9, 11];

/** The upper edge of a pitch's row. */
const rowY = (pitch: number) => TUNE.top + (PITCHES[PITCHES.length - 1] - pitch) * TUNE.row;

const columnOf = (tune: Tune) => Math.min(TUNE.widest, (TUNE.right - TUNE.left) / TUNES[tune].length);

/** The rows, every C's line a little stronger, and the names of the white keys. */
function Rows() {
  const noteName = useNoteName();
  return (
    <g fontSize={12} className="fill-current">
      {PITCHES.map((pitch) => (
        <Fragment key={pitch}>
          <line
            x1={TUNE.left}
            y1={rowY(pitch) + TUNE.row}
            x2={BAR.long + TUNE.bars}
            y2={rowY(pitch) + TUNE.row}
            stroke="currentColor"
            strokeOpacity={pitch % 12 === 0 ? 0.4 : 0.1}
          />
          {NAMED.includes(pitch % 12) && (
            <text x={TUNE.left - 6} y={rowY(pitch) + 10} textAnchor="end">
              {noteName(pitch)}
            </text>
          )}
        </Fragment>
      ))}
    </g>
  );
}

/** What stands in the hole: nothing, the noise or the model's guess, and the note that was cut out as a dashed frame. */
function Hole({ setup, guess, missing, x, wide }: HoleProps) {
  const hue = useChartHue();
  const noise = guess === null && setup.fill === "noise";
  return (
    <g data-testid={guess !== null ? "guess" : setup.fill}>
      <rect
        x={x}
        y={TUNE.top}
        width={wide}
        height={FOOT - TUNE.top}
        fill={noise ? hue(NOISE_HUE) : "none"}
        fillOpacity={0.4}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {guess !== null && (
        <rect x={x + 1.5} y={rowY(guess) + 1} width={wide - 3} height={TUNE.row - 2} rx={2} fill={hue(GUESS_HUE)} />
      )}
      <rect
        x={x + 1.5}
        y={rowY(missing) + 1}
        width={wide - 3}
        height={TUNE.row - 2}
        rx={2}
        fill="none"
        stroke={hue(TONE_HUE)}
        strokeWidth={1.8}
        strokeDasharray="3 2"
      />
    </g>
  );
}

interface HoleProps {
  setup: Setup;
  guess: number | null;
  missing: number;
  x: number;
  wide: number;
}

/** How likely every pitch is in the hole, as bars on the tune's own rows. */
function Chances({ shown }: { shown: GapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <g>
      <text x={TUNE.bars} y={TUNE.top - 9} fontSize={13} fontWeight={600} className="fill-current">
        {t("experiments.missingpiece.view.chance")}
      </text>
      {PITCHES.map((pitch, i) => {
        const chance = shown.chances[i];
        const long = (BAR.long * chance) / BAR.chance;
        return (
          <Fragment key={pitch}>
            <rect
              x={TUNE.bars}
              y={rowY(pitch) + 1.5}
              width={long}
              height={TUNE.row - 3}
              fill={hue(pitch === shown.guess ? GUESS_HUE : TONE_HUE)}
              fillOpacity={pitch === shown.guess ? 1 : 0.55}
            />
            {chance >= 0.01 && (
              <text x={TUNE.bars + long + 4} y={rowY(pitch) + 10} fontSize={12} className="fill-current">
                {t("experiments.missingpiece.view.percent", { value: formatNumber(100 * chance, 0, locale) })}
              </text>
            )}
          </Fragment>
        );
      })}
      <line x1={TUNE.bars} y1={TUNE.top} x2={TUNE.bars} y2={FOOT} stroke="currentColor" />
    </g>
  );
}

/**
 * The tune as blocks, pitch up and time to the right, the notes that are not heard pale; the hole; and at its right how likely
 * every pitch is in it. `clock` is where the sound stands, ms into the round; `guess` the note put into the hole, if one is.
 */
export function TuneView(props: { setup: Setup; shown: GapFigures; guess: number | null; clock: number }) {
  const { setup, shown, guess, clock } = props;
  const { t } = useTranslation();
  const hue = useChartHue();
  const { from, to } = heardPart(setup);
  const wide = columnOf(setup.tune);
  const x = (place: number) => TUNE.left + place * wide;
  const at = from + clock / BEAT_MS;
  return (
    <svg
      viewBox={`0 0 ${TUNE.width} ${TUNE.height}`}
      role="img"
      aria-label={t("experiments.missingpiece.view_tune")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Rows />
      {TUNES[setup.tune].map((pitch, place) =>
        place === setup.cut - 1 ? null : (
          <rect
            key={place}
            x={x(place) + 1.5}
            y={rowY(pitch) + 1}
            width={wide - 3}
            height={TUNE.row - 2}
            rx={2}
            fill={hue(TONE_HUE)}
            fillOpacity={place >= from && place <= to ? 1 : 0.2}
          />
        ),
      )}
      <Hole setup={setup} guess={guess} missing={shown.missing} x={x(setup.cut - 1)} wide={wide} />
      <text x={x(setup.cut - 0.5)} y={FOOT + 17} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.missingpiece.view.hole")}
      </text>
      {at <= to + 1 && (
        <line
          x1={x(at)}
          y1={TUNE.top}
          x2={x(at)}
          y2={FOOT}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeOpacity={0.8}
        />
      )}
      <Chances shown={shown} />
    </svg>
  );
}

/** The trick's frame: two tunes under one another, three bars each, the notes to choose from on a logarithmic scale. */
const TRICK = { width: 440, height: 262, left: 176, right: 396, tops: [30, 134], row: 22, base: 222 } as const;
const TRICK_TUNES = ["ode", "dice"] as const;
const TRICK_HEARD = ["none", "before", "both"] as const;
const TRICK_TICKS = [1, 10, 100, 1000] as const;

const trickX = (many: number) => TRICK.left + (Math.log10(many) / 3) * (TRICK.right - TRICK.left);

/** One tune's three bars. */
function TrickTune({ tune, top }: { tune: Tune; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const many = useMemo(() => choices(tune), [tune]);
  return (
    <g className="fill-current">
      <text x={12} y={top - 8} fontSize={14} fontWeight={600}>
        {t(`experiments.missingpiece.play.tunes.${tune}`)}
      </text>
      {TRICK_HEARD.map((heard, i) => (
        <Fragment key={heard}>
          <text x={TRICK.left - 8} y={top + i * TRICK.row + 13} fontSize={13.5} textAnchor="end">
            {t(`experiments.missingpiece.trick.${heard}`)}
          </text>
          <rect
            x={TRICK.left}
            y={top + i * TRICK.row + 1}
            width={trickX(many[i]) - TRICK.left}
            height={TRICK.row - 6}
            fill={hue(tune === "dice" ? NOISE_HUE : TONE_HUE)}
          />
          <text x={trickX(many[i]) + 5} y={top + i * TRICK.row + 13} fontSize={13.5} fontWeight={600}>
            {formatNumber(many[i], 0, locale)}
          </text>
        </Fragment>
      ))}
    </g>
  );
}

/** Among how many equally likely notes one would have to choose, on average over a tune's notes: the neighbours help in a tune
 *  and lead astray among notes drawn by lot. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.missingpiece.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {TRICK_TICKS.map((many) => (
        <Fragment key={many}>
          <line
            x1={trickX(many)}
            y1={TRICK.tops[0]}
            x2={trickX(many)}
            y2={TRICK.base - 14}
            stroke="currentColor"
            strokeOpacity={many === 1 ? 1 : 0.16}
          />
          <text x={trickX(many)} y={TRICK.base + 2} fontSize={13.5} textAnchor="middle" className="fill-current">
            {formatNumber(many, 0, locale)}
          </text>
        </Fragment>
      ))}
      <text
        x={(TRICK.left + TRICK.right) / 2}
        y={TRICK.base + 24}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.missingpiece.trick.axis")}
      </text>
      {TRICK_TUNES.map((tune, i) => (
        <TrickTune key={tune} tune={tune} top={TRICK.tops[i]} />
      ))}
    </svg>
  );
}
