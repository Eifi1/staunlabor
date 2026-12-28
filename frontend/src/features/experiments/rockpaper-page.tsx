import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RockpaperRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rockpaper";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RockpaperComputed, RockpaperModel, RockpaperTrick } from "./rockpaper-sections";
import { GameView, LeadChart } from "./rockpaper-views";
import {
  figures,
  HABIT_PCT,
  ITEMS,
  leads,
  luck,
  playOn,
  reply,
  result,
  RESULTS,
  ROUNDS,
  type Game,
} from "./simulate/rockpaper";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NEW_GAME: Game = { you: [], computer: [] };
/** The rounds the stand-in plays at a press, and the longest game: as long as those of Wang's players. */
const AT_ONCE = 10;
const LONGEST = 300;
/** The preview: a stand-in of this habit, so many rounds so long each, s, begun in the middle, then a rest. */
const PREVIEW = { habit_pct: 60, rounds: 20, round_s: 1.4, begin: 12, rest_s: 3 };

const anySeed = () => Math.floor(Math.random() * 2 ** 32);

/**
 * Rock, paper, scissors against a reader of habits (`experiments.rockpaper`): the reader throws, the computer has chosen before and
 * notes what follows a win, a draw and a loss. All from the browser port (`simulate/rockpaper.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults; nothing of a game is stored or sent.
 */
export function RockpaperPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rockpaper as RockpaperRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="rockpaper"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rockpaper.at.game")}</p>
          <p>{t("experiments.rockpaper.at.try")}</p>
        </>
      }
      whatHappens={<RockpaperModel />}
      computed={<RockpaperComputed />}
      sweetSpot={<RockpaperTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RockpaperPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The stand-in against the computer, round by round, for the overview. */
export function RockpaperPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rockpaper as RockpaperRequest | undefined;
  return start ? <RockpaperLoop seed={start.seed} paused={paused} /> : <PreviewPending />;
}

function RockpaperLoop({ seed, paused = false }: { seed: number; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.begin * PREVIEW.round_s);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const whole = useMemo(() => playOn(NEW_GAME, { habit_pct: PREVIEW.habit_pct, seed }, PREVIEW.rounds), [seed]);
  const within = clock % (PREVIEW.rounds * PREVIEW.round_s + PREVIEW.rest_s);
  const rounds = Math.min(PREVIEW.rounds, 1 + Math.floor(within / PREVIEW.round_s));
  const game = useMemo(
    () => ({ you: whole.you.slice(0, rounds), computer: whole.computer.slice(0, rounds) }),
    [whole, rounds],
  );
  return <GameView game={game} />;
}

/** The last round and how the game stands, against what chance alone does. */
function useStatus(game: Game): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.rockpaper.play.status.${key}`, o);
  const rounds = game.you.length;
  if (rounds === 0) return s("start");
  const [you, computer] = [game.you[rounds - 1], game.computer[rounds - 1]];
  const lead = leads(game)[rounds];
  const far = Math.abs(lead) > luck(rounds) ? "beyond" : "within";
  const standing = lead === 0 ? "level" : `${lead > 0 ? "computer" : "you"}_${far}`;
  const says = [
    s("round", {
      round: formatNumber(rounds, 0, locale),
      you: t(`experiments.rockpaper.items.${ITEMS[you]}`),
      computer: t(`experiments.rockpaper.items.${ITEMS[computer]}`),
      result: s(RESULTS[result(you, computer)]),
    }),
    s(standing, { lead: formatNumber(Math.abs(lead), 0, locale) }),
  ];
  return (rounds >= LONGEST ? [...says, s("full")] : says).join(" ");
}

/** The stand-in: how strong its habit is, its next rounds, and how thirty rounds of it end on the average. */
function StandIn({
  habit,
  seed,
  full,
  onHabit,
  onPlay,
}: {
  habit: number;
  seed: number;
  full: boolean;
  onHabit: (habit: number) => void;
  onPlay: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rockpaper.play.${key}`);
  const often = useMemo(() => figures({ habit_pct: habit, seed }), [habit, seed]);
  return (
    <>
      <SliderField
        label={p("habit")}
        unit="%"
        value={habit}
        min={HABIT_PCT[0]}
        max={HABIT_PCT[1]}
        step={5}
        digits={0}
        hint={p("habit_hint")}
        onChange={(v) => onHabit(Math.round(Math.min(HABIT_PCT[1], Math.max(HABIT_PCT[0], v))))}
      />
      <Button size="sm" variant="secondary" disabled={full} onClick={onPlay}>
        {p("ten")}
      </Button>
      <Figures
        title={p("often")}
        tiles={[
          { key: "lead", label: p("lead_tile"), value: often.lead, digits: 1 },
          { key: "computer", label: p("computer_tile"), value: 100 * often.computer_ahead, digits: 0, unit: "%" },
          { key: "you", label: p("you_tile"), value: 100 * often.you_ahead, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function RockpaperPlay({ start }: { start: RockpaperRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rockpaper.play.${key}`);
  const [game, setGame] = useState<Game>(NEW_GAME);
  const [seed, setSeed] = useState(start.seed);
  const [habit, setHabit] = useState(start.habit_pct);
  const [open, setOpen] = useState(false);
  const says = useStatus(game);
  // Chosen here, before the reader's throw, from the rounds so far alone.
  const next = useMemo(() => reply(game.you, game.computer, seed), [game, seed]);
  const full = game.you.length >= LONGEST;

  const throwOne = (item: number) => setGame({ you: [...game.you, item], computer: [...game.computer, next] });
  const playTen = () => setGame(playOn(game, { habit_pct: habit, seed }, Math.min(AT_ONCE, LONGEST - game.you.length)));
  const restart = () => {
    setGame(NEW_GAME);
    setSeed(anySeed());
  };

  // A check case's "Set it up": thirty rounds of a stand-in with its habit.
  useCheckSetting("rockpaper", (setting) => {
    const setup = {
      habit_pct: settingNumber(setting, "habit_pct", start.habit_pct),
      seed: settingNumber(setting, "seed", start.seed),
    };
    setHabit(setup.habit_pct);
    setSeed(setup.seed);
    setGame(playOn(NEW_GAME, setup, ROUNDS));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {ITEMS.map((item, i) => (
            <Button key={item} size="sm" disabled={full} onClick={() => throwOne(i)}>
              {t(`experiments.rockpaper.items.${item}`)}
            </Button>
          ))}
          <RestartButton onClick={restart} disabled={game.you.length === 0} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <GameView game={game} next={open && !full ? next : undefined} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rockpaper.view.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <LeadChart game={game} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rockpaper.lead.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Switch label={p("open")} description={p("open_hint")} checked={open} onCheckedChange={setOpen} />
          <StandIn habit={habit} seed={start.seed} full={full} onHabit={setHabit} onPlay={playTen} />
        </div>
      </div>
    </WidgetCard>
  );
}
