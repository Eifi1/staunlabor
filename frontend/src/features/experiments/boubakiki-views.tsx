/**
 * The drawings of the exhibit "Which one is Bouba?": `GameView`, `GuessingChart`, `LanguagesChart`, `CornersView`.
 *
 * The page (`boubakiki-page.tsx`) holds the survey's card, `boubakiki-game.tsx` the game's, `boubakiki-sections.tsx` the text below, and
 * this file the drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/boubakiki.ts`).
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ROUNDS, spread, type Language, type Round, type Setup } from "./simulate/boubakiki";
import { STAGE, VIEW_FRAME } from "./stage";

const SHAPE_HUE = 0;
const MATCH_HUE = 1;
const LIMIT_HUE = 3;

type Corners = Round["corners"];

/** The corners joined by straight lines. */
function spikyPath(corners: Corners, x: number, y: number, r: number): string {
  return `M${corners.map(([a, b]) => `${(x + r * a).toFixed(1)},${(y + r * b).toFixed(1)}`).join(" L")} Z`;
}

/** The same corners as the control points of a smooth closed curve: from the middle of one side to the middle of the next. */
function roundPath(corners: Corners, x: number, y: number, r: number): string {
  const at = (a: number, b: number) => `${(x + r * a).toFixed(1)},${(y + r * b).toFixed(1)}`;
  const middle = (i: number) => {
    const [a, b] = corners[i % corners.length];
    const [c, d] = corners[(i + 1) % corners.length];
    return at((a + c) / 2, (b + d) / 2);
  };
  return `M${middle(corners.length - 1)} ${corners.map(([a, b], i) => `Q${at(a, b)} ${middle(i)}`).join(" ")} Z`;
}

/** The game's drawing in its own units: the word, and under it the two shapes. */
const GAME = { width: 400, height: 240, word: 32, y: 142, left: 104, right: 296, r: 92 } as const;
/** The recap's: two rows of four, each a word over the shape chosen for it. */
const RECAP = { columns: 4, cell: 100, row: 120, word: 20, y: 70, r: 42 } as const;

/** One shape: round or spiky, both in the same colour, so that only the outline tells them apart. */
function Shape({ round, corners, x, y, r }: { round: boolean; corners: Corners; x: number; y: number; r: number }) {
  const hue = useChartHue();
  return (
    <path
      d={(round ? roundPath : spikyPath)(corners, x, y, r)}
      fill={hue(SHAPE_HUE)}
      fillOpacity={0.35}
      stroke={hue(SHAPE_HUE)}
      strokeWidth={2.5}
    />
  );
}

/** The game over: every word with the shape chosen for it, a full dot beside the ones that go with the word's sounds. */
function Recap({ rounds, lefts }: { rounds: readonly Round[]; lefts: readonly boolean[] }) {
  const hue = useChartHue();
  return rounds.map((round, i) => {
    const x = RECAP.cell * (i % RECAP.columns) + RECAP.cell / 2;
    const top = RECAP.row * Math.floor(i / RECAP.columns);
    const tookRound = lefts[i] === round.round_left;
    const expected = tookRound === round.sounds_round;
    return (
      <g key={round.word}>
        <text x={x} y={top + RECAP.word} fontSize={15} textAnchor="middle" className="fill-current">
          {round.word}
        </text>
        <Shape round={tookRound} corners={round.corners} x={x} y={top + RECAP.y} r={RECAP.r} />
        <circle
          cx={x}
          cy={top + RECAP.y}
          r={6}
          fill={expected ? hue(MATCH_HUE) : "var(--bg-surface-2)"}
          stroke={hue(MATCH_HUE)}
          strokeWidth={2}
        />
      </g>
    );
  });
}

/**
 * The game: a word and the two shapes to choose from, which a press on either half takes; once all rounds are played, the recap. `lefts`
 * are the choices so far, true for the left shape.
 */
export function GameView({
  rounds,
  lefts,
  onChoose,
}: {
  rounds: readonly Round[];
  lefts: readonly boolean[];
  onChoose?: (left: boolean) => void;
}) {
  const { t } = useTranslation();
  const over = lefts.length >= ROUNDS;
  const round = over ? null : rounds[lefts.length];
  const label = round ? (round.round_left ? "view_left" : "view_right") : "view_recap";
  const press = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (round) onChoose?.(event.clientX < box.left + box.width / 2);
  };
  return (
    <svg
      viewBox={`0 0 ${GAME.width} ${GAME.height}`}
      role="img"
      aria-label={t(`experiments.boubakiki.${label}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} ${round && onChoose ? "cursor-pointer" : ""}`}
      onClick={onChoose && press}
    >
      {round ? (
        <>
          <text
            x={GAME.width / 2}
            y={GAME.word}
            fontSize={26}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {round.word}
          </text>
          <Shape round={round.round_left} corners={round.corners} x={GAME.left} y={GAME.y} r={GAME.r} />
          <Shape round={!round.round_left} corners={round.corners} x={GAME.right} y={GAME.y} r={GAME.r} />
        </>
      ) : (
        <Recap rounds={rounds} lefts={lefts} />
      )}
    </svg>
  );
}

const CHART = { width: 380, height: 196, left: 16, right: 364, top: 34, base: 150, tick: 166, axis: 188 } as const;
/** Two numbers on the axis stand at least this far apart. */
const CLEAR = 24;

/**
 * How many guessing gets right: a bar for every number from none to all, as high as that number is frequent; full from the survey's own
 * number on, which together are the share the page names. The dashed line is where a result begins to be beyond guessing.
 */
export function GuessingChart({ setup, needed }: { setup: Setup; needed: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { people, matches, chance } = setup;
  const { left, right, top, base } = CHART;
  const shares = spread(people, chance);
  const most = Math.max(...shares);
  const pitch = (right - left) / (people + 1);
  const x = (count: number) => left + (count + 0.5) * pitch;
  const ends = [0, people].filter((count) => Math.abs(x(count) - x(matches)) > CLEAR);
  const limit = left + needed * pitch;
  // The words stand on the side of their line that has the room.
  const before = limit > (left + right) / 2;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.boubakiki.view_guessing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shares.map((share, count) => (
        <rect
          key={count}
          x={x(count) - 0.4 * pitch}
          y={base - ((base - top) * share) / most}
          width={0.8 * pitch}
          height={((base - top) * share) / most}
          fill={count >= matches ? hue(MATCH_HUE) : "currentColor"}
          fillOpacity={count >= matches ? 0.9 : 0.3}
        />
      ))}
      <path d={`M${left},${base} H${right}`} stroke="currentColor" />
      <path d={`M${x(matches)},${base + 1} l5,7 h-10 Z`} fill={hue(MATCH_HUE)} />
      {[...ends, matches].map((count) => (
        <text
          key={count}
          x={x(count)}
          y={CHART.tick + 4}
          fontSize={12}
          fontWeight={count === matches ? 700 : 400}
          textAnchor="middle"
          className="fill-current"
        >
          {count}
        </text>
      ))}
      {needed <= people && (
        <>
          <path d={`M${limit},${top - 12} V${base}`} stroke={hue(LIMIT_HUE)} strokeWidth={1.6} strokeDasharray="4 3" />
          <text
            x={limit + (before ? -5 : 5)}
            y={top - 8}
            fontSize={12}
            textAnchor={before ? "end" : "start"}
            className="fill-current"
          >
            {t("experiments.boubakiki.chart.beyond", { needed: String(needed) })}
          </text>
        </>
      )}
      <text x={(left + right) / 2} y={CHART.axis} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.boubakiki.chart.axis")}
      </text>
    </svg>
  );
}

const ROWS = { width: 380, left: 122, right: 318, top: 22, pitch: 15, figures: 374 } as const;

/** Each language's name in the reader's own, from the browser. */
export function languageNames(locale: string): (code: string) => string {
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return (code) => names.of(code) ?? code;
}

/**
 * The survey's 25 languages, the highest share first: a dot at the share that placed both words, and a grey bar as far as guessing
 * reaches with so many people. A dot beyond its bar is full, one within it hollow. At the right how many of how many.
 */
export function LanguagesChart({ languages, chosen }: { languages: readonly Language[]; chosen: string | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const name = languageNames(locale);
  const { left, right, top, pitch } = ROWS;
  const bottom = top + pitch * languages.length;
  const x = (share: number) => left + (right - left) * share;
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${bottom + 8}`}
      role="img"
      aria-label={t("experiments.boubakiki.view_languages")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <path d={`M${x(share)},${top - 4} V${bottom}`} stroke="currentColor" strokeOpacity={0.35} />
          <text x={x(share)} y={13} fontSize={11.5} textAnchor="middle" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
      {languages.map(({ code, people, matches, needed, share_pct }, i) => {
        const y = top + pitch * (i + 0.5);
        const beyond = matches >= needed;
        const weight = code === chosen ? 700 : 400;
        return (
          <g key={code}>
            <text x={left - 8} y={y + 4} fontSize={11.5} fontWeight={weight} textAnchor="end" className="fill-current">
              {name(code)}
            </text>
            <rect
              x={left}
              y={y - 4}
              width={x((needed - 1) / people) - left}
              height={8}
              className="fill-current"
              fillOpacity={0.22}
            />
            <circle
              cx={x(share_pct / 100)}
              cy={y}
              r={4.6}
              fill={beyond ? hue(MATCH_HUE) : "var(--bg-surface-2)"}
              stroke={hue(MATCH_HUE)}
              strokeWidth={1.8}
            />
            <text
              x={ROWS.figures}
              y={y + 4}
              fontSize={11.5}
              fontWeight={weight}
              textAnchor="end"
              className="fill-current"
            >
              {`${matches}/${people}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const CORNERS = { width: 320, height: 240, x: 160, y: 120, r: 108 } as const;

/** How the two shapes of a round are made: the same corners, joined by straight lines and drawn round by a curve. */
export function CornersView({ corners }: { corners: Corners }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, r } = CORNERS;
  return (
    <svg
      viewBox={`0 0 ${CORNERS.width} ${CORNERS.height}`}
      role="img"
      aria-label={t("experiments.boubakiki.view_corners")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={spikyPath(corners, x, y, r)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 3" />
      <path
        d={roundPath(corners, x, y, r)}
        fill={hue(SHAPE_HUE)}
        fillOpacity={0.3}
        stroke={hue(SHAPE_HUE)}
        strokeWidth={2.5}
      />
      {corners.map(([a, b], i) => (
        <circle key={i} cx={x + r * a} cy={y + r * b} r={3.2} className="fill-current" />
      ))}
    </svg>
  );
}
