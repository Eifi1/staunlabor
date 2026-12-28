import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DiscRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DiscComputed, DiscModel, DiscTrick } from "./disc-sections";
import { CourseChart, SceneView, type Mark } from "./disc-views";
import { CHECKS } from "./checks/disc";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CLUMPS,
  MOST_SEED,
  ROUNDS,
  STEPS_A_ROUND,
  cloud,
  figures,
  later,
  type DiscFigures,
  type Setup,
  type State,
} from "./simulate/disc";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const END = ROUNDS * STEPS_A_ROUND;
/** The film: steps a second at the start, where most happens; as many again for every round gone by. */
const PACE = 60;
/** The most steps between two pictures, so that a slow browser falls behind instead of standing still. */
const MOST_AT_ONCE = 30;
/** A point of the chart every so many steps. */
const MARK = 50;
/** Half of what circles must be nearer to the plane than this, degrees, to be called a disc. */
const FLAT_DEG = 10;
/** The preview: a loop starts so many steps on, runs so many times as fast and rests so long at its end, s. */
const PREVIEW = { from: 60, speed: 2, rest: 3 } as const;
const SHARE = { lowest: 50, highest: 100 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A cloud under way: how it was made, where it is now, the chart's points so far, and the part of a step the clock
 *  is ahead. */
interface Course {
  setup: Setup;
  state: State;
  marks: Mark[];
  owed: number;
}

function markOf(setup: Setup, state: State): Mark {
  const { rounds, same_way, angle_deg } = figures(setup, state);
  return { rounds, same_way, angle_deg };
}

function begin(setup: Setup): Course {
  const state = cloud(setup);
  return { setup, state, marks: [markOf(setup, state)], owed: 0 };
}

/** The course `steps` steps on, not beyond its end, with every point of the chart it passes. */
function forward(course: Course, steps: number): Course {
  const { setup } = course;
  const target = Math.min(END, course.state.steps + steps);
  const marks = [...course.marks];
  let { state } = course;
  while (state.steps < target) {
    state = later(state, setup.bounce, Math.min(target - state.steps, MARK - (state.steps % MARK)));
    if (state.steps % MARK === 0) marks.push(markOf(setup, state));
  }
  return { ...course, state, marks };
}

/** The course after `dt` seconds of film. */
function played(course: Course, dt: number): Course {
  const due = course.owed + dt * PACE * (1 + course.state.steps / STEPS_A_ROUND);
  const steps = Math.floor(due);
  return { ...forward(course, Math.min(steps, MOST_AT_ONCE)), owed: due - steps };
}

/**
 * Why a cloud becomes a disc (`experiments.disc`): clumps that circle a young star every which way and bump into one
 * another, from the browser port (`simulate/disc.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function DiscPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.disc as DiscRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="disc"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.disc.at.planets")}</p>
          <p>{t("experiments.disc.at.page")}</p>
        </>
      }
      whatHappens={<DiscModel />}
      computed={<DiscComputed />}
      sweetSpot={<DiscTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DiscPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cloud settling into its disc, again and again, for the overview. */
export function DiscPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.disc as DiscRequest | undefined;
  return start ? <DiscLoop start={start} paused={paused} /> : <PreviewPending />;
}

function DiscLoop({ start, paused }: { start: DiscRequest } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [course, setCourse] = useState(() => forward(begin(start), PREVIEW.from));
  const [rested, setRested] = useState(0);
  useFrameLoop(running, (dt) => {
    if (course.state.steps < END) {
      setCourse(played(course, PREVIEW.speed * dt));
    } else if (rested < PREVIEW.rest) {
      setRested(rested + dt);
    } else {
      setRested(0);
      setCourse(forward(begin(start), PREVIEW.from));
    }
  });
  return <SceneView state={course.state} />;
}

/** Which sentence the reader is told. */
function stateOf(shown: DiscFigures, done: boolean): string {
  if (shown.rounds === 0) return "start";
  if (!done) return "going";
  return shown.angle_deg !== null && shown.angle_deg < FLAT_DEG ? "disc" : "none";
}

function DiscSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.disc.play.${key}`);
  return (
    <>
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share_pct}
        min={SHARE.lowest}
        max={SHARE.highest}
        step={1}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share_pct: Math.round(clamp(v, SHARE.lowest, SHARE.highest)) })}
      />
      <SliderField
        label={p("bounce")}
        unit="%"
        value={100 * setup.bounce}
        min={0}
        max={100}
        step={5}
        digits={0}
        hint={p("bounce_hint")}
        onChange={(v) => onChange({ bounce: Math.round(clamp(v, 0, 100)) / 100 })}
      />
    </>
  );
}

function DiscTiles({ shown }: { shown: DiscFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.disc.play.${key}`);
  const percent = (share: number | null) => (share === null ? null : 100 * share);
  const none = shown.spin === null ? p("no_spin") : undefined;
  return (
    <Figures
      tiles={[
        { key: "left", label: p("left"), value: shown.left, digits: 0 },
        { key: "swallowed", label: p("swallowed"), value: shown.swallowed, digits: 0 },
        { key: "flung", label: p("flung"), value: shown.flung, digits: 0 },
        { key: "angle", label: p("angle"), value: shown.angle_deg, digits: 1, unit: "°" },
        { key: "spin", label: p("spin"), value: percent(shown.spin), digits: 0, unit: "%", note: none },
        { key: "left_spin", label: p("left_spin"), value: percent(shown.left_spin), digits: 0, unit: "%", note: none },
        {
          key: "star_spin",
          label: p("star_spin"),
          value: percent(shown.swallowed_spin),
          digits: 0,
          unit: "%",
          note: none,
        },
        { key: "bumps", label: p("bumps"), value: shown.bumps_each, digits: 1 },
        { key: "heat", label: p("heat"), value: 100 * shown.heat, digits: 0, unit: "%" },
      ]}
    />
  );
}

function DiscPlay({ start }: { start: DiscRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // It waits for Run: the cloud is to be looked at before it changes.
  const { running, setRunning } = useRunning({ initially: false });
  const [course, setCourse] = useState(() => begin(start));
  const { setup, state } = course;
  const shown = figures(setup, state);
  const done = state.steps >= END;

  useFrameLoop(running && !done, (dt) => setCourse(played(course, dt)));

  // A check case's "Set it up": its cloud, after so many steps, held there.
  useCheckSetting("disc", (setting) => {
    const next = begin({
      share_pct: settingNumber(setting, "share_pct", setup.share_pct),
      bounce: settingNumber(setting, "bounce", setup.bounce),
      seed: settingNumber(setting, "seed", setup.seed),
    });
    setRunning(false);
    setCourse(forward(next, settingNumber(setting, "steps", 0)));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.disc.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  /** Run at the end starts the same cloud anew. */
  const run = (on: boolean) => {
    if (on && done) setCourse(begin(setup));
    setRunning(on);
  };
  const toTheEnd = () => {
    setRunning(false);
    setCourse(forward(course, END));
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={run} started={state.steps > 0 && !done} />
          <RestartButton onClick={() => setCourse(begin(setup))} onRunningChange={setRunning} />
          <IconAction
            icon={Dices}
            label={p("dice")}
            variant="secondary"
            onClick={() => setCourse(begin({ ...setup, seed: Math.floor(Math.random() * (MOST_SEED + 1)) }))}
          />
          <Button variant="secondary" size="sm" disabled={done} onClick={toTheEnd}>
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView state={state} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CourseChart marks={course.marks} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.disc.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>
            {p(`status.${stateOf(shown, done)}`, {
              all: n(CLUMPS, 0),
              share: n(setup.share_pct, 0),
              rounds: n(shown.rounds, 1),
              left: n(shown.left, 0),
              same: n(100 * (shown.same_way ?? 0), 0),
              angle: n(shown.angle_deg ?? 0, 0),
            })}
          </StatusLine>
          <DiscSliders setup={setup} onChange={(next) => setCourse(begin({ ...setup, ...next }))} />
          <DiscTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
