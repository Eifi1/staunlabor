import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EntangledRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EntangledComputed, EntangledModel, EntangledTrick } from "./entangled-sections";
import { CardsView, SceneView, ShareChart } from "./entangled-views";
import { CHECKS } from "./checks/entangled";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEADS,
  luck,
  MOST_DEG,
  MOST_ROUNDS,
  PLAN_WIN,
  roundAt,
  TAILS,
  tally,
  type EntangledFigures,
  type Game,
  type Tally,
} from "./simulate/entangled";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the game and the seed its rounds are drawn from. */
interface Setup {
  game: Game;
  seed: number;
}

/** The rounds played (its part of the next one too), the one the scene shows, and for how long. */
interface Clock {
  rounds: number;
  seen: number;
  since: number;
}

const START: Clock = { rounds: 0, seen: 0, since: 0 };
/** Rounds a second: two at first, then faster the more were played. */
const RATE = { first: 2, growth: 0.4 } as const;
/** The scene holds a round this long, so no card flickers however fast the rounds go. */
const HOLD_S = 0.45;
/** The preview's rounds a second, and how many before it begins again. */
const PREVIEW = { rate: 1.2, loop: 60 } as const;
/** The filters that win most, and the pair without noise. */
const BEST = { left_circle_deg: 0, left_star_deg: 45, right_circle_deg: 22.5, right_star_deg: -22.5 } as const;

const FILTERS = [
  { key: "left_circle", field: "left_circle_deg" },
  { key: "left_star", field: "left_star_deg" },
  { key: "right_circle", field: "right_circle_deg" },
  { key: "right_star", field: "right_star_deg" },
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: EntangledRequest): Setup {
  const { seed, ...game } = start;
  return { game, seed };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom({ game }: Setup, setting: CheckSetting, first: number): Setup {
  const n = (key: "purity" | (typeof FILTERS)[number]["field"]) => settingNumber(setting, key, game[key]);
  return {
    game: {
      partners: setting.partners === "pair" ? "pair" : "plan",
      plan: typeof setting.plan === "string" ? setting.plan : game.plan,
      left_circle_deg: n("left_circle_deg"),
      left_star_deg: n("left_star_deg"),
      right_circle_deg: n("right_circle_deg"),
      right_star_deg: n("right_star_deg"),
      purity: n("purity"),
    },
    seed: settingNumber(setting, "seed", first),
  };
}

/** The clock `dt` seconds on: more rounds, and the scene's round changed once it was held long enough. */
function ticked(clock: Clock, dt: number): Clock {
  const rounds = Math.min(MOST_ROUNDS, clock.rounds + dt * Math.max(RATE.first, RATE.growth * clock.rounds));
  const since = clock.since + dt;
  const next = Math.floor(rounds);
  if (next === clock.seen || (since < HOLD_S && clock.seen > 0)) return { ...clock, rounds, since };
  return { rounds, seen: next, since: 0 };
}

/**
 * Two coins that made no agreement (`experiments.entangled`): two partners who may not talk
 * win at most three rounds in four with any plan, and 85 in a hundred with a pair of entangled
 * particles, from the browser port (`simulate/entangled.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EntangledPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.entangled as EntangledRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="entangled"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.entangled.at.booths")}</p>
          <p>{t("experiments.entangled.at.plan")}</p>
          <p>{t("experiments.entangled.at.pair")}</p>
        </>
      }
      whatHappens={<EntangledModel />}
      computed={<EntangledComputed />}
      sweetSpot={<EntangledTrick />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EntangledPlay setup={setup} first={start.seed} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Round after round with an entangled pair, for the overview. */
export function EntangledPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.entangled as EntangledRequest | undefined;
  if (!start) return <PreviewPending />;
  const { game, seed } = startOf(start);
  return <EntangledPlay setup={{ game: { ...game, partners: "pair" }, seed }} first={seed} preview paused={paused} />;
}

/** What the reader is told: what this game wins in the long run, then the rounds so far. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  game: Game,
  shown: EntangledFigures,
  counted: Tally,
  locale: string,
) {
  const s = (key: string, values: Record<string, string>) => t(`experiments.entangled.play.status.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const win = n(100 * shown.win, 1);
  // Compared as printed, so "more than 75.0 %" never stands beside 75.0 %.
  const lead = Math.round(1000 * shown.win) - 1000 * PLAN_WIN;
  const long =
    game.partners === "plan"
      ? s(shown.win === PLAN_WIN ? "plan_best" : "plan_worst", {})
      : s(lead > 0 ? "pair_more" : lead < 0 ? "pair_less" : "pair_level", { win });
  const rounds = counted.running.length;
  if (rounds === 0) return long;
  const won = counted.running[rounds - 1];
  const so = s("count", { n: n(rounds), won: n(won), share: n((100 * won) / rounds, 1) });
  if (game.partners === "plan") return `${long} ${so}`;
  const chance = 100 * luck(won, rounds);
  return `${long} ${so} ${chance < 0.1 ? s("luck_small", {}) : s("luck", { luck: n(chance, 1) })}`;
}

/** Plan or pair, and with a pair the button that turns the filters to their best. */
function EntangledChoices({ game, onGame }: { game: Game; onGame: (next: Game) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.entangled.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("partners")}
        labelPlacement="above"
        size="sm"
        value={game.partners}
        onChange={(partners: Game["partners"]) => onGame({ ...game, partners })}
        options={[
          { value: "plan", label: p("with_plan") },
          { value: "pair", label: p("with_pair") },
        ]}
      />
      {game.partners === "pair" && (
        <Button variant="secondary" size="sm" onClick={() => onGame({ ...game, ...BEST })}>
          {p("best")}
        </Button>
      )}
    </div>
  );
}

/** The plan's four coins, or the pair's four filters and its noise. */
function GameControls({ game, onGame }: { game: Game; onGame: (next: Game) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.entangled.play.${key}`);
  if (game.partners === "plan") {
    const lay = (at: number, coin: string) =>
      onGame({ ...game, plan: `${game.plan.slice(0, at)}${coin}${game.plan.slice(at + 1)}` });
    return (
      <div className="grid grid-cols-2 gap-3">
        {FILTERS.map(({ key }, at) => (
          <ToggleGroup
            key={key}
            label={p(key)}
            labelPlacement="above"
            size="sm"
            value={game.plan[at]}
            onChange={(coin: string) => lay(at, coin)}
            options={[HEADS, TAILS].map((value) => ({ value, label: p(value === HEADS ? "heads" : "tails") }))}
          />
        ))}
      </div>
    );
  }
  return (
    <>
      {FILTERS.map(({ key, field }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="°"
          value={game[field]}
          min={-MOST_DEG}
          max={MOST_DEG}
          step={0.5}
          digits={1}
          marks={[BEST[field]]}
          hint={key === "left_circle" ? p("filter_hint") : undefined}
          onChange={(v) => onGame({ ...game, [field]: clamp(v, -MOST_DEG, MOST_DEG) })}
        />
      ))}
      <SliderField
        label={p("purity")}
        unit="%"
        value={100 * game.purity}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[71]}
        hint={p("purity_hint")}
        onChange={(v) => onGame({ ...game, purity: clamp(v / 100, 0, 1) })}
      />
    </>
  );
}

/** The game's settings, what the reader is told and the figures, in the column beside the views. */
function EntangledControls({
  game,
  onGame,
  shown,
  counted,
}: {
  game: Game;
  onGame: (next: Game) => void;
  shown: EntangledFigures;
  counted: Tally;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.entangled.play.${key}`);
  const rounds = counted.running.length;
  const share = (count: number) => (rounds ? (100 * count) / rounds : null);
  return (
    <>
      <GameControls game={game} onGame={onGame} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, game, shown, counted, locale)}
      </p>
      <Figures
        tiles={[
          { key: "win", label: p("win"), value: 100 * shown.win, digits: 1, unit: "%" },
          { key: "share", label: p("share"), value: share(counted.running[rounds - 1] ?? 0), digits: 1, unit: "%" },
          { key: "sum", label: p("sum"), value: shown.s, digits: 2 },
          {
            key: "tell",
            label: p("tell"),
            value: shown.tell,
            digits: 0,
            note: shown.tell === null ? p("never") : undefined,
          },
          { key: "left", label: p("left_heads"), value: share(counted.left_heads), digits: 1, unit: "%" },
          { key: "right", label: p("right_heads"), value: share(counted.right_heads), digits: 1, unit: "%" },
          { key: "signal", label: p("signal"), value: 100 * shown.signal, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function EntangledPlay({
  setup,
  first,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; first: number; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<Clock>(preview ? { ...START, rounds: 1 } : START);
  const { game, seed } = setup;
  const rounds = preview ? 1 + (Math.floor(clock.rounds) % PREVIEW.loop) : Math.floor(clock.rounds);
  const shown = useMemo(() => figures(game), [game]);
  const counted = useMemo(() => tally(game, seed, rounds), [game, seed, rounds]);
  // At rest the scene stands at the last round; while they run it holds one long enough to be read.
  const seen = running && !preview ? Math.min(clock.seen, rounds) : rounds;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ({ ...c, rounds: c.rounds + dt * PREVIEW.rate }));
      return;
    }
    const next = ticked(clock, dt);
    setClock(next);
    if (next.rounds >= MOST_ROUNDS) setRunning(false);
  });

  /** Another game: its count begins anew, with the same cards. */
  const change = (next: Setup) => {
    setClock(START);
    onSetup?.(next);
  };
  const play = (more: number) => {
    const to = Math.min(MOST_ROUNDS, rounds + more);
    setClock({ rounds: to, seen: to, since: 0 });
  };

  // A check case's "Set it up": its game, seed and rounds.
  useCheckSetting("entangled", (setting) => {
    if (preview || !onSetup) return false;
    setRunning(false);
    onSetup(setupFrom(setup, setting, first));
    const at = settingNumber(setting, "rounds", 0);
    setClock({ rounds: at, seen: at, since: 0 });
    return true;
  });

  const scene = (
    <SceneView
      game={game}
      round={seen > 0 ? roundAt(game, seed, seen - 1) : null}
      count={rounds}
      won={counted.running[rounds - 1] ?? 0}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.entangled.play.${key}`);
  const done = rounds >= MOST_ROUNDS;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={rounds > 0} disabled={done} />
          <Button variant="secondary" size="sm" disabled={done} aria-label={p("one")} onClick={() => play(1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button variant="secondary" size="sm" disabled={done} aria-label={p("hundred")} onClick={() => play(100)}>
            +{formatNumber(100, 0, locale)}
          </Button>
          <RestartButton
            labels={{ restart: p("again") }}
            onClick={() => change({ game, seed: seed >= 0xffffffff ? 0 : seed + 1 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <EntangledChoices game={game} onGame={(next) => change({ game: next, seed })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(game.partners === "plan" ? "caption_plan" : "caption_pair")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CardsView tally={counted} wins={shown.wins} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.entangled.cards.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart running={counted.running} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.entangled.share.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EntangledControls
            game={game}
            onGame={(next) => change({ game: next, seed })}
            shown={shown}
            counted={counted}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
