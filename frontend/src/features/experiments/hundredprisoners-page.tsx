import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, splitPowerOfTen, superscriptNumber, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { HundredprisonersRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hundredprisoners";
import { ExhibitFrame } from "./exhibit-frame";
import { HundredprisonersComputed, HundredprisonersModel, HundredprisonersTrick } from "./hundredprisoners-sections";
import { CabinetView, LoopsView, LumpChart, LumpKey } from "./hundredprisoners-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  finders,
  loops,
  path,
  PEOPLE,
  PLANS,
  slips,
  won,
  type DrawerFigures,
  type Plan,
  type Setup,
} from "./simulate/hundredprisoners";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many drawers are opened in a second. */
const PACE = 6;
/** The preview shows a player's whole way for so many drawers of its clock before she sets out again. */
const PREVIEW_HOLD = 20;
/** The player whose way is shown first: her loop is the start's longest, and blind she looks in vain. */
const START_PERSON = 29;
/** A series of rounds at one press. */
const SERIES = 100;

const whole = (value: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, value)));

function useWords() {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.hundredprisoners.play.${key}`, o);
}

/**
 * A hundred drawers (`experiments.hundredprisoners`): a hundred players each look for their number in half of the drawers,
 * blind or from slip to slip, from the browser port (`simulate/hundredprisoners.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HundredprisonersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hundredprisoners as HundredprisonersRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hundredprisoners"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hundredprisoners.at.game")}</p>
          <p>{t("experiments.hundredprisoners.at.try")}</p>
        </>
      }
      whatHappens={<HundredprisonersModel />}
      computed={<HundredprisonersComputed />}
      sweetSpot={<HundredprisonersTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HundredprisonersPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One player's way from slip to slip, whole at first and then drawer by drawer, for the overview. */
export function HundredprisonersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hundredprisoners as HundredprisonersRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [setup] = useState<Setup>(() => ({ ...start, plan: "numbers" }));
  const [order, way] = useMemo(() => [slips(setup), path(setup, START_PERSON)], [setup]);
  const [clock, setClock] = useState(way.length);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt * PACE) % (way.length + PREVIEW_HOLD)));
  const opened = Math.min(way.length, Math.floor(clock));
  return <CabinetView setup={setup} order={order} person={START_PERSON} way={way} opened={opened} swapped={[]} />;
}

/** Everything one round's order decides: what lies where, who finds what, the player's way and the figures. */
function useRound(setup: Setup, person: number) {
  return useMemo(
    () => ({
      order: slips(setup),
      lie: loops(setup),
      found: finders(setup),
      way: path(setup, person),
      shown: figures(setup),
    }),
    [setup, person],
  );
}

/** Which sentence says how the round ends for all. */
function roundKey({ people, tries, plan }: Setup, { found }: DrawerFigures): string {
  if (tries === people) return "all_open";
  return `${plan}_${found === people ? "won" : "lost"}`;
}

/** Which sentence says how it goes for the player shown. */
function playerKey(finds: boolean, steps: number): string {
  return `player_${finds ? "finds" : "fails"}${steps === 1 ? "_first" : ""}`;
}

function useStatus(setup: Setup, person: number, round: ReturnType<typeof useRound>, running: boolean): string {
  const p = useWords();
  if (running) return p("status.running", { player: String(person) });
  const { shown, way, found } = round;
  const all = p(`status.${roundKey(setup, shown)}`, {
    found: String(shown.found),
    people: String(setup.people),
    longest: String(shown.longest),
    tries: String(setup.tries),
  });
  const own = p(`status.${playerKey(found[person - 1], way.length)}`, {
    player: String(person),
    steps: String(way.length),
  });
  const [a, b] = setup.plan === "numbers" ? shown.swapped : [];
  const moved = a === undefined ? "" : ` ${p("status.swapped", { a: String(a), b: String(b) })}`;
  return `${all} ${own}${moved}`;
}

/** A chance as a tile: from a hundredth of a percent on plain, below that with a power of ten. */
function chanceTile(key: string, label: string, percent: number): Tile {
  if (percent >= 0.01) return { key, label, value: percent, digits: percent < 0.1 ? 2 : 1, unit: "%" };
  const { mantissa, exponent } = splitPowerOfTen(percent, { digits: 1 });
  return { key, label, value: mantissa, digits: 1, unit: `· 10${superscriptNumber(exponent)}\u00a0%` };
}

function DrawerTiles({ shown }: { shown: DrawerFigures }) {
  const p = useWords();
  return (
    <Figures
      tiles={[
        chanceTile("numbers", p("numbers_tile"), shown.numbers_percent),
        chanceTile("blind", p("blind_tile"), shown.blind_percent),
        { key: "average", label: p("average_tile"), value: shown.average, digits: 0 },
        { key: "longest", label: p("longest_tile"), value: shown.longest, digits: 0 },
      ]}
    />
  );
}

interface SlidersProps {
  setup: Setup;
  person: number;
  onPerson: (next: number) => void;
  onSetup: (next: Partial<Setup>) => void;
}

function DrawerSliders({ setup, person, onPerson, onSetup }: SlidersProps) {
  const p = useWords();
  const { people, tries } = setup;
  return (
    <>
      <SliderField
        label={p("player")}
        unit=""
        value={person}
        min={1}
        max={people}
        step={1}
        digits={0}
        hint={p("player_hint")}
        onChange={(next) => onPerson(whole(next, 1, people))}
      />
      <SliderField
        label={p("tries")}
        unit=""
        value={tries}
        min={1}
        max={people}
        step={1}
        digits={0}
        onChange={(next) => onSetup({ tries: whole(next, 1, people) })}
      />
      <SliderField
        label={p("people")}
        unit=""
        value={people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={10}
        digits={0}
        hint={p("people_hint")}
        onChange={(next) => {
          const count = whole(next, PEOPLE[0], PEOPLE[1]);
          onSetup({ people: count, tries: Math.floor(count / 2) });
        }}
      />
    </>
  );
}

const NONE_PLAYED = { rounds: 0, won: 0 };

/** The round on the table: its setup, the player shown, how far she is, and the rounds counted so far. */
function usePlay(start: Setup) {
  const { running: wanted, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [person, setPerson] = useState(START_PERSON);
  // Every way stands whole until it is run: more steps than anybody may take.
  const [steps, setSteps] = useState(Infinity);
  const [tally, setTally] = useState(NONE_PLAYED);
  const round = useRound(setup, person);
  const length = round.way.length;
  const over = steps >= length;
  const running = wanted && !over;
  useFrameLoop(running, (dt) => setSteps((was) => Math.min(length, was + dt * PACE)));

  const show = () => {
    setSteps(Infinity);
    setRunning(false);
  };
  return {
    setup,
    person,
    round,
    tally,
    running,
    opened: Math.min(length, Math.floor(steps)),
    started: steps > 0 && !over,
    setRunning,
    restart: () => setSteps(0),
    run: (next: boolean) => {
      if (next && over) setSteps(0);
      setRunning(next);
    },
    send: (next: number) => {
      setPerson(next);
      show();
    },
    /** Another game: other rules or another plan. The count begins anew. */
    choose: (change: Partial<Setup>) => {
      const next = { ...setup, ...change };
      setSetup(next);
      setPerson(Math.min(person, next.people));
      setTally(NONE_PLAYED);
      show();
    },
    swap: () => {
      setSetup({ ...setup, swap: true });
      show();
    },
    /** So many new orders of the slips, one after another; the last one stays on the table. */
    deal: (rounds: number) => {
      const from = { ...setup, seed: Math.floor(Math.random() * 2 ** 32), swap: false };
      setSetup({ ...from, seed: (from.seed + rounds) % 2 ** 32 });
      setTally({ rounds: tally.rounds + rounds, won: tally.won + won(from, rounds) });
      show();
    },
  };
}

function HundredprisonersPlay({ start }: { start: Setup }) {
  const p = useWords();
  const { t } = useTranslation();
  const play = usePlay(start);
  const { setup, person, round, tally } = play;
  const { order, lie, found, way, shown } = round;
  const status = useStatus(setup, person, round, play.running);

  useCheckSetting("hundredprisoners", (setting) => {
    play.choose({
      people: settingNumber(setting, "people", setup.people),
      tries: settingNumber(setting, "tries", setup.tries),
      plan: PLANS.find((plan) => plan === setting.plan) ?? setup.plan,
      seed: settingNumber(setting, "seed", setup.seed),
      swap: settingNumber(setting, "swap", 0) === 1,
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={play.running} started={play.started} onRunningChange={play.run} />
          <RestartButton onClick={play.restart} onRunningChange={play.setRunning} />
          <IconAction icon={Shuffle} label={p("shuffle")} variant="secondary" onClick={() => play.deal(1)} />
          <Button variant="secondary" size="sm" onClick={() => play.deal(SERIES)}>
            {p("series", { rounds: String(SERIES) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CabinetView
              setup={setup}
              order={order}
              person={person}
              way={way}
              opened={play.opened}
              swapped={shown.swapped}
              onPick={play.send}
            />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { player: String(person) })}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <LoopsView loops={lie} found={found} person={person} />
            <figcaption className="text-center text-caption text-muted">
              {p("loops_caption", { player: String(person) })}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <LumpChart people={setup.people} tries={setup.tries} found={shown.found} />
            <figcaption className="space-y-2">
              <LumpKey />
              <p className="text-center text-caption text-muted">{t("experiments.hundredprisoners.chart.caption")}</p>
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {tally.rounds > 0 && (
            <p className="text-sm text-muted">{p("tally", { won: String(tally.won), rounds: String(tally.rounds) })}</p>
          )}
          <ToggleGroup
            label={p("plan")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.plan}
            onChange={(plan: Plan) => play.choose({ plan })}
            options={PLANS.map((value) => ({ value, label: p(`plans.${value}`) }))}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.plan === "blind" || setup.swap || shown.longest <= setup.tries}
            onClick={play.swap}
          >
            {p("swap")}
          </Button>
          <DrawerSliders setup={setup} person={person} onPerson={play.send} onSetup={play.choose} />
          <DrawerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
