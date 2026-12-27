import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Shuffle } from "lucide-react";
import { Button, StaticLegend, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { StpetersburgRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stpetersburg";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BANK_HIGH,
  BANK_LOW,
  MOST_GAMES,
  STAKE_HIGH,
  STEPS,
  WEALTH_HIGH,
  WEALTH_LOW,
  bankValue,
  covers,
  price,
  run,
  type Run,
} from "./simulate/stpetersburg";
import { SIDE } from "./stage";
import { StpetersburgComputed, StpetersburgModel, StpetersburgTrick } from "./stpetersburg-sections";
import { GameView, MEAN_HUE, RULE_HUE, STAKE_HUE, WorthView } from "./stpetersburg-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing stands at one number of games before the next: eight such steps double the games. */
const STEP_S = 0.1;
/** The preview, in places of `STEPS`: it opens on 4096 games, stands a while at 131 072 (a million on every card of the overview
 *  would cost the browser too much) and begins again with other tosses. */
const PREVIEW = { from: 78, to: 118, rest: 25 } as const;

const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));
/** The number of games the clock goes on to from `games`: the next step, the last one at the end. */
const next = (games: number) => STEPS.find((step) => step > games) ?? MOST_GAMES;

/**
 * What is this game worth? (`experiments.stpetersburg`): a pot of two francs doubles with every tails and is paid out at heads.
 * The reader names a stake and plays one game or a million; then a bank with an end and one's own wealth show what is left of an
 * average without one. Everything from the browser port (`simulate/stpetersburg.ts`, held to the engine by `simulate.test.ts`).
 * No route. No money is played for.
 */
export function StpetersburgPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.stpetersburg;
  const [here, setHere] = useState<StpetersburgRequest | null>(null);
  const { running, setRunning } = useRunning({ initially: false });
  const setup = here ?? data ?? null;
  const seed = setup?.seed;
  const games = setup?.games;
  const series = useMemo(() => (seed === undefined || games === undefined ? null : run(seed, games)), [seed, games]);
  useCheckSetting("stpetersburg", (asked) => {
    if (!setup) return false;
    setRunning(false);
    setHere({
      ...setup,
      games: settingNumber(asked, "games", setup.games),
      stake: settingNumber(asked, "stake", setup.stake),
      bank: settingNumber(asked, "bank", setup.bank),
      wealth: settingNumber(asked, "wealth", setup.wealth),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="stpetersburg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stpetersburg.at.game")}</p>
          <p>{t("experiments.stpetersburg.at.question")}</p>
        </>
      }
      whatHappens={<StpetersburgModel />}
      computed={<StpetersburgComputed />}
      sweetSpot={series && setup ? <StpetersburgTrick series={series} games={setup.games} /> : null}
    >
      {!setup || !series ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GamesCard setup={setup} series={series} running={running} onRunning={setRunning} onSetup={setHere} />
          <WorthCard setup={setup} onSetup={setHere} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The games: the reader's stake, one game or many, and what they came to. */
function GamesCard({
  setup,
  series,
  running,
  onRunning,
  onSetup,
}: {
  setup: StpetersburgRequest;
  series: Run;
  running: boolean;
  onRunning: (running: boolean) => void;
  onSetup: (next: StpetersburgRequest) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.stpetersburg.play.${key}`, values);
  const over = setup.games >= MOST_GAMES;
  const waited = useRef(0);
  useFrameLoop(running && !over, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const games = next(setup.games);
    onSetup({ ...setup, games });
    if (games >= MOST_GAMES) onRunning(false);
  });
  /** To a number of games the reader chose: the clock stops there. */
  const go = (games: number) => {
    onRunning(false);
    onSetup({ ...setup, games });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={over} onClick={() => go(Math.min(MOST_GAMES, setup.games + 1))}>
            <Plus className="size-4" aria-hidden />
            {p("one")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={onRunning}
            started={setup.games > 1}
            disabled={over && !running}
          />
          <RestartButton onClick={() => onSetup({ ...setup, games: 1 })} onRunningChange={onRunning} />
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => {
              onRunning(false);
              onSetup({ ...setup, seed: (setup.seed + 1) >>> 0, games: 1 });
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <GameView seed={setup.seed} games={setup.games} series={series} stake={setup.stake} />
            <GamesLegend />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <GamesStatus setup={setup} series={series} running={running} />
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("stake")}
            unit={p("francs")}
            value={setup.stake}
            min={1}
            max={STAKE_HIGH}
            step={1}
            digits={0}
            onChange={(v) => onSetup({ ...setup, stake: whole(v, 1, STAKE_HIGH) })}
          />
          {/* Whoever is in this field stops the games, or the next step would write over what he types. */}
          <div onFocusCapture={() => onRunning(false)}>
            <SliderField
              label={p("games")}
              unit=""
              value={setup.games}
              min={1}
              max={MOST_GAMES}
              step={1}
              digits={0}
              log
              onChange={(v) => go(whole(v, 1, MOST_GAMES))}
            />
          </div>
          <GamesFigures setup={setup} series={series} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the three lines of the chart are. */
function GamesLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (key: string, colour: number, dash?: number) => ({
    key,
    label: t(`experiments.stpetersburg.legend.${key}`),
    color: hue(colour),
    marker: "stroke" as const,
    dash,
  });
  return <StaticLegend entries={[entry("mean", MEAN_HUE), entry("rule", RULE_HUE, 1), entry("stake", STAKE_HUE)]} />;
}

/** The line under the drawing: how the games stand against the stake; while they run it only says that they do, since the
 *  figures change too often for a screen reader. */
function GamesStatus({ setup, series, running }: { setup: StpetersburgRequest; series: Run; running: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const balance = series.total - setup.stake * setup.games;
  const key = running ? "running" : balance > 0 ? "won" : balance < 0 ? "lost" : "even";
  const values: Record<string, string> = {
    games: n(setup.games),
    mean: n(series.total / setup.games, 2),
    stake: n(setup.stake),
    balance: n(Math.abs(balance)),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.stpetersburg.play.status.${key}`, values)}
    </p>
  );
}

function GamesFigures({ setup, series }: { setup: StpetersburgRequest; series: Run }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.stpetersburg.figures.${key}`);
  const share = 100 * covers(setup.stake);
  return (
    <Figures
      tiles={[
        { key: "mean", label: f("mean"), value: series.total / setup.games, digits: 2 },
        { key: "largest", label: f("largest"), value: series.largest, digits: 0 },
        { key: "balance", label: f("balance"), value: series.total - setup.stake * setup.games, digits: 0 },
        { key: "covers", label: f("covers"), value: share, digits: share < 10 ? 2 : 1, unit: "%" },
      ]}
    />
  );
}

/** What is left of the endless average: a bank with an end, and Bernoulli's measure of one's own wealth. */
function WorthCard({ setup, onSetup }: { setup: StpetersburgRequest; onSetup: (next: StpetersburgRequest) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const q = (key: string, values?: Record<string, string>) => t(`experiments.stpetersburg.worth.${key}`, values);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const { bank, wealth } = setup;
  return (
    <WidgetCard title={q("title")} hint={q("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <WorthView bank={bank} wealth={wealth} />
            <StaticLegend
              entries={[
                { key: "bank", label: q("by_bank"), color: hue(MEAN_HUE), marker: "stroke" },
                { key: "wealth", label: q("by_wealth"), color: hue(RULE_HUE), marker: "stroke", dash: 1 },
              ]}
            />
            <figcaption className="text-center text-caption text-muted">{q("caption")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary">{q("says_bank", { value: n(bankValue(bank), 2) })}</p>
          <p className="text-sm font-medium text-primary">{q("says_wealth", { value: n(price(wealth), 2) })}</p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={q("bank")}
            unit={q("francs")}
            value={bank}
            min={BANK_LOW}
            max={BANK_HIGH}
            step={1}
            digits={0}
            log
            readoutClassName="w-56"
            onChange={(v) => onSetup({ ...setup, bank: whole(v, BANK_LOW, BANK_HIGH) })}
          />
          <SliderField
            label={q("wealth")}
            unit={q("francs")}
            value={wealth}
            min={WEALTH_LOW}
            max={WEALTH_HIGH}
            step={1}
            digits={0}
            log
            readoutClassName="w-56"
            onChange={(v) => onSetup({ ...setup, wealth: whole(v, WEALTH_LOW, WEALTH_HIGH) })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Games running on, then other tosses. */
export function StpetersburgPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stpetersburg;
  const [{ at, turn }, setPlace] = useState<{ at: number; turn: number }>({ at: PREVIEW.from, turn: 0 });
  const waited = useRef(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    setPlace(at >= PREVIEW.to + PREVIEW.rest ? { at: PREVIEW.from, turn: turn + 1 } : { at: at + 1, turn });
  });
  const seed = start ? (start.seed + turn) >>> 0 : undefined;
  const games = STEPS[Math.min(at, PREVIEW.to)];
  const series = useMemo(() => (seed === undefined ? null : run(seed, games)), [seed, games]);
  if (!start || !series || seed === undefined) return <PreviewPending />;
  return <GameView seed={seed} games={games} series={series} stake={start.stake} />;
}
