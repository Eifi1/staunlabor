import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ParrondoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/parrondo";
import { ExhibitFrame } from "./exhibit-frame";
import { ParrondoComputed, ParrondoModel, ParrondoTrick } from "./parrondo-sections";
import { CrowdView, MeanChart } from "./parrondo-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CYCLES,
  NONE_GAINED,
  PATTERNS,
  course,
  crowdRound,
  crowdStart,
  crowdStats,
  figures,
  type CrowdState,
  type Games,
  type ParrondoFigures,
  type Pattern,
} from "./simulate/parrondo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.parrondo",
  widest: {
    "scene.round": { n: "000" },
    "play.status.round": { n: "000", mean: "−0.00", expected: "−0.00", ahead: "00.0" },
  },
};

/** Everything the reader sets: ε, the pattern, the rounds, the crowd and its seed. */
type Setup = ParrondoRequest;

/** The crowd as far as it has played: its players, its mean after each round, and the part of a round the clock owes. */
interface Play {
  key: string;
  crowd: CrowdState;
  means: number[];
  carry: number;
}

/** The sliders' ends: ε, the rounds, the players (logarithmic). */
const EPSILON = { lowest: 0, highest: 0.04 } as const;
const ROUNDS = { lowest: 10, highest: 1000 } as const;
const PLAYERS = { lowest: 10, highest: 10_000 } as const;
/** How fast the rounds are played, rounds a second. */
const SPEEDS = [5, 20, 100] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview: rounds a second, and how long the finished crowd stays before it starts again, s. */
const PREVIEW = { rate: 20, rest: 2 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const keyOf = (s: Setup) => `${s.epsilon}|${s.pattern}|${s.rounds}|${s.players}|${s.seed}`;
const gamesOf = (s: Setup): Games => ({ epsilon: s.epsilon, pattern: s.pattern });
const isPattern = (v: string): v is Pattern => Object.hasOwn(CYCLES, v);

/** A crowd that has not played yet. */
function fresh(s: Setup): Play {
  return { key: keyOf(s), crowd: crowdStart(s.players, s.seed), means: [0], carry: 0 };
}

/** `count` more rounds, each round's mean kept. */
function advance(play: Play, s: Setup, count: number): Play {
  let crowd = play.crowd;
  const means = play.means.slice();
  for (let i = 0; i < count; i++) {
    crowd = crowdRound(crowd, gamesOf(s));
    means.push(crowdStats(crowd).mean);
  }
  return { ...play, crowd, means };
}

/** The setup a check case asks for, over the reader's: its ε, pattern and rounds. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const pattern = typeof setting.pattern === "string" && isPattern(setting.pattern) ? setting.pattern : current.pattern;
  return {
    ...current,
    epsilon: settingNumber(setting, "epsilon", current.epsilon),
    pattern,
    rounds: Math.round(settingNumber(setting, "rounds", current.rounds)),
  };
}

/**
 * Two losing games that win (`experiments.parrondo`): Parrondo's coin games,
 * the mean capital computed exactly over the remainders by three and a crowd of
 * seeded players, from the browser port (`simulate/parrondo.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ParrondoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.parrondo as ParrondoRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="parrondo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.parrondo.at.coins")}</p>
          <p>{t("experiments.parrondo.at.each")}</p>
          <p>{t("experiments.parrondo.at.turns")}</p>
        </>
      }
      whatHappens={<ParrondoModel />}
      computed={<ParrondoComputed />}
      sweetSpot={<ParrondoTrick epsilon={setup?.epsilon ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ParrondoPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's crowd playing two of A and two of B, again and again, for the overview. */
export function ParrondoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.parrondo as ParrondoRequest | undefined;
  return start ? <ParrondoPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the round and where the crowd stands, then whether the pattern wins in the long run and why. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: ParrondoFigures,
  play: Play,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.parrondo.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const signed = (v: number, digits: number) => `${v > 0 ? "+" : ""}${n(v, digits)}`;
  const stats = crowdStats(play.crowd);
  const where = s("round", {
    n: n(play.crowd.round, 0),
    of: n(setup.rounds, 0),
    players: n(setup.players, 0),
    mean: signed(stats.mean, 2),
    expected: signed(course(gamesOf(setup), play.crowd.round).means[play.crowd.round], 2),
    ahead: n(100 * stats.ahead, 1),
  });
  const name = t(`experiments.parrondo.play.short.${setup.pattern}`);
  const values = {
    pattern: name,
    rate: n(Math.abs(shown.rate), 4),
    bad: n(100 * (shown.bad_share ?? 0), 1),
    even: n(100 * shown.break_even, 1),
  };
  let verdict: string;
  if (Math.abs(shown.rate) <= NONE_GAINED) verdict = s("fair", values);
  else if (shown.bad_share === null) verdict = s("a_only", values);
  else if (shown.rate > 0) verdict = s("wins", values);
  else verdict = s(shown.bad_share >= shown.break_even ? "loses_b" : "loses_a", values);
  return `${where} ${verdict}`;
}

/** The pattern and the speed, above the views. */
function ParrondoChoices({
  setup,
  onSetup,
  speed,
  onSpeed,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.parrondo.play.${key}`, o);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Select
        label={p("pattern")}
        value={setup.pattern}
        onChange={(e) => isPattern(e.target.value) && onSetup({ ...setup, pattern: e.target.value })}
      >
        {PATTERNS.map((pattern) => (
          <option key={pattern} value={pattern}>
            {p(`patterns.${pattern}`)}
          </option>
        ))}
      </Select>
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} labelOf={(v) => p("per_s", { n: String(v) })} />
    </div>
  );
}

/** ε, the rounds and the players, the status and the figures, in the column beside the views. */
function ParrondoControls({
  setup,
  onSetup,
  shown,
  play,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ParrondoFigures;
  play: Play;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.parrondo.play.${key}`, o);
  const rounds = { n: formatNumber(setup.rounds, 0, locale) };
  return (
    <>
      <SliderField
        label={p("epsilon")}
        unit=""
        value={setup.epsilon}
        min={EPSILON.lowest}
        max={EPSILON.highest}
        step={0.0005}
        digits={4}
        marks={[0.005, 0.012]}
        hint={p("epsilon_hint")}
        onChange={(v) => onSetup({ ...setup, epsilon: clamp(v, EPSILON.lowest, EPSILON.highest) })}
      />
      <SliderField
        label={p("rounds")}
        unit=""
        value={setup.rounds}
        min={ROUNDS.lowest}
        max={ROUNDS.highest}
        step={10}
        digits={0}
        marks={[100]}
        hint={p("rounds_hint")}
        onChange={(v) => onSetup({ ...setup, rounds: Math.round(clamp(v, ROUNDS.lowest, ROUNDS.highest)) })}
      />
      <SliderField
        label={p("players")}
        unit=""
        value={setup.players}
        min={PLAYERS.lowest}
        max={PLAYERS.highest}
        step={1}
        digits={0}
        log
        marks={[1000]}
        hint={p("players_hint")}
        onChange={(v) => onSetup({ ...setup, players: Math.round(clamp(v, PLAYERS.lowest, PLAYERS.highest)) })}
      />
      <StatusLine room={ROOM}>{statusOf(t, setup, shown, play, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "rate", label: p("rate"), value: shown.rate, digits: 4 },
          { key: "mean", label: p("mean", rounds), value: shown.mean, digits: 2 },
          { key: "rate_b", label: p("rate_b"), value: shown.rate_b, digits: 4 },
          {
            key: "bad",
            label: p("bad"),
            value: shown.bad_share === null ? null : 100 * shown.bad_share,
            digits: 1,
            unit: "%",
            note: shown.bad_share === null ? p("no_b") : undefined,
          },
          { key: "even", label: p("even"), value: 100 * shown.break_even, digits: 1, unit: "%" },
          {
            key: "critical",
            label: p("critical"),
            value: shown.critical,
            digits: 4,
            note: shown.critical === null ? p("never") : undefined,
          },
          {
            key: "critical_rounds",
            label: p("critical_rounds", rounds),
            value: shown.critical_rounds,
            digits: 4,
            note: shown.critical_rounds === null ? p("never") : undefined,
          },
          { key: "forget", label: p("forget"), value: shown.forgotten_rounds, digits: 0, unit: p("rounds_unit") },
        ]}
      />
    </>
  );
}

function ParrondoPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(20);
  const [kept, setPlay] = useState<Play>(() => fresh(setup));
  // A crowd started for another setup is the new setup's fresh one.
  const play = kept.key === keyOf(setup) ? kept : fresh(setup);
  const done = play.crowd.round >= setup.rounds;

  useFrameLoop(running, (dt) => {
    const perSecond = preview ? PREVIEW.rate : speed;
    const carry = play.carry + dt * perSecond;
    if (done) {
      // The preview rests on the finished crowd, then starts again; the page stops.
      if (preview && carry > PREVIEW.rest * perSecond) setPlay(fresh(setup));
      else if (preview) setPlay({ ...play, carry });
      else setRunning(false);
      return;
    }
    const count = Math.min(setup.rounds - play.crowd.round, Math.floor(carry));
    setPlay({ ...advance(play, setup, count), carry: count === setup.rounds - play.crowd.round ? 0 : carry - count });
  });

  /** Any change: the crowd starts again from naught, for the new setup. */
  const change = (next: Setup) => {
    onSetup?.(next);
    setPlay(fresh(next));
  };

  // A check case's "Set it up": its ε, pattern and rounds, the crowd from naught.
  useCheckSetting("parrondo", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    setRunning(startsRunning());
    return true;
  });

  const games = gamesOf(setup);
  const expected = course(games, setup.rounds);
  const cycle = CYCLES[setup.pattern];
  const scene = (
    <CrowdView
      crowd={play.crowd}
      expected={expected.means[play.crowd.round]}
      shares={expected.shares[play.crowd.round]}
      rounds={setup.rounds}
      game={cycle[play.crowd.round % cycle.length]}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.parrondo.play.${key}`);
  const shown = figures(games, setup.rounds);
  /** Run from naught again where the crowd has played every round. */
  const run = (on: boolean) => {
    if (on && done) setPlay(fresh(setup));
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={play.crowd.round > 0} />
          <RestartButton onClick={() => setPlay(fresh(setup))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={done}
            onClick={() => {
              setPlay(advance(play, setup, setup.rounds - play.crowd.round));
              setRunning(false);
            }}
          >
            {p("all")}
          </Button>
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("redraw")}
            onClick={() => change({ ...setup, seed: (setup.seed + setup.players) % 4294967296 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ParrondoChoices setup={setup} onSetup={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <MeanChart games={games} rounds={setup.rounds} crowdMeans={play.means} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.parrondo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ParrondoControls setup={setup} onSetup={change} shown={shown} play={play} />
        </div>
      </div>
    </WidgetCard>
  );
}
