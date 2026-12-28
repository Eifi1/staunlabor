import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CraneloadRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/craneload";
import { CraneloadComputed, CraneloadModel, CraneloadTrick } from "./craneload-sections";
import { SwingChart, TrolleyView } from "./craneload-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { at, figures, type Setup } from "./simulate/craneload";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
const ROPE_M = { lowest: 2, highest: 12 } as const;
const SPEED_M_S = { lowest: 0.2, highest: 2 } as const;
const PUSHES = { lowest: 1, highest: 3 } as const;
/** Up to the longest wait the second push of a run by hand comes by itself. */
const WAIT_S = { lowest: 0, highest: 5 } as const;
/** The buttons over the sliders: in one go, and two or three pushes with half a swing of this very rope between them. */
const WAYS = [
  ["one", 1],
  ["half", 2],
  ["three", 3],
] as const;
/** Less swing than this is said to be none to speak of, m: a centimetre to either side. */
const STILL_M = 0.01;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const hundredths = (v: number) => Math.round(100 * v) / 100;
/** The same crane with half a swing between its pushes. */
const inTime = (setup: Setup, pushes: number): Setup => ({
  ...setup,
  pushes,
  wait_s: hundredths(figures(setup).half_s),
});

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { rope_m: n("rope_m"), speed_m_s: n("speed_m_s"), pushes: n("pushes"), wait_s: n("wait_s") };
}

/** What is happening: at rest, between the pushes, and whether the load swings once they are all made. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.craneload.play.status.${key}`, values);
  if (clock === null || clock === 0) return say("ready");
  const now = at(setup, clock);
  if (now.made < setup.pushes) {
    return say(now.ahead_m > 0 ? "ahead" : "behind", {
      made: n(now.made, 0),
      all: n(setup.pushes, 0),
      speed: n(now.trolley_m_s, 2),
      cm: n(100 * Math.abs(now.ahead_m), 0),
    });
  }
  const { left_m: left, one_go_m: one } = figures(setup);
  if (setup.pushes === 1) return say("one", { cm: n(100 * one, 0) });
  return left < STILL_M ? say("still") : say("swings", { cm: n(100 * left, 0), one: n(100 * one, 0) });
}

/** The widest numbers of the sentences that run with the clock. */
function roomOf(setup: Setup, locale: string): Room {
  const cm = formatNumber(100 * figures(setup).one_go_m, 0, locale);
  return { at: "experiments.craneload.play.status", widest: { behind: { cm }, ahead: { cm } } };
}

/**
 * The load hangs still (`experiments.craneload`): a crane's trolley sets off in one, two or three pushes, from the browser port
 * (`simulate/craneload.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CraneloadPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.craneload as CraneloadRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="craneload"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.craneload.at.crane")}</p>
          <p>{t("experiments.craneload.at.wait")}</p>
        </>
      }
      whatHappens={<CraneloadModel setup={setup} />}
      computed={<CraneloadComputed />}
      sweetSpot={<CraneloadTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CraneloadPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Two pushes half a swing apart, again and again, for the overview. */
export function CraneloadPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.craneload as CraneloadRequest | undefined;
  return start ? <CraneloadPlay setup={inTime(start, 2)} preview paused={paused} /> : <PreviewPending />;
}

/** The four sliders: the pushes, the wait between them, the rope and the speed. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.craneload.play.${key}`);
  const slider = (key: keyof Setup, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: setup[key],
    onChange: (v: number) => onSetup({ ...setup, [key]: hundredths(clamp(v, range.lowest, range.highest)) }),
  });
  const pushes = slider("pushes", "", PUSHES);
  return (
    <>
      <SliderField {...pushes} step={1} digits={0} onChange={(v) => pushes.onChange(Math.round(v))} />
      <SliderField {...slider("wait_s", "s", WAIT_S)} step={0.05} digits={2} disabled={setup.pushes === 1} />
      <SliderField {...slider("rope_m", "m", ROPE_M)} step={0.1} digits={1} marks={[5.5]} />
      <SliderField {...slider("speed_m_s", "m/s", SPEED_M_S)} step={0.1} digits={1} />
    </>
  );
}

/** The figures of this crane and of what its pushes leave. */
function RunFigures({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const f = figures(setup);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.craneload.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("half_swing", f.half_s, 2, "s"),
        tile("one_go", 100 * f.one_go_m, 0, "cm"),
        tile("left", 100 * f.left_m, 1, "cm"),
        tile("share", 100 * f.share, 0, "%"),
        tile("lean", f.lean_deg, 1, "°"),
        tile("later", f.later_s, 2, "s"),
      ]}
    />
  );
}

function CraneloadPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { end_s: end } = figures(setup);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(1);
  /** The reader has yet to say when the second push comes. */
  const [asked, setAsked] = useState(false);
  const waiting = asked && clock !== null && clock < setup.wait_s;

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? 1 : speed);
    if (next < end) return setClock(next);
    if (!preview) setRunning(false);
    setClock(preview ? 0 : end);
  });

  /** The trolley sets off; for a reader who asked for reduced motion, straight to the end. */
  const drive = () => {
    const moves = startsRunning();
    setAsked(false);
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) drive();
    else setRunning(next);
  };
  /** Any change: trolley and load stand still again. */
  const change = (next: Setup) => {
    setRunning(false);
    setAsked(false);
    setClock(null);
    onSetup?.(next);
  };
  /** The first push made, the second left to the reader: it has to move, so it does for everyone who asks for it. */
  const byHand = () => {
    change({ ...setup, pushes: 2, wait_s: WAIT_S.highest });
    setAsked(true);
    setClock(0);
    setRunning(true);
  };
  /** The second push, now: the wait is the time since the first. */
  const push = () => {
    setAsked(false);
    setRunning(true);
    onSetup?.({ ...setup, wait_s: hundredths(clamp(clock ?? 0, WAIT_S.lowest, WAIT_S.highest)) });
  };

  // A check case's "Set it up": its rope, speed, pushes and wait.
  useCheckSetting("craneload", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <TrolleyView setup={setup} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.craneload.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={drive}>
            {p("drive")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {WAYS.map(([key, pushes]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change(inTime(setup, pushes))}>
                {p(`ways.${key}`)}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={byHand}>
              {p("by_hand")}
            </Button>
            <Button size="sm" onClick={push} disabled={!waiting}>
              {p("push_now")}
            </Button>
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SwingChart setup={setup} clock={clock ?? 0} until={waiting ? clock : null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.craneload.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={change} />
          {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
          <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={roomOf(setup, locale)}>
            {statusOf(t, setup, clock, locale)}
          </StatusLine>
          <RunFigures setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
