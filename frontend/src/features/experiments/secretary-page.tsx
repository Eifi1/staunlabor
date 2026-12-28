import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SecretaryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/secretary";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SecretaryRounds } from "./secretary-rounds";
import { SecretaryComputed, SecretaryModel, SecretaryTrick } from "./secretary-sections";
import { ChanceChart, chanceCurve, QueueView, type Round } from "./secretary-views";
import {
  bestRule,
  figures,
  GOALS,
  order,
  placesSoFar,
  takes,
  type Goal,
  type Rule,
  type SecretaryFigures,
} from "./simulate/secretary";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.secretary.play.status",
  widest: {
    best_so_far: { k: "00" },
    place: { k: "00", x: "00" },
  },
};

/** Everything the reader sets: the rule, what counts as a win, the round's seed, the rounds run. */
export interface Setup {
  rule: Rule;
  goal: Goal;
  seed: number;
  rounds: number;
}

/** How far a round has come: how many applicants have come, who was taken and by whom. */
interface Progress {
  seen: number;
  taken: number | null;
  by: "you" | "rule" | null;
}

/** The applicants' slider's ends, on a logarithmic track. */
const APPLICANTS = { fewest: 2, most: 1000 } as const;
/** The rule plays a round in about four seconds, at least four applicants a second. */
const RATE = { least: 4, share: 1 / 4 } as const;
/** The preview's pause on a finished round, in seconds. */
const PREVIEW_HOLD_S = 1.5;
const FRESH: Progress = { seen: 1, taken: null, by: null };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rateOf = (n: number) => Math.max(RATE.least, n * RATE.share);

function startOf(start: SecretaryRequest): Setup {
  const { applicants, look, look_two, goal, seed } = start;
  return { rule: { applicants, look, look_two }, goal, seed, rounds: 0 };
}

/** The rule as played: for the best alone, never a second best. */
export function ruleOf(setup: Setup): Rule {
  const { rule, goal } = setup;
  return goal === "best" ? { ...rule, look_two: rule.applicants } : rule;
}

/** A new number of applicants: the thresholds keep their share of them. */
function withApplicants(setup: Setup, applicants: number): Setup {
  const { rule } = setup;
  const scale = (v: number) => Math.round((v / rule.applicants) * applicants);
  const look = clamp(scale(rule.look), 0, applicants - 1);
  const lookTwo = clamp(scale(rule.look_two), look, applicants);
  return { ...setup, rule: { applicants, look, look_two: lookTwo } };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => Math.round(settingNumber(setting, key, fallback));
  const applicants = n("applicants", current.rule.applicants);
  const look = clamp(n("look", current.rule.look), 0, applicants - 1);
  const goal = GOALS.find((g) => g === setting.goal) ?? current.goal;
  return {
    rule: { applicants, look, look_two: clamp(n("look_two", applicants), look, applicants) },
    goal,
    seed: n("seed", current.seed),
    rounds: n("rounds", 0),
  };
}

/** `count` steps of the rule from where the round stands: it takes the current one, or the next comes. */
function advance(rule: Rule, soFar: readonly number[], progress: Progress, count: number): Progress {
  let { seen } = progress;
  for (let i = 0; i < count; i++) {
    if (takes(rule, seen, soFar[seen - 1])) return { seen, taken: seen, by: "rule" };
    seen += 1;
  }
  return { ...progress, seen };
}

/**
 * When to take it (`experiments.secretary`): applicants come one by one in a
 * seeded random order and the reader takes or turns away each at once, or
 * lets the rule play; beside it the chance of each rule, and a thousand rounds
 * at a press — all from the browser port (`simulate/secretary.ts`, held to the
 * engine by `simulate.test.ts`). No route. Nothing is held back: "Beste Regel"
 * sets the page's answer (the rule of 2026-12-15).
 */
export function SecretaryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.secretary as SecretaryRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  // A check case's "Set it up": the applicants, the rule, the goal, the round and the rounds.
  useCheckSetting("secretary", (setting) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="secretary"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.secretary.at.queue")}</p>
          <p>{t("experiments.secretary.at.rule")}</p>
          <p>{t("experiments.secretary.at.guess")}</p>
        </>
      }
      whatHappens={<SecretaryModel />}
      computed={<SecretaryComputed />}
      sweetSpot={<SecretaryTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PlayCard setup={setup} onSetup={setSetup} />
          <SecretaryRounds setup={setup} rule={ruleOf(setup)} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

type Translate = (key: string, values?: Record<string, string>) => string;

/** What the line under the controls says: the applicant now and what the rule would do, or how the round ended. */
function statusOf(t: Translate, locale: string, setup: Setup, round: Round, by: Progress["by"]): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.secretary.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const all = setup.rule.applicants;
  if (round.taken !== null) {
    const place = round.places[round.taken - 1];
    const taken = s(by === "rule" ? "taken_rule" : "taken_you", { k: n(round.taken), place: n(place), n: n(all) });
    if (place === 1) return `${taken} ${s("won_best")}`;
    const best = s("lost", { best: n(round.places.indexOf(1) + 1) });
    return place === 2 && setup.goal === "two" ? `${taken} ${s("won_second")} ${best}` : `${taken} ${best}`;
  }
  const k = round.seen;
  const x = round.soFar[k - 1];
  const now = x === 1 ? s("best_so_far", { k: n(k), n: n(all) }) : s("place", { k: n(k), n: n(all), x: n(x) });
  if (k === all) return `${now} ${s("last")}`;
  return `${now} ${s(takes(ruleOf(setup), k, x) ? "rule_takes" : "rule_passes")}`;
}

/** What counts as a win and the button that sets the best rule, above the views. */
function Choices({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: SecretaryFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.secretary.play.${key}`);
  const choose = (goal: Goal) => {
    const n = setup.rule.applicants;
    const lookTwo = goal === "two" && setup.rule.look_two >= n ? bestRule(n, "two")[0].look_two : setup.rule.look_two;
    onSetup({ ...setup, goal, rule: { ...setup.rule, look_two: Math.max(setup.rule.look, lookTwo) } });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("goal")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.goal}
        onChange={choose}
        options={GOALS.map((g) => ({ value: g, label: p(`goals.${g}`) }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={
          shown.look === shown.best_look && (setup.goal === "best" || setup.rule.look_two === shown.best_look_two)
        }
        onClick={() =>
          onSetup({
            ...setup,
            rule: { ...setup.rule, look: shown.best_look, look_two: shown.best_look_two },
          })
        }
      >
        {p("best_rule")}
      </Button>
    </div>
  );
}

/** The applicants and the thresholds, the status and the figures, in the column beside the views. */
function Controls({
  setup,
  onSetup,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SecretaryFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.secretary.play.${key}`, o);
  const { rule } = setup;
  const n = rule.applicants;
  const withRule = (next: Partial<Rule>) => onSetup({ ...setup, rule: { ...rule, ...next } });
  return (
    <>
      <SliderField
        label={p("applicants")}
        unit=""
        value={n}
        min={APPLICANTS.fewest}
        max={APPLICANTS.most}
        step={1}
        digits={0}
        log
        marks={[11, 100]}
        hint={p("applicants_hint")}
        onChange={(v) => onSetup(withApplicants(setup, Math.round(clamp(v, APPLICANTS.fewest, APPLICANTS.most))))}
      />
      <SliderField
        label={p("look")}
        unit=""
        value={rule.look}
        min={0}
        max={n - 1}
        step={1}
        digits={0}
        marks={[shown.best_look]}
        hint={p("look_hint")}
        onChange={(v) => {
          const look = Math.round(clamp(v, 0, n - 1));
          withRule({ look, look_two: Math.max(look, rule.look_two) });
        }}
      />
      {setup.goal === "two" && (
        <SliderField
          label={p("look_two")}
          unit=""
          value={rule.look_two}
          min={0}
          max={n}
          step={1}
          digits={0}
          marks={[shown.best_look_two]}
          hint={p("look_two_hint")}
          onChange={(v) => withRule({ look_two: Math.round(clamp(v, rule.look, n)) })}
        />
      )}
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "looked", label: p("looked"), value: 100 * shown.looked_share, digits: 1, unit: "%" },
          { key: "best", label: p("chance_best"), value: 100 * shown.chance_best, digits: 1, unit: "%" },
          { key: "two", label: p("chance_two"), value: 100 * shown.chance_two, digits: 1, unit: "%" },
          {
            key: "best_look",
            label: p("best_look"),
            value: shown.best_look,
            digits: 0,
            note:
              setup.goal === "two"
                ? p("best_look_two", { s: formatNumber(shown.best_look_two + 1, 0, locale) })
                : undefined,
          },
          {
            key: "best_chance",
            label: p(`best_chance_${setup.goal}`),
            value: 100 * shown.best_chance,
            digits: 1,
            unit: "%",
          },
          { key: "limit", label: p("limit"), value: 100 * shown.limit, digits: 1, unit: "%" },
          { key: "last", label: p("reach_last"), value: 100 * shown.reach_last, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

/** The round's buttons: the rule plays, the same round again, a new round, take, turn away. */
function RoundActions({
  progress,
  n,
  running,
  onRun,
  onProgress,
  onNew,
}: {
  progress: Progress;
  n: number;
  running: boolean;
  onRun: (run: boolean) => void;
  onProgress: (next: Progress) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.secretary.play.${key}`);
  const over = progress.taken !== null;
  return (
    <>
      <RunPauseButton running={running} onRunningChange={onRun} started={progress.seen > 1} disabled={over} />
      <RestartButton
        labels={{ restart: p("again") }}
        disabled={progress.seen === 1 && !over}
        onClick={() => onProgress(FRESH)}
      />
      <IconAction icon={Shuffle} label={p("new")} variant="secondary" onClick={onNew} />
      <Button size="sm" disabled={over} onClick={() => onProgress({ ...progress, taken: progress.seen, by: "you" })}>
        {p("take")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={over || progress.seen >= n}
        onClick={() => onProgress({ ...progress, seen: progress.seen + 1 })}
      >
        {p("pass")}
      </Button>
    </>
  );
}

/** The round's places, those so far and the figures, kept while the rule, the goal and the seed stay. */
function useRound(setup: Setup) {
  const rule = ruleOf(setup);
  const { applicants, look, look_two } = rule;
  const places = useMemo(() => order(applicants, setup.seed), [applicants, setup.seed]);
  const soFar = useMemo(() => placesSoFar(places), [places]);
  const shown = useMemo(
    () => figures({ applicants, look, look_two }, setup.goal),
    [applicants, look, look_two, setup.goal],
  );
  const curve = useMemo(
    () => chanceCurve({ applicants, look, look_two }, setup.goal),
    [applicants, look, look_two, setup.goal],
  );
  return { rule, places, soFar, shown, curve };
}

function PlayCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { rule, places, soFar, shown, curve } = useRound(setup);
  const n = rule.applicants;
  const { running, setRunning } = useRunning({ initially: false });
  // The round's progress belongs to its seed and its applicants: a new round starts afresh.
  const [held, setHeld] = useState({ seed: setup.seed, n, progress: FRESH });
  const progress = held.seed === setup.seed && held.n === n ? held.progress : FRESH;
  const setProgress = (next: Progress) => setHeld({ seed: setup.seed, n, progress: next });
  const clock = useRef(0);

  useFrameLoop(running && progress.taken === null, (dt) => {
    clock.current += dt * rateOf(n);
    const steps = Math.floor(clock.current);
    if (steps < 1) return;
    clock.current -= steps;
    const next = advance(rule, soFar, progress, steps);
    if (next.taken !== null) setRunning(false);
    setProgress(next);
  });

  /** ▶ lets the rule play on; for a reader who asked for reduced motion it plays the round out at once. */
  const run = (go: boolean) => {
    clock.current = 0;
    if (go && !startsRunning()) setProgress(advance(rule, soFar, progress, n));
    else setRunning(go);
  };
  const change = (next: Setup) => {
    setRunning(false);
    onSetup(next);
  };
  const round: Round = { places, soFar, seen: progress.seen, taken: progress.taken };
  const p = (key: string) => t(`experiments.secretary.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RoundActions
          progress={progress}
          n={n}
          running={running}
          onRun={run}
          onProgress={(next) => {
            if (next.taken !== null || next.seen === 1) setRunning(false);
            setProgress(next);
          }}
          onNew={() => change({ ...setup, seed: (setup.seed + 1) >>> 0 })}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={change} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <QueueView rule={rule} goal={setup.goal} round={round} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.goal}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ChanceChart rule={rule} goal={setup.goal} curve={curve} bestLook={shown.best_look} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.secretary.chart.caption_${setup.goal}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls
            setup={setup}
            onSetup={change}
            shown={shown}
            status={statusOf(t, locale, setup, round, progress.by)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Rounds played by the best rule one after another, each held a moment once taken, for the overview. */
export function SecretaryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.secretary as SecretaryRequest | undefined;
  return start ? <SecretaryPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function SecretaryPreviewPlay({ start, paused }: { start: SecretaryRequest; paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const rule = bestRule(start.applicants, "best")[0];
  const rate = rateOf(rule.applicants);
  // The rounds one after another, each as long as the rule takes to its choice, then the hold.
  let seed = start.seed;
  let left = time;
  for (;;) {
    const places = order(rule.applicants, seed);
    const soFar = placesSoFar(places);
    const taken = advance(rule, soFar, FRESH, rule.applicants).taken ?? rule.applicants;
    const span = taken / rate + PREVIEW_HOLD_S;
    if (left < span) {
      const progress = advance(rule, soFar, FRESH, Math.floor(left * rate));
      return (
        <QueueView rule={rule} goal="best" round={{ places, soFar, seen: progress.seen, taken: progress.taken }} />
      );
    }
    left -= span;
    seed = (seed + 1) >>> 0;
  }
}
