import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HulahoopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hulahoop";
import { ExhibitFrame } from "./exhibit-frame";
import { HulahoopComputed, HulahoopModel, HulahoopTrick } from "./hulahoop-sections";
import { LiftChart, RateChart, SceneView, TRACE_S, type Moment } from "./hulahoop-views";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ended,
  figures,
  launched,
  settled,
  share,
  step,
  wobble,
  type Body,
  type HulaFigures,
  type Setup,
  type State,
} from "./simulate/hulahoop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the beat, 1/s, the swing and the hoop across, cm, the launch in per cent of the beat. */
const BEAT = { lowest: 0.5, highest: 3 } as const;
const SWING_CM = { lowest: 1, highest: 10 } as const;
const HOOP_CM = { lowest: 60, highest: 120 } as const;
const LAUNCH = { lowest: 0, highest: 200 } as const;
/** Real time, and a quarter of it: at two rounds a second the eye does not follow the point of touch. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The overview's card runs at this share of real time. */
const PREVIEW_SPEED = 0.4;
/** The curve keeps a point every so many seconds. */
const TRACE_STEP_S = 0.05;
/** A paused twin shows a change this many seconds later. */
const LATER_S = 30;
/** In step, and at its height: the swing about the beat as a share of it, and how near, m. */
const IN_STEP = 0.05;
const NEAR_M = 0.01;

const BODIES: readonly Body[] = ["hourglass", "cone", "straight"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rate = (y: State) => y[1] / (2 * Math.PI);

/** The live run: where it stands, its time in seconds and the hoop's rounds lately. */
interface Run {
  y: State;
  seconds: number;
  trace: readonly Moment[];
}

/** A run begun at `y`, its curve level for the seconds before. */
const begun = (y: State): Run => ({
  y,
  seconds: 0,
  trace: [
    [-TRACE_S, rate(y)],
    [0, rate(y)],
  ],
});

/** `seconds` on, or up to the run's end, a point of the curve every `TRACE_STEP_S`. */
function onward(s: Setup, from: Run, seconds: number): Run {
  let { y } = from;
  let now = from.seconds;
  const trace = [...from.trace];
  const pieces = Math.max(1, Math.round(seconds / TRACE_STEP_S));
  for (let i = 1; i <= pieces && ended(s, y) === null; i++) {
    y = step(s, y, seconds / pieces);
    now = from.seconds + (i * seconds) / pieces;
    // The newest point moves along until it is a whole step from the one before it.
    const { length } = trace;
    if (length > 2 && trace[length - 1][0] - trace[length - 2][0] < TRACE_STEP_S) trace.pop();
    trace.push([now, rate(y)]);
  }
  // One point from before the window stays, so the curve reaches its edge.
  const first = trace.findIndex(([at]) => at > now - TRACE_S);
  return { y, seconds: now, trace: trace.slice(Math.max(0, first - 1)) };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    beat_hz: settingNumber(setting, "beat_hz", current.beat_hz),
    swing_m: settingNumber(setting, "swing_m", current.swing_m),
    hoop_m: settingNumber(setting, "hoop_m", current.hoop_m),
    launch: settingNumber(setting, "launch", current.launch),
    body: BODIES.find((body) => body === setting.body) ?? current.body,
  };
}

/**
 * The hoop that does not fall (`experiments.hulahoop`): a tailor's dummy whose middle swings in a
 * small circle, and a hoop that rolls round it, falls into step and hangs at its height, or does not,
 * from the browser port (`simulate/hulahoop.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function HulahoopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hulahoop as HulahoopRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hulahoop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hulahoop.at.hoop")}</p>
          <p>{t("experiments.hulahoop.at.dummy")}</p>
          <p>{t("experiments.hulahoop.at.you")}</p>
        </>
      }
      whatHappens={<HulahoopModel />}
      computed={<HulahoopComputed />}
      sweetSpot={<HulahoopTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HulahoopPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The hoop in step round the dummy, slowed down, for the overview. */
export function HulahoopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hulahoop as HulahoopRequest | undefined;
  return start ? <HulahoopPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line tells what is seen: how a run ended, or what the hoop is doing. */
function sayingOf(setup: Setup, shown: HulaFigures, y: State): string {
  const end = ended(setup, y);
  if (end === "off" || end === "up") return end;
  if (setup.body === "straight") return end ? "down_straight" : "straight";
  if (setup.body === "cone") return end ? "down_cone" : share(setup, y[2]) > 1 ? "cone_up" : "cone_down";
  if (shown.level_m === null) return end ? "down_beat" : "beat";
  if (end) return "down_late";
  const off = wobble(setup, y);
  if (off > IN_STEP) return off < shown.fastest - 1 ? "swings" : "out";
  return Math.abs(y[2] - shown.level_m) < NEAR_M ? "holds" : "finding";
}

/** The beat, the swing, the hoop and its launch. */
function HulahoopSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hulahoop.play.${key}`);
  return (
    <>
      <SliderField
        label={p("beat")}
        unit="1/s"
        value={setup.beat_hz}
        min={BEAT.lowest}
        max={BEAT.highest}
        step={0.05}
        digits={2}
        marks={[2]}
        hint={p("beat_hint")}
        onChange={(v) => onSetup({ beat_hz: clamp(v, BEAT.lowest, BEAT.highest) })}
      />
      <SliderField
        label={p("swing")}
        unit="cm"
        value={setup.swing_m * 100}
        min={SWING_CM.lowest}
        max={SWING_CM.highest}
        step={0.5}
        digits={1}
        marks={[3]}
        hint={p("swing_hint")}
        onChange={(v) => onSetup({ swing_m: clamp(v, SWING_CM.lowest, SWING_CM.highest) / 100 })}
      />
      <SliderField
        label={p("hoop")}
        unit="cm"
        value={setup.hoop_m * 100}
        min={HOOP_CM.lowest}
        max={HOOP_CM.highest}
        step={1}
        digits={0}
        marks={[80]}
        hint={p("hoop_hint")}
        onChange={(v) => onSetup({ hoop_m: clamp(v, HOOP_CM.lowest, HOOP_CM.highest) / 100 })}
      />
      <SliderField
        label={p("launch")}
        unit="%"
        value={setup.launch * 100}
        min={LAUNCH.lowest}
        max={LAUNCH.highest}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("launch_hint")}
        onChange={(v) => onSetup({ launch: clamp(v, LAUNCH.lowest, LAUNCH.highest) / 100 })}
      />
    </>
  );
}

/** What is seen, and the numbers of the setting. */
function HulahoopReadout({ setup, shown, now }: { setup: Setup; shown: HulaFigures; now: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.hulahoop.play.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const cone = setup.body === "cone";
  const height = cone ? shown.tipping_m : shown.level_m;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${sayingOf(setup, shown, now)}`, {
          beat: n(setup.beat_hz, 2),
          depth: n(-100 * (shown.level_m ?? 0), 1),
          least: n(shown.least_hz ?? 0, 2),
        })}
      </p>
      <Figures
        tiles={[
          {
            key: "height",
            label: p(cone ? "tipping" : "level"),
            // Nothing is −0.0 below the waist.
            value: height === null ? null : -100 * height + 0,
            digits: 1,
            unit: "cm",
            note: height === null ? p("nowhere") : cone ? p("tipping_note") : undefined,
          },
          { key: "least", label: p("least"), value: shown.least_hz, digits: 2, unit: "1/s" },
          { key: "push", label: p("push"), value: shown.push, digits: 1, note: p("push_note") },
          { key: "lag", label: p("lag"), value: -shown.lag_deg, digits: 1, unit: "°" },
          { key: "period", label: p("period"), value: shown.swing_s, digits: 1, unit: "s" },
          { key: "slowest", label: p("slowest"), value: 100 * shown.slowest, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function HulahoopPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [run, setRun] = useState<Run>(() => begun(settled(setup)));
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = useMemo(() => figures(setup), [setup]);
  const over = ended(setup, run.y) !== null;

  useFrameLoop(running && !over, (dt) => setRun(onward(setup, run, dt * (preview ? PREVIEW_SPEED : speed))));

  /** `next` from `from`: a running twin goes on from there, a paused one is shown half a minute later. */
  const go = (next: Setup, from: Run) => {
    setRun(running ? from : onward(next, from, LATER_S));
    onSetup?.(next);
  };
  /** Another beat, swing or size meets the hoop as it goes; another launch or body, or a hoop that
   *  has fallen, begins anew. */
  const change = (next: Partial<Setup>) => {
    const wanted = { ...setup, ...next };
    const anew = over || next.launch !== undefined || next.body !== undefined;
    go(wanted, anew ? begun(launched(wanted)) : run);
  };

  // A check case's "Set it up": its setting, the hoop launched as it says.
  useCheckSetting("hulahoop", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    go(next, begun(launched(next)));
    return true;
  });

  const scene = <SceneView setup={setup} now={run.y} fallen={over} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.hulahoop.play.${key}`);
  const launch = () => {
    setRun(begun(launched(setup)));
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={launch}>
            {p("throw")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("body")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.body}
            onChange={(body: Body) => change({ body })}
            options={BODIES.map((body) => ({ value: body, label: p(`body_${body}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LiftChart setup={setup} z={run.y[2]} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hulahoop.chart.lift_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateChart trace={run.trace} beat={setup.beat_hz} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hulahoop.chart.rate_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HulahoopSliders setup={setup} onSetup={change} />
          <HulahoopReadout setup={setup} shown={shown} now={run.y} />
        </div>
      </div>
    </WidgetCard>
  );
}
