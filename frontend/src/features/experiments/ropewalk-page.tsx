import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RopewalkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ropewalk";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RopewalkComputed, RopewalkModel, RopewalkTrick } from "./ropewalk-sections";
import { LONG_S, TiltChart, WalkerView, type Moment } from "./ropewalk-views";
import {
  MOST_DROOP,
  NOVICE_SHARE,
  STEP_S,
  begin,
  figures,
  later,
  pushed,
  tiltOf,
  type Holder,
  type Setup,
  type Walk,
  type WalkFigures,
} from "./simulate/ropewalk";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the pole's length in m and its mass in kg, the reaction time in s. */
const LENGTH = { lowest: 1, highest: 14 } as const;
const MASS = { lowest: 1, highest: 25 } as const;
const DELAY = { lowest: 0.05, highest: 1 } as const;
/** The preview: a drooping pole, and how long before both walkers stand again, s. */
const PREVIEW_DROOP_M = 1.4;
const PREVIEW_LOOP_S = 3.2;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** What the reader sets: the pole, whether the walker carries it, and who holds him up. */
interface Choice {
  setup: Setup;
  pole: boolean;
  holder: Holder;
}

/** The walker now, the one without a pole beside him, what was, and the time owed to the next step, s. */
interface Run {
  walk: Walk;
  ghost: Walk | null;
  moments: readonly Moment[];
  owed: number;
}

/** The engine's setup for the walker: without a pole its mass is naught. */
const carried = ({ setup, pole }: Choice): Setup => (pole ? setup : withoutPole(setup));
const withoutPole = (setup: Setup): Setup => ({ ...setup, pole_kg: 0, droop_m: 0 });

const momentOf = (walk: Walk, ghost: Walk | null): Moment => ({
  t: walk.t_s,
  tilt: tiltOf(walk),
  alone: ghost && tiltOf(ghost),
});

/** Both start 1° off. The visitor's hand holds one walker only, so then there is no second. */
function start(choice: Choice): Run {
  const walk = begin(carried(choice));
  const ghost = choice.pole && choice.holder !== "own" ? begin(withoutPole(choice.setup)) : null;
  return { walk, ghost, moments: [momentOf(walk, ghost)], owed: 0 };
}

/** `dt` seconds on, in whole steps of the time loop. */
function onward(run: Run, choice: Choice, dt: number, hand: number): Run {
  const steps = Math.floor((run.owed + dt) / STEP_S);
  const owed = run.owed + dt - steps * STEP_S;
  if (steps === 0) return { ...run, owed };
  const walk = later(carried(choice), run.walk, steps, choice.holder, hand);
  const ghost = run.ghost && later(withoutPole(choice.setup), run.ghost, steps, choice.holder);
  const moments = [...run.moments, momentOf(walk, ghost)].filter((m) => m.t >= walk.t_s - LONG_S - 1);
  return { walk, ghost, moments, owed };
}

const HOLDERS: readonly Holder[] = ["none", "reflex", "own"];

/** The setting a check case asks for, over the reader's. */
function choiceFrom({ setup, pole, holder }: Choice, setting: CheckSetting): Choice {
  const kg = settingNumber(setting, "pole_kg", pole ? setup.pole_kg : 0);
  return {
    setup: {
      pole_kg: kg > 0 ? kg : setup.pole_kg,
      pole_m: settingNumber(setting, "pole_m", setup.pole_m),
      droop_m: settingNumber(setting, "droop_m", setup.droop_m),
      delay_s: settingNumber(setting, "delay_s", setup.delay_s),
    },
    pole: kg > 0,
    holder: HOLDERS.find((h) => h === setting.holder) ?? holder,
  };
}

/**
 * The rope walker's pole (`experiments.ropewalk`): a walker on a rope from the front, let go, held by a
 * reckoned walker who answers late, or by the reader's own hand, with a pole and without, from the browser
 * port (`simulate/ropewalk.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function RopewalkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const given = defaults.data?.ropewalk as RopewalkRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ropewalk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ropewalk.at.rope")}</p>
          <p>{t("experiments.ropewalk.at.page")}</p>
        </>
      }
      whatHappens={<RopewalkModel />}
      computed={<RopewalkComputed />}
      sweetSpot={<RopewalkTrick />}
    >
      {defaults.isPending || !given ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RopewalkPlay given={given} />
      )}
    </ExhibitFrame>
  );
}

/** Both walkers let go, again and again, for the overview. */
export function RopewalkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const given = defaults.data?.ropewalk as RopewalkRequest | undefined;
  return given ? <RopewalkShow given={given} paused={paused} /> : <PreviewPending />;
}

function RopewalkShow({ given, paused }: { given: RopewalkRequest } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const choice: Choice = { setup: { ...given, droop_m: PREVIEW_DROOP_M }, pole: true, holder: "none" };
  const [run, setRun] = useState(() => start(choice));
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => {
    const over = clock + dt >= PREVIEW_LOOP_S;
    setClock(over ? 0 : clock + dt);
    setRun(over ? start(choice) : onward(run, choice, dt, 0));
  });
  return <WalkerView setup={choice.setup} walk={run.walk} ghost={run.ghost} />;
}

/** What the reader is told: whether he has fallen, and what holds or fails to hold him. */
function useStatus(choice: Choice, shown: WalkFigures, walk: Walk): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.ropewalk.play.status.${key}`, o);
  const alone = figures(withoutPole(choice.setup));
  const now = walk.fallen ? s("fallen", { t: n(walk.t_s, 1) }) : walk.t_s === 0 ? s("start") : null;
  const values = {
    fall: n(shown.fall_s, 1),
    alone: n(alone.fall_s, 1),
    delay: n(choice.setup.delay_s, 2),
    latest: n(shown.critical_s, 2),
    share: n(100 * (shown.tolerance ?? 0), 1),
    novices: n(100 * NOVICE_SHARE, 1),
    limit: n(shown.hand_limit_s, 2),
  };
  const key = { none: choice.pole ? "let_go" : "let_go_alone", reflex: `room_${shown.room}`, own: "own_limit" }[
    choice.holder
  ];
  // A fallen walker is no longer held by the hand.
  const holds = choice.holder === "own" && !walk.fallen ? s("own") : null;
  return [now, holds, s(key, values)].filter(Boolean).join(" ");
}

/** With or without the pole, and who holds him, above the views; the visitor's two buttons with them. */
function RopewalkChoices({
  choice,
  onChoice,
  hand,
  onHand,
}: {
  choice: Choice;
  onChoice: (next: Choice) => void;
  hand: number;
  onHand: (hand: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ropewalk.play.${key}`);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup
          label={p("carries")}
          labelPlacement="above"
          size="sm"
          value={choice.pole ? "with" : "without"}
          onChange={(v: string) => onChoice({ ...choice, pole: v === "with" })}
          options={["with", "without"].map((v) => ({ value: v, label: p(`carries_${v}`) }))}
        />
        <ToggleGroup
          label={p("holder")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={choice.holder}
          onChange={(v: string) => onChoice({ ...choice, holder: HOLDERS.find((h) => h === v) ?? "none" })}
          options={HOLDERS.map((h) => ({ value: h, label: p(`holder_${h}`) }))}
        />
      </div>
      {choice.holder === "own" && (
        <div className="grid grid-cols-2 gap-3">
          <HandButton side={-1} hand={hand} label={p("left")} onHand={onHand} />
          <HandButton side={1} hand={hand} label={p("right")} onHand={onHand} />
        </div>
      )}
    </div>
  );
}

/** The visitor's hand to one side: held, not clicked, with a pointer or with Space and Enter. */
function HandButton({
  side,
  hand,
  label,
  onHand,
}: {
  side: 1 | -1;
  hand: number;
  label: string;
  onHand: (hand: number) => void;
}) {
  return (
    <Button
      variant="secondary"
      aria-label={label}
      aria-pressed={hand === side}
      className="h-14 w-full touch-none text-2xl select-none"
      onPointerDown={(e) => {
        // Kept while held, even if the finger slides off; jsdom has no capture.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onHand(side);
      }}
      onPointerUp={() => onHand(0)}
      onPointerCancel={() => onHand(0)}
      onBlur={() => onHand(0)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e: KeyboardEvent) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          onHand(side);
        }
      }}
      onKeyUp={(e: KeyboardEvent) => {
        if (e.key === " " || e.key === "Enter") onHand(0);
      }}
    >
      {side === 1 ? "→" : "←"}
    </Button>
  );
}

/** The pole's three sliders and the reckoned walker's reaction time. */
function RopewalkSliders({ choice, onChoice }: { choice: Choice; onChoice: (next: Choice) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ropewalk.play.${key}`);
  const { setup, pole, holder } = choice;
  const change = (next: Partial<Setup>) => onChoice({ ...choice, setup: { ...setup, ...next } });
  const most = setup.pole_m * MOST_DROOP;
  return (
    <>
      <SliderField
        label={p("length")}
        unit="m"
        value={setup.pole_m}
        min={LENGTH.lowest}
        max={LENGTH.highest}
        step={0.5}
        digits={1}
        marks={[12]}
        disabled={!pole}
        hint={p("length_hint")}
        onChange={(v) => {
          const pole_m = clamp(v, LENGTH);
          change({ pole_m, droop_m: Math.min(setup.droop_m, pole_m * MOST_DROOP) });
        }}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.pole_kg}
        min={MASS.lowest}
        max={MASS.highest}
        step={0.5}
        digits={1}
        marks={[13]}
        disabled={!pole}
        hint={p("mass_hint")}
        onChange={(v) => change({ pole_kg: clamp(v, MASS) })}
      />
      <SliderField
        label={p("droop")}
        unit="m"
        value={setup.droop_m}
        min={0}
        max={most}
        step={0.05}
        digits={2}
        disabled={!pole}
        hint={p("droop_hint")}
        onChange={(v) => change({ droop_m: clamp(v, { lowest: 0, highest: most }) })}
      />
      <SliderField
        label={p("delay")}
        unit="s"
        value={setup.delay_s}
        min={DELAY.lowest}
        max={DELAY.highest}
        step={0.01}
        digits={2}
        marks={[0.27]}
        disabled={holder !== "reflex"}
        hint={p("delay_hint")}
        onChange={(v) => change({ delay_s: clamp(v, DELAY) })}
      />
    </>
  );
}

function RopewalkTiles({ choice, shown }: { choice: Choice; shown: WalkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.ropewalk.play.${key}`, o);
  const times = (v: number) => (choice.pole ? p("times", { n: formatNumber(v, 2, locale) }) : undefined);
  return (
    <Figures
      tiles={[
        { key: "fall", label: p("fall"), value: shown.fall_s, digits: 2, unit: "s", note: times(shown.slowness_times) },
        {
          key: "inertia",
          label: p("inertia"),
          value: shown.inertia_kg_m2,
          digits: 0,
          unit: "kg·m²",
          note: times(shown.inertia_times),
        },
        { key: "slowness", label: p("slowness"), value: shown.slowness_s, digits: 3, unit: "s" },
        { key: "latest", label: p("latest"), value: shown.critical_s, digits: 2, unit: "s" },
        {
          key: "tolerance",
          label: p("tolerance"),
          value: shown.tolerance === null ? null : 100 * shown.tolerance,
          digits: 1,
          unit: "%",
          note: shown.tolerance === null ? p("too_late") : undefined,
        },
        { key: "centre", label: p("centre"), value: shown.centre_m, digits: 2, unit: "m" },
        {
          key: "hang",
          label: p("hang"),
          value: shown.hang_m,
          digits: 1,
          unit: "m",
          note: shown.hang_m === null ? p("no_pole") : undefined,
        },
      ]}
    />
  );
}

function RopewalkPlay({ given }: { given: RopewalkRequest }) {
  const { t } = useTranslation();
  // It waits for the reader: a fall is over in two seconds, before he has looked.
  const { running, setRunning } = useRunning({ initially: false });
  const [choice, setChoice] = useState<Choice>({ setup: given, pole: true, holder: "none" });
  const [run, setRun] = useState<Run>(() => start(choice));
  const [hand, setHand] = useState(0);
  const { walk } = run;
  const setup = carried(choice);
  const shown = figures(setup);
  const status = useStatus(choice, shown, walk);

  useFrameLoop(running, (dt) => {
    const next = onward(run, choice, dt, hand);
    setRun(next);
    if (next.walk.fallen) setRunning(false);
  });

  /** Any change stands him up again: a tilt under way would belong to another walker. */
  const change = (next: Choice) => {
    setChoice(next);
    setRun(start(next));
    setHand(0);
    setRunning(false);
  };
  /** Run after a fall starts again. */
  const go = (on: boolean) => {
    if (on && walk.fallen) setRun(start(choice));
    setRunning(on);
  };
  const push = () => {
    const from = walk.fallen ? start(choice) : run;
    const ghost = from.ghost && (from.ghost.fallen ? from.ghost : pushed(withoutPole(choice.setup), from.ghost));
    setRun({ ...from, walk: pushed(setup, from.walk), ghost });
    setRunning(true);
  };
  /** The first press of the hand lets him go; after a fall he is stood up with the run button. */
  const press = (side: number) => {
    setHand(side);
    if (side !== 0 && !walk.fallen) setRunning(true);
  };

  useCheckSetting("ropewalk", (setting) => {
    change(choiceFrom(choice, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.ropewalk.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={walk.t_s > 0} />
          <RestartButton
            onClick={() => {
              setRun(start(choice));
              setHand(0);
            }}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={push}>
            {p("push")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <RopewalkChoices choice={choice} onChoice={change} hand={hand} onHand={press} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <WalkerView setup={setup} walk={walk} ghost={run.ghost} hand={hand} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TiltChart moments={run.moments} alone={run.ghost !== null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ropewalk.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RopewalkSliders choice={choice} onChoice={change} />
          <RopewalkTiles choice={choice} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
