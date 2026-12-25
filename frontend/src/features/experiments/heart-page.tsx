import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeartRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heart";
import { ExhibitFrame } from "./exhibit-frame";
import { HeartComputed, HeartModel, HeartTrick } from "./heart-sections";
import { HeartView, PressureView, WINDOW_S, type Beat } from "./heart-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AGE_COMPLIANCE,
  AGE_RESISTANCE,
  COMPLIANCE,
  RATE_BPM,
  RESISTANCE,
  SETTLED,
  STROKE_ML,
  drainedMl,
  endOfBeat,
  figures,
  periodS,
  steadyStart,
  type Heart,
  type HeartFigures,
} from "./simulate/heart";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: beats a minute, mL a stroke, mL/mmHg, mmHg·s/mL. */
const RATE = { lowest: 40, highest: 150 } as const;
const STROKE = { lowest: 30, highest: 120 } as const;
const COMPLIANT = { lowest: 0.2, highest: 3 } as const;
const RESIST = { lowest: 0.5, highest: 2.5 } as const;
/** Real time, and a quarter of it to watch the valve. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The longest step a frame takes, seconds: a tab come back from the background
 *  goes on where it was rather than beating through what it missed. */
const LONGEST_FRAME_S = 0.25;
/** The stiff arteries of age (Westerhof et al.): R up by 15 %, C halved. */
const STIFF = { compliance: COMPLIANCE / AGE_COMPLIANCE, resistance: RESISTANCE * AGE_RESISTANCE } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const sameHeart = (a: Heart, b: Heart) => JSON.stringify(a) === JSON.stringify(b);

/** The heart a check case asks for, over the reader's. */
function setupFrom(current: Heart, setting: CheckSetting): Heart {
  const n = (key: "rate" | "stroke" | "compliance" | "resistance") => settingNumber(setting, key, current[key]);
  const three = setting.three === undefined ? current.three : setting.three === "on";
  return { rate: n("rate"), stroke: n("stroke"), compliance: n("compliance"), resistance: n("resistance"), three };
}

/** The run so far: the beats still in the chart's window, the last the one
 *  beating now; the page's clock; whether the next beat is skipped; and the mL
 *  that have flowed on in the beats before the last. */
interface Run {
  beats: Beat[];
  clock: number;
  skipNext: boolean;
  drainedBefore: number;
}

/** The heart beating steadily, the chart's window already full of its beats. */
function steadyRun(heart: Heart): Run {
  const p0 = steadyStart(heart);
  const period = periodS(heart);
  const back = Math.ceil(WINDOW_S / period);
  const beats = Array.from({ length: back + 1 }, (_, k) => ({ heart, p0, skipped: false, start: (k - back) * period }));
  return { beats, clock: 0, skipNext: false, drainedBefore: 0 };
}

/** The heart beating into an empty aorta. */
function emptyRun(heart: Heart): Run {
  return { beats: [{ heart, p0: 0, skipped: false, start: 0 }], clock: 0, skipNext: false, drainedBefore: 0 };
}

/** The run `dt` seconds on: each beat that ends starts the next with the
 *  heart as it is set now, from where the last one left the pressure. */
function advance(run: Run, dt: number, heart: Heart): Run {
  const clock = run.clock + dt;
  const beats = [...run.beats];
  let { skipNext, drainedBefore } = run;
  let last = beats[beats.length - 1];
  while (clock - last.start >= periodS(last.heart)) {
    drainedBefore += drainedMl(last.heart, last.p0, periodS(last.heart), last.skipped);
    last = {
      heart,
      p0: endOfBeat(last.heart, last.p0, last.skipped),
      skipped: skipNext,
      start: last.start + periodS(last.heart),
    };
    skipNext = false;
    beats.push(last);
  }
  const kept = beats.filter((b, i) => i === beats.length - 1 || b.start + periodS(b.heart) >= clock - WINDOW_S);
  return { beats: kept, clock, skipNext, drainedBefore };
}

/**
 * The pulse in the artery (`experiments.heart`): the heart ejects 0.3 s of every
 * beat into the elastic aorta, Frank's Windkessel, and the pressure never drops
 * to naught between beats. From the browser port (`simulate/heart.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HeartPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.heart as HeartRequest | undefined) ?? null;
  const [chosen, setHeart] = useState<Heart | null>(null);
  const heart = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="heart"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heart.at.beat")}</p>
          <p>{t("experiments.heart.at.here")}</p>
          <p>{t("experiments.heart.at.try")}</p>
        </>
      }
      whatHappens={<HeartModel />}
      computed={<HeartComputed />}
      sweetSpot={<HeartTrick heart={heart} />}
    >
      {defaults.isPending || !heart ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeartPlay heart={heart} onHeart={setHeart} />
      )}
    </ExhibitFrame>
  );
}

/** The page's heart beating steadily, for the overview. */
export function HeartPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heart as HeartRequest | undefined;
  return start ? <HeartPlay heart={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: a skipped beat, a pressure still settling, or the steady beat. */
function statusOf(s: Say, heart: Heart, shown: HeartFigures, run: Run, locale: string) {
  const n = (v: number) => formatNumber(v, 0, locale);
  const now = run.beats[run.beats.length - 1];
  if (now.skipped) return s("skipped", { low: n(endOfBeat(now.heart, now.p0, true)) });
  if (!sameHeart(now.heart, heart) || Math.abs(now.p0 - shown.start) > SETTLED * shown.start)
    return s("settling", { p: n(now.p0), target: n(shown.start) });
  return s("steady", { sys: n(shown.systolic), dia: n(shown.diastolic) });
}

/** The presets, the four sliders, the status and the figures, beside the views. */
function HeartControls({
  heart,
  onHeart,
  shown,
  status,
}: {
  heart: Heart;
  onHeart: (next: Heart) => void;
  shown: HeartFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heart.play.${key}`);
  const set = (key: "rate" | "stroke" | "compliance" | "resistance", lo: number, hi: number) => (v: number) =>
    onHeart({ ...heart, [key]: clamp(v, lo, hi) });
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onHeart({ ...heart, compliance: COMPLIANCE, resistance: RESISTANCE })}
        >
          {p("young")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onHeart({ ...heart, ...STIFF })}>
          {p("stiff")}
        </Button>
      </div>
      <SliderField
        label={p("rate")}
        unit={p("rate_unit")}
        value={heart.rate}
        min={RATE.lowest}
        max={RATE.highest}
        step={1}
        digits={0}
        marks={[RATE_BPM]}
        hint={p("rate_hint")}
        onChange={set("rate", RATE.lowest, RATE.highest)}
      />
      <SliderField
        label={p("stroke")}
        unit="ml"
        value={heart.stroke}
        min={STROKE.lowest}
        max={STROKE.highest}
        step={1}
        digits={0}
        marks={[STROKE_ML]}
        hint={p("stroke_hint")}
        onChange={set("stroke", STROKE.lowest, STROKE.highest)}
      />
      <SliderField
        label={p("compliance")}
        unit="ml/mmHg"
        value={heart.compliance}
        min={COMPLIANT.lowest}
        max={COMPLIANT.highest}
        step={0.01}
        digits={2}
        marks={[STIFF.compliance, COMPLIANCE]}
        hint={p("compliance_hint")}
        readoutClassName="w-40"
        onChange={set("compliance", COMPLIANT.lowest, COMPLIANT.highest)}
      />
      <SliderField
        label={p("resistance")}
        unit="mmHg·s/ml"
        value={heart.resistance}
        min={RESIST.lowest}
        max={RESIST.highest}
        step={0.01}
        digits={2}
        marks={[RESISTANCE, STIFF.resistance]}
        hint={p("resistance_hint")}
        readoutClassName="w-44"
        onChange={set("resistance", RESIST.lowest, RESIST.highest)}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "systolic", label: p("systolic_tile"), value: shown.systolic, digits: 0, unit: "mmHg" },
          { key: "diastolic", label: p("diastolic_tile"), value: shown.diastolic, digits: 0, unit: "mmHg" },
          { key: "mean", label: p("mean_tile"), value: shown.mean, digits: 1, unit: "mmHg" },
          { key: "tau", label: p("tau_tile"), value: shown.tau_s, digits: 2, unit: "s" },
          { key: "stored", label: p("stored_tile"), value: shown.stored_ml, digits: 1, unit: "ml" },
          { key: "output", label: p("output_tile"), value: shown.output_l_min, digits: 2, unit: "l/min" },
          { key: "rigid", label: p("rigid_tile"), value: shown.rigid_peak, digits: 0, unit: "mmHg" },
        ]}
      />
    </>
  );
}

function HeartPlay({
  heart,
  onHeart,
  preview = false,
  paused = false,
}: { heart: Heart; onHeart?: (next: Heart) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [run, setRun] = useState<Run>(() => steadyRun(heart));
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = useMemo(() => figures(heart), [heart]);

  useFrameLoop(running, (dt) => {
    setRun((r) => advance(r, Math.min(dt, LONGEST_FRAME_S) * (preview ? 1 : speed), heart));
  });

  // A check case's "Set it up": its heart, beating steadily, running.
  useCheckSetting("heart", (setting) => {
    if (preview || !onHeart) return false;
    const next = setupFrom(heart, setting);
    onHeart(next);
    setRun(steadyRun(next));
    setRunning(true);
    return true;
  });

  const now = run.beats[run.beats.length - 1];
  const t0 = run.clock - now.start;
  const drained = run.drainedBefore + drainedMl(now.heart, now.p0, Math.min(t0, periodS(now.heart)), now.skipped);
  const scene = <HeartView beat={now} t={t0} drained={drained} />;
  if (preview || !onHeart) return scene;

  const p = (key: string) => t(`experiments.heart.play.${key}`);
  const say: Say = (key, o) => t(`experiments.heart.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => setRun(emptyRun(heart))}
            onRunningChange={setRunning}
            labels={{ restart: p("empty") }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={run.skipNext || now.skipped}
            onClick={() => {
              setRun((r) => ({ ...r, skipNext: true }));
              setRunning(true);
            }}
          >
            {p("skip")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("model")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={heart.three ? "three" : "two"}
            onChange={(v: string) => onHeart({ ...heart, three: v === "three" })}
            options={[
              { value: "two", label: p("two") },
              { value: "three", label: p("three") },
            ]}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-lg space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PressureView beats={run.beats} clock={run.clock} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heart.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HeartControls
            heart={heart}
            onHeart={onHeart}
            shown={shown}
            status={statusOf(say, heart, shown, run, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
