import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Shuffle } from "lucide-react";
import { Button, StaticLegend, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ThreeflipsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/threeflips";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { MOST_GAMES, STEPS, TRIPLES, answer, duel, match, tosses, type Match } from "./simulate/threeflips";
import { SIDE } from "./stage";
import { ThreeflipsComputed, ThreeflipsModel, ThreeflipsTrick } from "./threeflips-sections";
import { EXPECTED_HUE, GameView, SECOND_HUE, useLetters, type Shown } from "./threeflips-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing stands at one number of games before the next: under three changes a second, so nothing flashes. */
const STEP_S = 0.4;
/** The preview, in places of `STEPS`: it opens on ten games, stands a while at some thousand and begins again with other tosses. */
const PREVIEW = { from: 7, to: 27, rest: 8 } as const;

/** The number of games the clock goes on to from `games`: the next step, the last one at the end. */
const next = (games: number) => STEPS.find((step) => step > games) ?? MOST_GAMES;

/** What stands on the page: the rows, the seed, the game being played and how many of its tosses are out, `null` for all. */
interface Play extends ThreeflipsRequest {
  out: number | null;
}

/** A game's tosses as far as they are out, and all the games that are over. */
function useTable(play: Play | null): { shown: Shown; score: Match | null } | null {
  const row = play ? tosses(play.seed, play.games, play.first, play.second) : "";
  const over = play !== null && (play.out === null || play.out >= row.length);
  const played = play ? play.games - (over ? 0 : 1) : 0;
  const { seed = 0, first = "", second = "" } = play ?? {};
  const score = useMemo(() => (played > 0 ? match(seed, played, first, second) : null), [seed, played, first, second]);
  if (!play) return null;
  return { shown: { first, second, game: play.games, row: over ? row : row.slice(0, play.out ?? 0), over }, score };
}

/**
 * Three coins against three (`experiments.threeflips`): the reader names three of heads and tails, the page answers with three
 * that come first more often, and the coin is tossed, one toss or a hundred thousand games. Everything from the browser port
 * (`simulate/threeflips.ts`, held to the engine by `simulate.test.ts`). No route. No money is played for.
 */
export function ThreeflipsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.threeflips;
  const [here, setHere] = useState<Play | null>(null);
  const { running, setRunning } = useRunning({ initially: false });
  const play = useMemo<Play | null>(() => here ?? (data ? { ...data, out: 0 } : null), [here, data]);
  const table = useTable(play);
  useCheckSetting("threeflips", (asked) => {
    if (!play) return false;
    const first = TRIPLES.find((row) => row === asked.first) ?? play.first;
    setRunning(false);
    setHere({
      seed: settingNumber(asked, "seed", play.seed),
      games: settingNumber(asked, "games", play.games),
      first,
      second: TRIPLES.find((row) => row === asked.second && row !== first) ?? answer(first),
      out: null,
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="threeflips"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.threeflips.at.game")}</p>
          <p>{t("experiments.threeflips.at.question")}</p>
        </>
      }
      whatHappens={play ? <ThreeflipsModel first={play.first} second={play.second} /> : null}
      computed={<ThreeflipsComputed />}
      sweetSpot={play ? <ThreeflipsTrick first={play.first} second={play.second} /> : null}
    >
      {!play || !table ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GameCard play={play} {...table} running={running} onRunning={setRunning} onPlay={setHere} />
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  play: Play;
  shown: Shown;
  score: Match | null;
  running: boolean;
  onRunning: (running: boolean) => void;
  onPlay: (next: Play) => void;
}

/** The game: the two rows, one toss more or very many games, and what they came to. */
function GameCard({ play, shown, score, running, onRunning, onPlay }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.threeflips.play.${key}`);
  const done = play.games >= MOST_GAMES && shown.over;
  const waited = useRef(0);
  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const games = shown.over ? next(play.games) : play.games;
    onPlay({ ...play, games, out: null });
    if (games >= MOST_GAMES) onRunning(false);
  });
  /** To what the reader chose: the clock stops there. */
  const go = (change: Partial<Play>) => {
    onRunning(false);
    onPlay({ ...play, ...change });
  };
  const tossOnce = () => {
    if (shown.over) return go({ games: play.games + 1, out: 1 });
    const out = shown.row.length + 1;
    const whole = tosses(play.seed, play.games, play.first, play.second).length;
    return go({ out: out >= whole ? null : out });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={done} onClick={tossOnce}>
            <Plus className="size-4" aria-hidden />
            {p("one")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={onRunning}
            started={play.games > 1 || shown.row.length > 0}
            disabled={done && !running}
          />
          <RestartButton onClick={() => onPlay({ ...play, games: 1, out: 0 })} onRunningChange={onRunning} />
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => go({ seed: (play.seed + 1) >>> 0, games: 1, out: 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <GameView shown={shown} score={score} />
            <ShareLegend />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <GameStatus shown={shown} score={score} running={running} />
        </div>
        <div className={SIDE.column}>
          <RowPicker
            label={p("first")}
            chosen={play.first}
            onChoose={(first) => go({ first, second: answer(first) })}
          />
          <RowPicker
            label={p("second")}
            chosen={play.second}
            taken={play.first}
            onChoose={(second) => go({ second })}
          />
          {/* The run counts the games up: it stops as soon as the reader goes to the field, or a typed number is written over. */}
          <div onFocusCapture={() => onRunning(false)}>
            <SliderField
              label={p("games")}
              unit=""
              value={play.games}
              min={1}
              max={MOST_GAMES}
              step={1}
              digits={0}
              log
              onChange={(v) => go({ games: Math.min(MOST_GAMES, Math.max(1, Math.round(v))), out: null })}
            />
          </div>
          <GameFigures play={play} score={score} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The eight rows to name one from; the one the other player has `taken` cannot be named again. */
function RowPicker({
  label,
  chosen,
  taken,
  onChoose,
}: {
  label: string;
  chosen: string;
  taken?: string;
  onChoose: (row: string) => void;
}) {
  const letters = useLetters();
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1 text-sm">{label}</p>
      <div className="grid grid-cols-4 gap-2">
        {TRIPLES.map((row) => (
          <Button
            key={row}
            size="sm"
            variant={row === chosen ? "default" : "secondary"}
            aria-label={`${label}: ${letters(row)}`}
            aria-pressed={row === chosen}
            disabled={row === taken}
            onClick={() => onChoose(row)}
          >
            {letters(row)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** What the two lines of the chart are. */
function ShareLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const label = (key: string) => t(`experiments.threeflips.legend.${key}`);
  return (
    <StaticLegend
      entries={[
        { key: "won", label: label("won"), color: hue(SECOND_HUE), marker: "stroke" },
        { key: "expected", label: label("expected"), color: hue(EXPECTED_HUE), marker: "stroke", dash: 1 },
      ]}
    />
  );
}

/** The line under the drawing: how the game stands; while the games run it only says that they do, since the figures change too
 *  often for a screen reader. */
function GameStatus({ shown, score, running }: { shown: Shown; score: Match | null; running: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const letters = useLetters();
  const n = (value: number) => formatNumber(value, 0, locale);
  const { first, second, game, row, over } = shown;
  const won = row.endsWith(second);
  const key = running ? "running" : over ? (won ? "second" : "first") : row === "" ? "start" : "open";
  const values: Record<string, string> = {
    game: n(game),
    toss: n(row.length),
    row: letters(won ? second : first),
    you: n(game - (score?.won ?? 0)),
    other: n(score?.won ?? 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.threeflips.play.status.${key}`, values)}
    </p>
  );
}

function GameFigures({ play, score }: { play: Play; score: Match | null }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.threeflips.figures.${key}`);
  const says = duel(play.first, play.second);
  const played = score ? score.trail[score.trail.length - 1][0] : 0;
  return (
    <Figures
      tiles={[
        { key: "won", label: f("won"), value: score ? (100 * score.won) / played : null, digits: 1, unit: "%" },
        { key: "chance", label: f("chance"), value: 100 * says.chance, digits: 1, unit: "%" },
        { key: "drawn", label: f("drawn"), value: score ? score.tosses / played : null, digits: 2 },
        { key: "length", label: f("length"), value: says.length, digits: 2 },
        { key: "wait_first", label: f("wait_first"), value: says.wait_first, digits: 0 },
        { key: "wait_second", label: f("wait_second"), value: says.wait_second, digits: 0 },
      ]}
    />
  );
}

/** Games running on, then other tosses. */
export function ThreeflipsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.threeflips;
  const [{ at, turn }, setPlace] = useState<{ at: number; turn: number }>({ at: PREVIEW.from, turn: 0 });
  const waited = useRef(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    setPlace(at >= PREVIEW.to + PREVIEW.rest ? { at: PREVIEW.from, turn: turn + 1 } : { at: at + 1, turn });
  });
  const games = STEPS[Math.min(at, PREVIEW.to)];
  const table = useTable(start ? { ...start, seed: (start.seed + turn) >>> 0, games, out: null } : null);
  return table ? <GameView {...table} /> : <PreviewPending />;
}
