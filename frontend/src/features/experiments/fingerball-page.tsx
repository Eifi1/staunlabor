import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FingerballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fingerball";
import { ExhibitFrame } from "./exhibit-frame";
import { FingerballComputed, FingerballModel, FingerballTrick } from "./fingerball-sections";
import { BallView, RunChart, type Moment } from "./fingerball-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  run,
  type Build,
  type FingerballFigures,
  type FingerballRun,
  type Setup,
} from "./simulate/fingerball";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: turns a second, the ball in cm, the rubbed patch and the fingertip in mm, the lean in degrees. */
const SPIN_HZ = { lowest: 0, highest: 15 } as const;
const DIAMETER_CM = { lowest: 5, highest: 50 } as const;
const PATCH_MM = { lowest: 0, highest: 8 } as const;
const TIP_MM = { lowest: 0, highest: 20 } as const;
const LEAN_DEG = { lowest: 0.1, highest: 10 } as const;
/** How fast the twin's clock runs: a tenth, a quarter and real time, a quarter at first. */
const SPEEDS = [0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview shows the end of the page's run at a quarter of its pace, from `from` seconds on, and rests `rest`
 *  seconds of the run's clock where the ball has slipped off. */
const PREVIEW = { rate: 0.25, from: 6, rest: 0.25 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "build">) => settingNumber(setting, key, current[key]);
  return {
    spin_hz: n("spin_hz"),
    diameter_m: n("diameter_m"),
    build: setting.build === "solid" ? "solid" : setting.build === "shell" ? "shell" : current.build,
    tip_m: n("tip_m"),
    patch_m: n("patch_m"),
    lean_deg: n("lean_deg"),
  };
}

/** Where `r` stands at `clock` seconds, straight across between two samples. */
function momentAt(r: FingerballRun, clock: number): Moment {
  const last = r.times_s.length - 1;
  const t = Math.min(clock, r.times_s[last]);
  const every = last > 0 ? r.times_s[1] - r.times_s[0] : 1;
  const i = Math.min(Math.max(0, last - 1), Math.floor(t / every));
  const next = Math.min(last, i + 1);
  const width = r.times_s[next] - r.times_s[i];
  const share = width > 0 ? clamp((t - r.times_s[i]) / width, 0, 1) : 0;
  const mix = (values: number[]) => values[i] + share * (values[next] - values[i]);
  return { t, x: mix(r.x), y: mix(r.y), lean: mix(r.leans_deg), spin: mix(r.spins_hz), turns: mix(r.turns) };
}

/**
 * The ball on a fingertip (`experiments.fingerball`): a ball spun on a finger held still, slower and slower until it
 * leans over and slips off, from the browser port (`simulate/fingerball.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function FingerballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fingerball as FingerballRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fingerball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fingerball.at.ball")}</p>
          <p>{t("experiments.fingerball.at.finger")}</p>
        </>
      }
      whatHappens={<FingerballModel />}
      computed={<FingerballComputed />}
      sweetSpot={<FingerballTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FingerballPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's ball wobbling and slipping off, again and again, for the overview. */
export function FingerballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fingerball as FingerballRequest | undefined;
  return start ? <FingerballPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The ball, the finger and the start, what is seen and the figures, in the column beside the views. */
function FingerballControls({
  setup,
  onSetup,
  shown,
  fell,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: FingerballFigures;
  fell: number | null;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fingerball.play.${key}`);
  const turns = p("turns_unit");
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  // Let go far askew, the ball can slip while it still spins above the least: that time never comes, so none is shown.
  const slipsBefore = fell !== null && shown.above_s !== null && fell < shown.above_s;
  return (
    <>
      <SliderField
        label={p("spin")}
        unit={turns}
        value={setup.spin_hz}
        min={SPIN_HZ.lowest}
        max={SPIN_HZ.highest}
        step={0.1}
        digits={1}
        marks={shown.least_hz <= SPIN_HZ.highest ? [shown.least_hz] : []}
        readoutClassName="w-36"
        hint={p("spin_hint")}
        onChange={(v) => set({ spin_hz: clamp(v, SPIN_HZ.lowest, SPIN_HZ.highest) })}
      />
      <SliderField
        label={p("diameter")}
        unit="cm"
        value={setup.diameter_m * 100}
        min={DIAMETER_CM.lowest}
        max={DIAMETER_CM.highest}
        step={0.1}
        digits={1}
        marks={[6.7, 24]}
        hint={p("diameter_hint")}
        onChange={(v) => set({ diameter_m: clamp(v, DIAMETER_CM.lowest, DIAMETER_CM.highest) / 100 })}
      />
      <SliderField
        label={p("patch")}
        unit="mm"
        value={setup.patch_m * 1000}
        min={PATCH_MM.lowest}
        max={PATCH_MM.highest}
        step={0.1}
        digits={1}
        marks={[3, 6.5]}
        hint={p("patch_hint")}
        onChange={(v) => set({ patch_m: clamp(v, PATCH_MM.lowest, PATCH_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("tip")}
        unit="mm"
        value={setup.tip_m * 1000}
        min={TIP_MM.lowest}
        max={TIP_MM.highest}
        step={0.5}
        digits={1}
        marks={[8]}
        hint={p("tip_hint")}
        onChange={(v) => set({ tip_m: clamp(v, TIP_MM.lowest, TIP_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("lean")}
        unit="°"
        value={setup.lean_deg}
        min={LEAN_DEG.lowest}
        max={LEAN_DEG.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("lean_hint")}
        onChange={(v) => set({ lean_deg: clamp(v, LEAN_DEG.lowest, LEAN_DEG.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "least", label: p("least_tile"), value: shown.least_hz, digits: 1, unit: turns },
          {
            key: "other",
            label: p(setup.build === "shell" ? "solid_tile" : "shell_tile"),
            value: shown.other_hz,
            digits: 1,
            unit: turns,
          },
          { key: "loss", label: p("loss_tile"), value: shown.loss_hz_s, digits: 2, unit: turns },
          {
            key: "above",
            label: p("above_tile"),
            value: slipsBefore ? null : shown.above_s,
            digits: 1,
            unit: "s",
            note: slipsBefore ? p("slips_before") : shown.above_s === null ? p("never") : undefined,
          },
          {
            key: "fell",
            label: p("fell_tile"),
            value: fell,
            digits: 1,
            unit: "s",
            note: fell === null ? p("not_in_a_minute") : undefined,
          },
        ]}
      />
    </>
  );
}

function FingerballPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const first = preview ? PREVIEW.from : 0;
  const [clock, setClock] = useState<number>(first);
  // The clock as the frames add to it: several can come before React draws again.
  const time = useRef<number>(first);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const r = useMemo(() => run(setup), [setup]);
  const shown = figures(setup);
  const end = r.times_s[r.times_s.length - 1];
  const moment = momentAt(r, clock);
  const turning = running && clock < end;

  /** The clock set to `s` seconds into the run. */
  const moveTo = (s: number) => {
    time.current = s;
    setClock(s);
  };

  useFrameLoop(running, (dt) => {
    if (preview) {
      const next = time.current + dt * PREVIEW.rate;
      moveTo(next > end + PREVIEW.rest ? PREVIEW.from : next);
      return;
    }
    moveTo(Math.min(time.current + dt * speed, end));
    if (time.current >= end) setRunning(false);
  });

  /** Another ball, finger or spin: let go afresh. */
  const letGo = (next: Setup) => {
    onSetup?.(next);
    moveTo(0);
    setRunning(true);
  };

  // A check case's "Set it up": its ball and finger, let go afresh.
  useCheckSetting("fingerball", (setting) => {
    if (preview || !onSetup) return false;
    letGo(setupFrom(setup, setting));
    return true;
  });

  const pace = turning ? Math.abs(moment.spin) * (preview ? PREVIEW.rate : speed) : 0;
  const scene = <BallView setup={setup} moment={moment} pace={pace} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.fingerball.play.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const ending = clock < end ? "now" : r.fell_s === null ? "stays" : "fell";
  const values: Record<string, string> = {
    t: n(moment.t, 1),
    spin: n(moment.spin, 1),
    least: n(shown.least_hz, 1),
    lean: n(moment.lean, 1),
  };
  /** Run from the start again where the run has already ended. */
  const play = (on: boolean) => {
    if (on && clock >= end) moveTo(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play} started={clock > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("build")}
            labelPlacement="above"
            size="sm"
            value={setup.build}
            onChange={(v: Build) => letGo({ ...setup, build: v })}
            options={[
              { value: "shell", label: p("shell") },
              { value: "solid", label: p("solid") },
            ]}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RunChart run={r} least={shown.least_hz} moment={moment} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fingerball.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FingerballControls
            setup={setup}
            onSetup={letGo}
            shown={shown}
            fell={r.fell_s}
            status={t(`experiments.fingerball.play.status.${ending}`, values)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
