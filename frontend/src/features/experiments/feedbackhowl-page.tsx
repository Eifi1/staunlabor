import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FeedbackhowlRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/feedbackhowl";
import { ExhibitFrame } from "./exhibit-frame";
import { FeedbackhowlComputed, FeedbackhowlModel, FeedbackhowlTrick } from "./feedbackhowl-sections";
import { useHowl, VOICES } from "./feedbackhowl-sound";
import { HowlView, LoopChart } from "./feedbackhowl-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  levels,
  RANGES,
  tones,
  TOP_HZ,
  type Figures as LoopFigures,
  type Setup,
} from "./simulate/feedbackhowl";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock counts the sound's turns: so many are shown, so many a second. */
const END_TURNS = 40;
const TURNS_PER_S = 3;
/** The preview holds its last picture for so many turns. */
const HOLD_TURNS = 6;
type Slid = keyof typeof RANGES;
/** The buttons: what each changes of the page's start. */
const PICTURES: readonly { key: string; change: Partial<Setup> }[] = [
  { key: "near", change: {} },
  { key: "step_back", change: { distance_m: 2 } },
  { key: "turned", change: { angle_deg: 120 } },
  { key: "edge", change: { distance_m: 0.98 } },
];
const SLIDERS: readonly { key: Slid; unit: string; step: number; digits: number; log?: boolean }[] = [
  { key: "distance_m", unit: "m", step: 0.01, digits: 2, log: true },
  { key: "gain_db", unit: "dB", step: 0.1, digits: 1 },
  { key: "angle_deg", unit: "°", step: 1, digits: 0 },
  { key: "favourite_hz", unit: "Hz", step: 10, digits: 0 },
];
const PATTERNS: readonly Setup["pattern"][] = ["cardioid", "omni"];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The loop a check case asks for, over the page's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const next = { ...current };
  for (const key of Object.keys(RANGES) as Slid[])
    next[key] = clamp(settingNumber(setting, key, current[key]), RANGES[key]);
  next.pattern = PATTERNS.find((pattern) => pattern === setting.pattern) ?? current.pattern;
  return next;
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.feedbackhowl.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The microphone that howls (`experiments.feedbackhowl`): the sound goes round between loudspeaker and microphone, and one tone wins,
 * from the browser port (`simulate/feedbackhowl.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. The sound is silent until switched on, and nothing is stored.
 */
export function FeedbackhowlPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.feedbackhowl as FeedbackhowlRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="feedbackhowl"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.feedbackhowl.at.howl")}</p>
          <p>{t("experiments.feedbackhowl.at.you")}</p>
        </>
      }
      whatHappens={<FeedbackhowlModel />}
      computed={<FeedbackhowlComputed />}
      sweetSpot={<FeedbackhowlTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HowlPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The howl building up, for the overview. */
export function FeedbackhowlPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.feedbackhowl as FeedbackhowlRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [turns, setTurns] = useState(0);
  useFrameLoop(running, (dt) => setTurns((was) => (was + TURNS_PER_S * dt) % (END_TURNS + HOLD_TURNS)));
  return <HowlView setup={start} turns={Math.min(turns, END_TURNS)} />;
}

/** What becomes of the loop, in two sentences. */
function useVerdict(shown: LoopFigures): string {
  const { p, n } = useWords();
  const time = (s: number) => (s < 1 ? `${n(1000 * s, s < 0.01 ? 1 : 0)}\u00a0ms` : `${n(s, 1)}\u00a0s`);
  const quick = shown.full_turns !== null && shown.full_turns <= END_TURNS;
  const howls = quick ? "howls" : "howls_slowly";
  return p(`status.${shown.state === "howls" ? howls : shown.state}`, {
    tone: n(shown.tone_hz, 0),
    change: n(Math.abs(shown.loop_db), 2),
    turns: n(shown.full_turns ?? 0, 0),
    time: time(shown.full_s ?? shown.fade_s ?? 0),
  });
}

function Tiles({ shown }: { shown: LoopFigures }) {
  const { p } = useWords();
  const tile = (key: string, value: number, digits: number, unit: string, note?: Record<string, string>) => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
    note: p(`tiles.${key}_note`, note),
  });
  return (
    <Figures
      tiles={[
        tile("tone", shown.tone_hz, 0, "Hz", { swings: String(shown.swings) }),
        tile("loop", shown.loop_db, 2, "dB"),
        tile("rate", shown.per_second_db, 0, "dB/s"),
        tile("growing", shown.growing, 0, ""),
        tile("turn", 1000 * shown.turn_s, 2, "ms"),
        tile("spacing", shown.spacing_hz, 0, "Hz"),
        tile("pattern", shown.pattern_db, 1, "dB"),
        tile("silent", shown.silent_m, 2, "m"),
      ]}
    />
  );
}

/** The strongest tones at this moment, each a sine; silent until switched on, and while the clock stands. */
function Sound({ setup, turns, running }: { setup: Setup; turns: number; running: boolean }) {
  const { p } = useWords();
  const [on, setOn] = useState(false);
  const voices = useMemo(() => {
    const now = levels(setup, turns);
    const loudest = tones(setup)
      .map((hz, i) => ({ hz, share: running ? 10 ** (now[i] / 20) : 0 }))
      .sort((a, b) => b.share - a.share);
    // Near the loudspeaker fewer tones fit than there are voices: the rest keep a place in the range, silent.
    return Array.from({ length: VOICES }, (_, i) => loudest[i] ?? { hz: TOP_HZ, share: 0 });
  }, [setup, turns, running]);
  const { available } = useHowl(on, voices);
  return <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />;
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (to: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      {SLIDERS.map(({ key, unit, step, digits, log }) => (
        <SliderField
          key={key}
          label={p(`sliders.${key}`)}
          hint={p(`sliders.${key}_hint`)}
          unit={unit}
          value={setup[key]}
          min={RANGES[key][0]}
          max={RANGES[key][1]}
          step={step}
          digits={digits}
          log={log}
          onChange={(v) => onChange({ [key]: clamp(v, RANGES[key]) })}
        />
      ))}
      <ToggleGroup<Setup["pattern"]>
        label={p("pattern")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pattern}
        onChange={(pattern) => onChange({ pattern })}
        options={PATTERNS.map((value) => ({ value, label: p(`patterns.${value}`) }))}
      />
    </>
  );
}

function HowlPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({ initially: startsRunning });
  const [setup, setSetup] = useState<Setup>(start);
  const [turns, setTurns] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const verdict = useVerdict(shown);

  useFrameLoop(running, (dt) => {
    const next = turns + TURNS_PER_S * dt;
    if (next >= END_TURNS) setRunning(false);
    setTurns(Math.min(next, END_TURNS));
  });

  const run = (on: boolean) => {
    if (on && turns >= END_TURNS) setTurns(0);
    setRunning(on);
  };
  /** Another loop begins with a rustle; one that had come to its end runs again, unless the reader wants it still. */
  const change = (to: Setup) => {
    if (turns >= END_TURNS) setRunning(startsRunning());
    setSetup(to);
    setTurns(0);
  };

  // A check case's "Set it up": its loop, from the rustle on.
  useCheckSetting("feedbackhowl", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={turns > 0 && turns < END_TURNS} onRunningChange={run} />
          <RestartButton onClick={() => setTurns(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} grid grid-cols-2 gap-2 sm:flex sm:flex-wrap`}>
          {PICTURES.map(({ key, change: to }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => change({ ...start, ...to })}>
              {p(`pictures.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HowlView setup={setup} turns={turns} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LoopChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("loop_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p role="status" className="text-sm font-medium text-primary tabular-nums">
            {verdict}
          </p>
          <Controls setup={setup} onChange={(to) => change({ ...setup, ...to })} />
          <Tiles shown={shown} />
          <Sound setup={setup} turns={turns} running={running} />
        </div>
      </div>
    </WidgetCard>
  );
}
