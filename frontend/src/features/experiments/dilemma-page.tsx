import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  CheckboxGroup,
  Select,
  StaticLegend,
  ToggleGroup,
  seriesLegendEntries,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { DilemmaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { AXELROD, DilemmaComputed, DilemmaModel, DilemmaTrick } from "./dilemma-sections";
import { GameStrip, STRATEGY_HUE, TableView } from "./dilemma-views";
import { CHECKS } from "./checks/dilemma";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DUEL_ROUNDS,
  MOST_W,
  STRATEGIES,
  duel,
  ecology,
  figures,
  game,
  generosity,
  type Game,
  type Move,
  type Payoffs,
  type Strategy,
} from "./simulate/dilemma";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the strategy across the table, a move's chance to go
 *  wrong, the chance of another round, the temptation, the generations followed, the
 *  strategies taking part and the game's seed. */
interface Setup {
  opponent: Strategy;
  mistake: number;
  w: number;
  temptation: number;
  generations: number;
  names: Strategy[];
  seed: number;
}

/** From this many rounds, or a game's end, the round robin and the population are out:
 *  enough rounds for the reader's own game to have said something first. */
const HELD_UNTIL = 10;
/** The sliders' ends: a move's mistakes in %, the rounds on average, the temptation. */
const MISTAKE_PCT = { lowest: 0, highest: 25 } as const;
const ROUNDS = { lowest: 1, highest: 10_000 } as const;
const TEMPTATION = { lowest: 3.1, highest: 5.9 } as const;
const GENERATIONS = [50, 200, 1000] as const;
/** The preview: tit for tat against random with a mistake in twenty, a round every
 *  0.45 s, the strip full after 16, two rounds' rest, then the next seed's game. */
const PREVIEW = { round: 0.45, loop: DUEL_ROUNDS + 2, eps: 0.05 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isStrategy = (v: unknown): v is Strategy => (STRATEGIES as readonly unknown[]).includes(v);
/** The rounds a game lasts on average, `1/(1 − w)`, and `w` back from them. */
const meanRounds = (w: number) => 1 / (1 - w);
const goOnFor = (rounds: number) => clamp(1 - 1 / Math.max(1, rounds), 0, MOST_W);
/** Axelrod's payoffs with the reader's temptation, the same object while the temptation is. */
const usePayoffs = (temptation: number): Payoffs => useMemo(() => ({ ...AXELROD, temptation }), [temptation]);

function startOf(start: DilemmaRequest): Setup {
  return { ...start, names: [...STRATEGIES] };
}

/** The setup a check case asks for, over the reader's: every strategy taking part. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    ...current,
    opponent: isStrategy(setting.opponent) ? setting.opponent : current.opponent,
    mistake: n("mistake", current.mistake),
    w: n("w", current.w),
    temptation: n("temptation", current.temptation),
    generations: Math.round(n("generations", current.generations)),
    names: [...STRATEGIES],
  };
}

/**
 * The prisoner's dilemma (`experiments.dilemma`): the reader's game against a
 * strategy, the round robin of seven and their population over generations, all
 * from the browser port (`simulate/dilemma.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DilemmaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dilemma as DilemmaRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const [moves, setMoves] = useState<Move[]>([]);
  const held = useHeld();
  const setup = chosen ?? (start ? startOf(start) : null);
  /** Any change to the game starts a new one; the population's own settings do not. */
  const change = (next: Setup) => {
    if (setup && (["opponent", "mistake", "w", "temptation"] as const).some((k) => next[k] !== setup[k])) setMoves([]);
    setChosen(next);
  };
  // A check case's "Set it up": an answer asked for, so the held one comes out with it.
  useCheckSetting("dilemma", (setting) => {
    if (!setup) return false;
    change(setupFrom(setup, setting));
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="dilemma"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dilemma.at.game")}</p>
          <p>{t("experiments.dilemma.at.dilemma")}</p>
          <p>{t("experiments.dilemma.at.repeated")}</p>
        </>
      }
      whatHappens={<DilemmaModel />}
      computed={<DilemmaComputed />}
      sweetSpot={<DilemmaTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PlayCard
            setup={setup}
            onSetup={change}
            moves={moves}
            onMove={(move, played) => {
              const next = [...moves, move];
              setMoves(next);
              if (next.length >= HELD_UNTIL || played.over) held.show();
            }}
            onNew={() => {
              setChosen({ ...setup, seed: (setup.seed + 1) >>> 0 });
              setMoves([]);
            }}
          />
          <TourCard setup={setup} onSetup={change} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Tit for tat against random, a round every 0.45 s, for the overview. */
export function DilemmaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dilemma as DilemmaRequest | undefined;
  return start ? <PreviewPlay seed={start.seed} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ seed, paused }: { seed: number; paused: boolean }) {
  const { t } = useTranslation();
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const step = Math.floor(time / PREVIEW.round);
  const loop = Math.floor(step / PREVIEW.loop);
  const shown = Math.min(DUEL_ROUNDS, step % PREVIEW.loop);
  const rounds = useMemo(
    () => duel("tft", "random", DUEL_ROUNDS, AXELROD, PREVIEW.eps, (seed + loop) >>> 0),
    [seed, loop],
  );
  return (
    <GameStrip
      rounds={rounds.slice(0, shown)}
      names={[t("experiments.dilemma.code.tft"), t("experiments.dilemma.code.random")]}
      label={t("experiments.dilemma.view_game")}
    />
  );
}

/** What the status line says: the score so far, a slip in the last round, the game's end. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, played: Game, locale: string): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.dilemma.play.status.${key}`, o);
  const n = played.rounds.length;
  if (n === 0) return s("start");
  const values = {
    n: formatNumber(n, 0, locale),
    you: formatNumber(played.mine, 0, locale),
    them: formatNumber(played.theirs, 0, locale),
  };
  const last = played.rounds[n - 1];
  const slips = [
    last.meant !== last.mine ? s("slip_mine") : "",
    last.their_meant !== last.theirs ? s("slip_theirs") : "",
  ];
  const score = s(played.over ? "over" : "played", values);
  return [score, ...slips.filter(Boolean)].join(" ");
}

/** The reader's game: the strategy across the table, the strip of rounds, the mistakes and the
 *  game's length, the figures. */
function PlayCard({
  setup,
  onSetup,
  moves,
  onMove,
  onNew,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  moves: Move[];
  onMove: (move: Move, played: Game) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dilemma.play.${key}`, o);
  const payoffs = usePayoffs(setup.temptation);
  const { opponent, mistake, w, seed } = setup;
  const played = useMemo(
    () => game(opponent, moves, payoffs, mistake, w, seed),
    [opponent, moves, payoffs, mistake, w, seed],
  );
  const n = played.rounds.length;
  const press = (move: Move) => {
    const next = game(setup.opponent, [...moves, move], payoffs, setup.mistake, setup.w, setup.seed);
    onMove(move, next);
  };
  const about =
    setup.opponent === "gtft"
      ? t("experiments.dilemma.about.gtft", { g: formatNumber(100 * generosity(payoffs), 0, locale) })
      : t(`experiments.dilemma.about.${setup.opponent}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={played.over} onClick={() => press("C")}>
            {p("cooperate")}
          </Button>
          <Button size="sm" variant="secondary" disabled={played.over} onClick={() => press("D")}>
            {p("defect")}
          </Button>
          <RestartButton labels={{ restart: p("new") }} onClick={onNew} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <Select
            label={p("opponent")}
            value={setup.opponent}
            onChange={(e) => isStrategy(e.target.value) && onSetup({ ...setup, opponent: e.target.value })}
          >
            {STRATEGIES.map((s) => (
              <option key={s} value={s}>
                {t(`experiments.dilemma.strategy.${s}`)}
              </option>
            ))}
          </Select>
          <p className="text-sm text-secondary">{about}</p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <GameStrip
              rounds={played.rounds}
              names={[p("you"), t(`experiments.dilemma.code.${setup.opponent}`)]}
              label={t("experiments.dilemma.view_game")}
              empty={p("empty")}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, played, locale)}
          </p>
        </div>
        <div className={SIDE.column}>
          <GameControls setup={setup} onSetup={onSetup} />
          <Figures
            tiles={[
              { key: "mine", label: p("mine_tile"), value: played.mine, digits: 0 },
              { key: "theirs", label: p("theirs_tile"), value: played.theirs, digits: 0 },
              { key: "rounds", label: p("rounds_tile"), value: n, digits: 0 },
              { key: "my_mean", label: p("my_mean"), value: n > 0 ? played.mine / n : null, digits: 2 },
              { key: "their_mean", label: p("their_mean"), value: n > 0 ? played.theirs / n : null, digits: 2 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** A move's mistakes and the game's length on average, which the round robin takes too. */
function GameControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dilemma.play.${key}`);
  return (
    <>
      <SliderField
        label={p("mistake")}
        unit="%"
        value={100 * setup.mistake}
        min={MISTAKE_PCT.lowest}
        max={MISTAKE_PCT.highest}
        step={0.5}
        digits={1}
        marks={[1, 5]}
        hint={p("mistake_hint")}
        onChange={(v) => onSetup({ ...setup, mistake: clamp(v, MISTAKE_PCT.lowest, MISTAKE_PCT.highest) / 100 })}
      />
      <SliderField
        label={p("rounds")}
        unit=""
        value={meanRounds(setup.w)}
        min={ROUNDS.lowest}
        max={ROUNDS.highest}
        step={1}
        digits={0}
        log
        marks={[3, 289]}
        hint={p("rounds_hint")}
        onChange={(v) => onSetup({ ...setup, w: goOnFor(clamp(v, ROUNDS.lowest, ROUNDS.highest)) })}
      />
    </>
  );
}

/** The round robin and the population: who takes part, the temptation, how many
 *  generations; held until the reader's game has said something. */
function TourCard({ setup, onSetup, held }: { setup: Setup; onSetup: (next: Setup) => void; held: Held }) {
  const { t } = useTranslation();
  const o = (key: string, v?: Record<string, string>) => t(`experiments.dilemma.tour.${key}`, v);
  return (
    <WidgetCard title={o("title")} hint={o("hint")}>
      <div className="space-y-4">
        <CheckboxGroup
          legend={o("taking_part")}
          layout="horizontal"
          value={setup.names}
          onChange={(next: string[]) => {
            const kept = STRATEGIES.filter((s) => next.includes(s));
            if (kept.length > 0) onSetup({ ...setup, names: kept });
          }}
          options={STRATEGIES.map((s) => ({ value: s, label: t(`experiments.dilemma.strategy.${s}`) }))}
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SliderField
            label={o("temptation")}
            unit=""
            value={setup.temptation}
            min={TEMPTATION.lowest}
            max={TEMPTATION.highest}
            step={0.1}
            digits={1}
            marks={[4.5, 5]}
            hint={o("temptation_hint")}
            onChange={(v) => onSetup({ ...setup, temptation: clamp(v, TEMPTATION.lowest, TEMPTATION.highest) })}
          />
          <ToggleGroup
            label={o("generations")}
            labelPlacement="above"
            size="sm"
            value={String(setup.generations)}
            onChange={(v: string) => onSetup({ ...setup, generations: Number(v) })}
            options={GENERATIONS.map((g) => ({ value: String(g), label: String(g) }))}
          />
        </div>
        <HeldAnswer held={held}>
          <TourResults setup={setup} />
        </HeldAnswer>
      </div>
    </WidgetCard>
  );
}

/** The table, its line, the population's chart and its line. */
function TourResults({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const o = (key: string, v?: Record<string, string>) => t(`experiments.dilemma.tour.${key}`, v);
  const name = (s: Strategy) => t(`experiments.dilemma.strategy.${s}`);
  const payoffs = usePayoffs(setup.temptation);
  const { names, mistake, w, generations } = setup;
  const shown = useMemo(
    () => figures(names, payoffs, mistake, w, generations),
    [names, payoffs, mistake, w, generations],
  );
  const series = useMemo(
    () => ecology(names, payoffs, mistake, w, generations),
    [names, payoffs, mistake, w, generations],
  );
  const rows = series.map((row, g) => ({ x: g, ...Object.fromEntries(names.map((s, i) => [s, 100 * row[i]])) }));
  const lines = names.map((s) => ({ key: s, label: name(s), color: hue(STRATEGY_HUE[s]) }));
  const pct = (v: number) => formatNumber(100 * v, 1, locale);
  const tour = shown.tournament;
  const best = tour.ranks.indexOf(1);
  const alld = names.indexOf("alld");
  const lead = names.indexOf(shown.leader);
  const tableLine = [
    o("status_first", { name: name(names[best]), score: formatNumber(tour.scores[best], 2, locale) }),
    alld >= 0
      ? o("status_alld", {
          place: formatNumber(tour.ranks[alld], 0, locale),
          of: formatNumber(names.length, 0, locale),
        })
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const gone = alld >= 0 ? shown.gone_at[alld] : null;
  const populationLine = [
    o("status_leader", {
      g: formatNumber(generations, 0, locale),
      name: name(shown.leader),
      share: pct(shown.shares[lead]),
    }),
    alld >= 0 && gone !== null ? o("status_gone", { g: formatNumber(gone, 0, locale) }) : "",
    alld >= 0 && gone === null ? o("status_kept", { share: pct(shown.shares[alld]) }) : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="space-y-4">
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TableView
          tournament={tour}
          codes={names.map((s) => t(`experiments.dilemma.code.${s}`))}
          top={payoffs.temptation}
        />
        <figcaption className="text-center text-caption text-muted">{o("table_caption")}</figcaption>
      </figure>
      <p className="text-sm font-medium text-primary" role="status">
        {tableLine}
      </p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={lines}
          axes={[{ id: "y", title: o("share_axis"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
          x={{ key: "x", title: o("generation_axis"), format: (v) => formatNumber(v, 0, locale) }}
        />
        <StaticLegend entries={seriesLegendEntries(lines)} />
        <figcaption className="text-center text-caption text-muted">{o("chart_caption")}</figcaption>
      </figure>
      <p className="text-sm font-medium text-primary" role="status">
        {populationLine}
      </p>
    </div>
  );
}
