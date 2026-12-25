import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RuinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ruin";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RuinAtTheExhibit, RuinComputed, RuinModel, RuinTrick } from "./ruin-sections";
import { ChanceChart, GameView } from "./ruin-views";
import {
  COINS,
  MOST_CHIPS,
  STAKES,
  START_SEED,
  begin,
  ended,
  figures,
  toss,
  type Coin,
  type RuinFigures,
  type Run,
  type Stake,
  type Table,
} from "./simulate/ruin";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The games as far as they are played: the run, the chips after each round of this game, and what the clock owes. */
interface Play {
  key: string;
  seed: number;
  run: Run;
  way: number[];
  /** The part of a round the clock owes, and how long an ended game still stands, s. */
  carry: number;
  rest: number;
}

const COIN_NAMES = Object.keys(COINS) as Coin[];
/** How fast the rounds are played, rounds a second. */
const SPEEDS = [5, 50, 500] as const;
type Speed = (typeof SPEEDS)[number];
/** How long an ended game stands before the next begins, s. */
const REST_S = 0.8;
/** The games the button plays at once. */
const MORE = 100;
/** The preview: rounds a second, and the games already played as it starts. */
const PREVIEW = { rate: 60, games: 43 } as const;

const clampChips = (v: number) => Math.min(MOST_CHIPS, Math.max(1, Math.round(v)));
const keyOf = (table: Table) => `${table.mine}|${table.other}|${table.coin}|${table.stake}`;
const isCoin = (v: unknown): v is Coin => typeof v === "string" && Object.hasOwn(COINS, v);
const isStake = (v: unknown): v is Stake => STAKES.some((stake) => stake === v);

/** Per cent with digits enough that a small chance does not read as naught. */
const digitsOf = (percent: number) =>
  percent >= 1 || percent === 0 ? 1 : Math.min(7, Math.ceil(-Math.log10(percent)) + 1);
/** Chips and rounds: whole from a hundred on, a tenth from ten, else a hundredth. */
const countDigits = (count: number) => (count >= 100 ? 0 : count >= 10 ? 1 : 2);

/** The first game before its first round. */
function fresh(table: Table, seed: number): Play {
  return { key: keyOf(table), seed, run: begin(table, seed), way: [table.mine], carry: 0, rest: 0 };
}

/** At most `rounds` more rounds, stopping where a game ends; it then stands a moment. */
function advance(play: Play, table: Table, rounds: number): Play {
  let run = play.run;
  let way = rounds > 0 ? play.way.slice() : play.way;
  for (let i = 0; i < rounds; i++) {
    if (ended(table, run)) way = [table.mine];
    run = toss(table, run);
    way.push(run.chips);
    if (ended(table, run)) return { ...play, run, way, carry: 0, rest: REST_S };
  }
  return { ...play, run, way };
}

/** Rounds until `more` further games have ended, the last one's way kept. */
function playGames(play: Play, table: Table, more: number): Play {
  let run = play.run;
  let way = play.way.slice();
  const until = run.games + more;
  while (run.games < until) {
    if (ended(table, run)) way = [table.mine];
    run = toss(table, run);
    way.push(run.chips);
  }
  return { ...play, run, way, carry: 0, rest: REST_S };
}

/** The setting a check case asks for, over the reader's. */
function tableFrom(current: Table, setting: CheckSetting): Table {
  return {
    mine: clampChips(settingNumber(setting, "mine", current.mine)),
    other: clampChips(settingNumber(setting, "other", current.other)),
    coin: isCoin(setting.coin) ? setting.coin : current.coin,
    stake: isStake(setting.stake) ? setting.stake : current.stake,
  };
}

/**
 * Whoever has less is likelier to lose (`experiments.ruin`): two purses, a coin
 * or a roulette wheel's red, one chip a round or everything, until a purse is
 * empty; from the browser port (`simulate/ruin.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RuinPage() {
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ruin as RuinRequest | undefined) ?? null;
  const [chosen, setTable] = useState<Table | null>(null);
  const table = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ruin"
      checks={CHECKS}
      atTheExhibit={<RuinAtTheExhibit />}
      whatHappens={<RuinModel />}
      computed={<RuinComputed />}
      sweetSpot={<RuinTrick />}
    >
      {defaults.isPending || !table ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RuinPlay table={table} onTable={setTable} />
      )}
    </ExhibitFrame>
  );
}

/** The page's game going on, some games already counted, for the overview. */
export function RuinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ruin as RuinRequest | undefined;
  return start ? <RuinPlay table={start} preview paused={paused} /> : <PreviewPending />;
}

/** The coin, the stake and the speed, above the views. */
function RuinChoices({
  table,
  onTable,
  speed,
  onSpeed,
}: {
  table: Table;
  onTable: (next: Table) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.ruin.play.${key}`, o);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup<Coin>
        label={p("coin")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={table.coin}
        onChange={(coin) => onTable({ ...table, coin })}
        options={COIN_NAMES.map((coin) => ({ value: coin, label: p(`coins.${coin}`) }))}
      />
      <ToggleGroup<Stake>
        label={p("stake")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={table.stake}
        onChange={(stake) => onTable({ ...table, stake })}
        options={STAKES.map((stake) => ({ value: stake, label: p(`stakes.${stake}`) }))}
      />
      <SpeedToggle
        speeds={SPEEDS}
        value={speed}
        onChange={onSpeed}
        label={p("speed")}
        labelOf={(v) => p("per_s", { n: String(v) })}
      />
    </div>
  );
}

/** What the setting comes to, in a sentence: the chance, and with a zero what it costs. */
function RuinVerdict({ table, shown }: { table: Table; shown: RuinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (v: number) => formatNumber(100 * v, digitsOf(100 * v), locale);
  const count = (v: number) => formatNumber(v, countDigits(v), locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.ruin.play.status.${table.coin === "fair" ? "fair" : "unfair"}`, {
        coin: t(`experiments.ruin.play.coins.${table.coin}`),
        chance: percent(shown.chance),
        fair: percent(shown.share),
        staked: count(shown.staked),
        lost: count(shown.lost),
      })}
    </p>
  );
}

/** How the games played so far came out; not a status, since it changes with every game. */
function RuinTally({ run }: { run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (run.games === 0) return <p className="text-sm">{t("experiments.ruin.play.tally_none")}</p>;
  const mean = run.played / run.games;
  return (
    <p className="text-sm">
      {t("experiments.ruin.play.tally", {
        games: n(run.games),
        won: n(run.won),
        share: n((100 * run.won) / run.games, 1),
        rounds: n(mean, countDigits(mean)),
      })}
    </p>
  );
}

/** Both purses, the verdict, the games so far and the figures, in the column beside the views. */
function RuinControls({ table, onTable, run }: { table: Table; onTable: (next: Table) => void; run: Run }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ruin.play.${key}`);
  const shown = figures(table);
  const chance = 100 * shown.chance;
  const chips = (key: string, value: number) => ({ key, label: p(key), value, digits: countDigits(value) });
  return (
    <>
      <SliderField
        label={p("mine")}
        unit={p("chips")}
        value={table.mine}
        min={1}
        max={MOST_CHIPS}
        step={1}
        digits={0}
        onChange={(v) => onTable({ ...table, mine: clampChips(v) })}
      />
      <SliderField
        label={p("other")}
        unit={p("chips")}
        value={table.other}
        min={1}
        max={MOST_CHIPS}
        step={1}
        digits={0}
        onChange={(v) => onTable({ ...table, other: clampChips(v) })}
      />
      <RuinVerdict table={table} shown={shown} />
      <RuinTally run={run} />
      <Figures
        tiles={[
          { key: "chance", label: p("chance"), value: chance, digits: digitsOf(chance), unit: "%" },
          { key: "share", label: p("share"), value: 100 * shown.share, digits: 1, unit: "%" },
          {
            key: "ceiling",
            label: p("ceiling"),
            value: shown.ceiling === null ? null : 100 * shown.ceiling,
            digits: digitsOf(100 * (shown.ceiling ?? 0)),
            unit: "%",
            held: table.coin === "fair" || shown.ceiling === null,
          },
          chips("rounds", shown.rounds),
          chips("staked", shown.staked),
          chips("lost", shown.lost),
          chips("kept", shown.kept),
        ]}
      />
    </>
  );
}

function RuinPlay({
  table,
  onTable,
  preview = false,
  paused = false,
}: { table: Table; onTable?: (next: Table) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(50);
  const [kept, setPlay] = useState<Play>(() => {
    const first = fresh(table, START_SEED);
    return preview ? playGames(first, table, PREVIEW.games) : first;
  });
  // Games played at another setting are the new setting's fresh ones.
  const play = kept.key === keyOf(table) ? kept : fresh(table, kept.seed);

  useFrameLoop(running, (dt) => {
    if (play.rest > dt) {
      setPlay({ ...play, rest: play.rest - dt });
      return;
    }
    const carry = play.carry + dt * (preview ? PREVIEW.rate : speed);
    const rounds = Math.floor(carry);
    setPlay(advance({ ...play, rest: 0, carry: carry - rounds }, table, rounds));
  });

  /** Any change: the games start again for the new setting. */
  const change = (next: Table) => {
    onTable?.(next);
    setPlay(fresh(next, play.seed));
  };

  // A check case's "Set it up": both purses, the coin and the stake, the games from the first.
  useCheckSetting("ruin", (setting) => {
    if (preview || !onTable) return false;
    const next = tableFrom(table, setting);
    onTable(next);
    setPlay(fresh(next, START_SEED));
    setRunning(startsRunning());
    return true;
  });

  const scene = <GameView table={table} run={play.run} way={play.way} />;
  if (preview || !onTable) return scene;

  const p = (key: string) => t(`experiments.ruin.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={play.run.rounds > 0 || play.run.games > 0}
          />
          <RestartButton onClick={() => setPlay(fresh(table, play.seed + 1))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("more")}
            title={p("more")}
            onClick={() => setPlay(playGames(play, table, MORE))}
          >
            {`+${MORE}`}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <RuinChoices table={table} onTable={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ChanceChart table={table} run={play.run} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ruin.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RuinControls table={table} onTable={change} run={play.run} />
        </div>
      </div>
    </WidgetCard>
  );
}
