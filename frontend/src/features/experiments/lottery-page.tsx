import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LotteryRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lottery";
import { ExhibitFrame } from "./exhibit-frame";
import { LotteryComputed, LotteryModel, LotteryTrick } from "./lottery-sections";
import { RanksTable, TicketView, type Slip } from "./lottery-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, DRAWS_A_YEAR, figures, fresh, MARKS, RANKS, type Play, type Tip } from "./simulate/lottery";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Draws a second: a week, a year, a hundred and ten thousand years of the game in one second. */
const SPEEDS = [2, DRAWS_A_YEAR, 100 * DRAWS_A_YEAR, 10_000 * DRAWS_A_YEAR] as const;
type Speed = (typeof SPEEDS)[number];
const SPEED_KEYS: Record<Speed, string> = {
  [SPEEDS[0]]: "week",
  [SPEEDS[1]]: "year",
  [SPEEDS[2]]: "century",
  [SPEEDS[3]]: "myriad",
};
/** At most this many draws between two frames, so that a slow device falls behind in years, not in frames. */
const MOST_A_FRAME = 25_000;
/** The rings on the slip move to a new draw about twice a second, however fast the years go by: no flicker. */
const LOOK_S = 0.45;
/** The most years a check case plays at once. */
const MOST_YEARS_AT_ONCE = 10_000;
const NO_HITS = RANKS.map(() => 0);

/** What the reader has marked: fewer than six numbers, or no lucky one, while choosing. */
interface Marks {
  numbers: readonly number[];
  lucky: number | null;
}

/** The game so far: the play, the draw that the slip shows, how long it has shown it, and the draws due. */
interface Game {
  play: Play | null;
  seen: Play | null;
  age: number;
  owed: number;
}
/** Before the first draw, which comes at once. */
const EMPTY: Game = { play: null, seen: null, age: LOOK_S, owed: 1 };

const newSeed = () => Math.floor(Math.random() * 2 ** 32);
const hasJackpot = (play: Play | null) => play !== null && play.hits[0] > 0;

/** The game `seconds` later. */
function step(was: Game, tip: Tip, seconds: number, speed: number): Game {
  const owed = was.owed + seconds * speed;
  const due = Math.min(Math.floor(owed), MOST_A_FRAME);
  const play = advance(tip, was.play ?? fresh(tip), due);
  const age = was.age + seconds;
  const look = hasJackpot(play) || (due > 0 && age >= LOOK_S);
  return { play, seen: look ? play : was.seen, age: look ? 0 : age, owed: Math.min(owed - due, 1) };
}

/** The game `draws` draws later, all at once. */
function jump(was: Game, tip: Tip, draws: number): Game {
  const play = advance(tip, was.play ?? fresh(tip), draws);
  return { play, seen: play, age: 0, owed: 0 };
}

const slipOf = (marks: Marks, seen: Play | null): Slip => ({
  ...marks,
  drawn: seen?.drawn ?? [],
  drawnLucky: seen?.drawn_lucky ?? 0,
});

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.lottery.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Six numbers and a lucky one (`experiments.lottery`): the reader's tip in the Swiss Lotto, played draw after draw from the
 * browser port (`simulate/lottery.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LotteryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lottery as LotteryRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lottery"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lottery.at.slip")}</p>
          <p>{t("experiments.lottery.at.guess")}</p>
          <p>{t("experiments.lottery.at.free")}</p>
        </>
      }
      whatHappens={<LotteryModel />}
      computed={<LotteryComputed />}
      sweetSpot={<LotteryTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LotteryPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slip and one draw after another, for the overview. */
export function LotteryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lottery as LotteryRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Tip } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [game, setGame] = useState(EMPTY);
  useFrameLoop(running, (dt) => setGame((was) => step(was, start, dt, SPEEDS[0])));
  return <TicketView slip={slipOf(start, game.seen)} />;
}

/** The marks a check case asks for, over the reader's. */
function marksFrom(was: Marks, setting: CheckSetting): Marks {
  const numbers = typeof setting.numbers === "string" ? setting.numbers.split(" ").map(Number) : was.numbers;
  return { numbers, lucky: settingNumber(setting, "lucky", was.lucky ?? 1) };
}

/** What the game came to so far. */
function LotteryTiles({ play }: { play: Play | null }) {
  const { p } = useWords();
  const shown = play && figures(play);
  return (
    <Figures
      tiles={[
        { key: "years", label: p("years_tile"), value: shown?.years, digits: shown && shown.years < 100 ? 1 : 0 },
        { key: "staked", label: p("staked_tile"), value: shown?.staked_chf, digits: 0, unit: "CHF" },
        { key: "won", label: p("won_tile"), value: shown?.won_chf, digits: 0, unit: "CHF" },
        { key: "expected", label: p("expected_tile"), value: shown?.expected_chf, digits: 0, unit: "CHF" },
        { key: "chance", label: p("chance_tile"), value: shown && 100 * shown.jackpot_chance, digits: 3, unit: "%" },
      ]}
    />
  );
}

/** The one line that says where the game stands. While it runs the line stays the same: a voice reading it would never end. */
function useStatus(marks: Marks, play: Play | null, running: boolean): string {
  const { p, n } = useWords();
  if (marks.numbers.length < MARKS || marks.lucky === null)
    return p("status.choose", {
      numbers: n(MARKS - marks.numbers.length, 0),
      lucky: n(marks.lucky === null ? 1 : 0, 0),
    });
  if (play === null) return p("status.guess");
  if (running) return p("status.running");
  const shown = figures(play);
  return p(hasJackpot(play) ? "status.jackpot" : "status.paused", {
    years: n(shown.years, shown.years < 100 ? 1 : 0),
    staked: n(shown.staked_chf, 0),
    won: n(shown.won_chf, 0),
  });
}

function LotteryPlay({ start }: { start: Tip }) {
  const { p } = useWords();
  // Nothing is drawn before the reader has marked a slip and guessed.
  const { running, setRunning } = useRunning({ initially: false });
  const [marks, setMarks] = useState<Marks>({ numbers: start.numbers, lucky: start.lucky });
  const [seed, setSeed] = useState(newSeed);
  const [game, setGame] = useState(EMPTY);
  const [speed, setSpeed] = useState<Speed>(SPEEDS[1]);
  const { numbers, lucky } = marks;
  const tip: Tip | null = numbers.length === MARKS && lucky !== null ? { numbers, lucky, seed } : null;
  const says = useStatus(marks, game.play, running);

  useFrameLoop(running, (dt) => {
    if (!tip) return;
    const next = step(game, tip, dt, speed);
    setGame(next);
    if (hasJackpot(next.play)) setRunning(false);
  });

  /** Other marks are another tip: its game begins at the first draw. */
  const mark = (next: Marks) => {
    setMarks(next);
    setGame(EMPTY);
    setRunning(false);
  };
  const restart = () => {
    setSeed(newSeed());
    setGame(EMPTY);
  };
  const run = (on: boolean) => {
    if (!on) {
      setRunning(false);
      setGame((was) => ({ ...was, seen: was.play }));
      return;
    }
    if (!tip) return;
    const again = hasJackpot(game.play);
    const now = again ? { ...tip, seed: newSeed() } : tip;
    const from = again ? EMPTY : game;
    if (again) setSeed(now.seed);
    // For a reader who asked for reduced motion one press is one second's draws, all at once.
    setGame(startsRunning() ? from : jump(from, now, speed));
    setRunning(startsRunning());
  };
  const toggleNumber = (number: number) => {
    if (numbers.includes(number)) mark({ ...marks, numbers: numbers.filter((n) => n !== number) });
    else if (numbers.length < MARKS) mark({ ...marks, numbers: [...numbers, number].sort((a, b) => a - b) });
  };
  /** A draw of its own fills the slip. */
  const quickPick = () => {
    const drawn = advance(start, { ...fresh(start), state: newSeed() }, 1);
    mark({ numbers: drawn.drawn, lucky: drawn.drawn_lucky });
  };

  // A check case's "Set it up": its marks, played for its years at once.
  useCheckSetting("lottery", (setting) => {
    const next = marksFrom(marks, setting);
    const asked = { numbers: next.numbers, lucky: next.lucky ?? 1, seed: settingNumber(setting, "seed", seed) };
    const years = Math.min(settingNumber(setting, "years", 0), MOST_YEARS_AT_ONCE);
    setMarks(next);
    setSeed(asked.seed);
    setRunning(false);
    setGame(jump(EMPTY, asked, Math.round(years * DRAWS_A_YEAR)));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={game.play !== null} disabled={!tip} onRunningChange={run} />
          <RestartButton
            disabled={!tip}
            onClick={restart}
            onRunningChange={(on) => setRunning(on && startsRunning())}
          />
          <IconAction icon={Dices} label={p("quick")} onClick={quickPick} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("speed")}
            labelOf={(s) => p(`speeds.${SPEED_KEYS[s]}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <TicketView
              slip={slipOf(marks, game.seen)}
              onNumber={toggleNumber}
              onLucky={(number) => mark({ ...marks, lucky: number === lucky ? null : number })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <RanksTable hits={game.play?.hits ?? NO_HITS} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => mark({ numbers: [1, 2, 3, 4, 5, 6], lucky: 1 })}>
              {p("row")}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => mark({ numbers: [], lucky: null })}>
              {p("clear")}
            </Button>
          </div>
          <LotteryTiles play={game.play} />
        </div>
      </div>
    </WidgetCard>
  );
}
