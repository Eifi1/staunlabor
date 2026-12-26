import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { SugarcurveRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sugarcurve";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANSWER,
  END_MIN,
  FASTING_MMOL_L,
  HALF_MIN,
  SUGAR_G,
  course,
  figures,
  type Setup,
  type SugarFigures,
} from "./simulate/sugarcurve";
import { SIDE } from "./stage";
import { SugarcurveComputed, SugarcurveModel, SugarcurveTrick } from "./sugarcurve-sections";
import { BodyView, CourseView } from "./sugarcurve-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons: a sweet drink, the same sugar from slow food, and the drink with insulin held. */
const SCENES = [
  ["drink", { sugar_g: 75, half_min: 56, answer: 1 }],
  ["slow", { sugar_g: 75, half_min: 120, answer: 1 }],
  ["held", { sugar_g: 75, half_min: 56, answer: 0 }],
] as const;
/** How many of the body's minutes pass in one of the reader's seconds. */
const PACES = [5, 15, 60] as const;
type Pace = (typeof PACES)[number];
/** So far under the fasting value the status speaks of a low, mmol/L. */
const LOW_BY = 0.1;
/** The preview: minutes a second, how far it runs, min, and how long it rests at the end, s. */
const PREVIEW = { pace: 15, end: 180, rest_s: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.sugarcurve.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Sugar after a meal (`experiments.sugarcurve`): glucose comes into the blood and insulin answers it, from the browser port
 * (`simulate/sugarcurve.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SugarcurvePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sugarcurve as SugarcurveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sugarcurve"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sugarcurve.at.blood")}</p>
          <p>{t("experiments.sugarcurve.at.you")}</p>
          <p>{t("experiments.sugarcurve.at.nobody")}</p>
        </>
      }
      whatHappens={<SugarcurveModel />}
      computed={<SugarcurveComputed />}
      sweetSpot={<SugarcurveTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SugarcurvePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The blood after the sweet drink, again and again, for the overview. */
export function SugarcurvePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sugarcurve as SugarcurveRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const minutes = useMemo(() => course(start), [start]);
  const [seconds, setSeconds] = useState(0);
  const round = PREVIEW.end / PREVIEW.pace + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setSeconds((was) => (was + dt) % round));
  return <BodyView setup={start} minutes={minutes} clock={Math.min(PREVIEW.end, seconds * PREVIEW.pace)} />;
}

type Outcome = "held" | "near" | "late" | "low" | "back";

/** Which sentence is true of this meal. */
function outcomeOf(setup: Setup, shown: SugarFigures): Outcome {
  if (setup.answer === 0) return "held";
  if (shown.back_min === 0) return "near";
  if (shown.back_min === null) return "late";
  return setup.fasting_mmol_l - shown.low_mmol_l >= LOW_BY ? "low" : "back";
}

function StatusLine({ setup, shown, last }: { setup: Setup; shown: SugarFigures; last: number }) {
  const { p, n } = useWords();
  const values = {
    peak: n(shown.peak_mmol_l, 1),
    at: n(shown.peak_min, 0),
    back: n(shown.back_min ?? 0, 0),
    low: n(shown.low_mmol_l, 1),
    fasting: n(setup.fasting_mmol_l, 1),
    last: n(last, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${outcomeOf(setup, shown)}`, values)}
    </p>
  );
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("sugar")}
        unit="g"
        value={setup.sugar_g}
        min={SUGAR_G[0]}
        max={SUGAR_G[1]}
        step={1}
        digits={0}
        hint={p("sugar_hint")}
        onChange={(v) => onChange({ sugar_g: Math.round(clamp(v, SUGAR_G)) })}
      />
      <SliderField
        label={p("half")}
        unit="min"
        value={setup.half_min}
        min={HALF_MIN[0]}
        max={HALF_MIN[1]}
        step={1}
        digits={0}
        hint={p("half_hint")}
        onChange={(v) => onChange({ half_min: Math.round(clamp(v, HALF_MIN)) })}
      />
      <SliderField
        label={p("answer")}
        unit="%"
        value={Math.round(100 * setup.answer)}
        min={100 * ANSWER[0]}
        max={100 * ANSWER[1]}
        step={5}
        digits={0}
        hint={p("answer_hint")}
        onChange={(v) => onChange({ answer: clamp(Math.round(v) / 100, ANSWER) })}
      />
      <SliderField
        label={p("fasting")}
        unit="mmol/L"
        value={setup.fasting_mmol_l}
        min={FASTING_MMOL_L[0]}
        max={FASTING_MMOL_L[1]}
        step={0.1}
        digits={1}
        hint={p("fasting_hint")}
        onChange={(v) => onChange({ fasting_mmol_l: clamp(v, FASTING_MMOL_L) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: SugarFigures }) {
  const { p, n } = useWords();
  const tiles: Tile[] = [
    {
      key: "peak",
      label: p("peak_tile"),
      value: shown.peak_mmol_l,
      digits: 1,
      unit: "mmol/L",
      note: p("after", { at: n(shown.peak_min, 0) }),
    },
    { key: "later", label: p("later_tile"), value: shown.later_mmol_l, digits: 1, unit: "mmol/L" },
    {
      key: "back",
      label: p("back_tile"),
      value: shown.back_min,
      digits: 0,
      unit: "min",
      note: shown.back_min === null ? p("not_back") : p("back_note"),
    },
    {
      key: "insulin",
      label: p("insulin_tile"),
      value: shown.insulin_mu_l,
      digits: 0,
      unit: "mU/L",
      note: p("after", { at: n(shown.insulin_min, 0) }),
    },
    { key: "urine", label: p("urine_tile"), value: shown.urine_g, digits: 0, unit: "g", note: p("urine_note") },
    { key: "blood", label: p("blood_tile"), value: shown.blood_g, digits: 1, unit: "g", note: p("blood_note") },
    { key: "all", label: p("all_tile"), value: shown.all_mmol_l, digits: 1, unit: "mmol/L", note: p("all_note") },
  ];
  return <Figures tiles={tiles} />;
}

function SugarcurvePlay({ start }: { start: Setup }) {
  const { p, n } = useWords();
  // The meal waits until the reader starts it.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [pace, setPace] = useState<Pace>(PACES[1]);
  /** Since the meal, min. */
  const [clock, setClock] = useState(0);
  const minutes = useMemo(() => course(setup), [setup]);
  const held = useMemo(() => course({ ...setup, answer: 0 }), [setup]);
  const shown = useMemo(() => figures(setup, minutes), [setup, minutes]);

  useFrameLoop(running, (dt) => {
    const next = Math.min(END_MIN, clock + dt * pace);
    setClock(next);
    if (next >= END_MIN) setRunning(false);
  });

  /** Run and Pause; six hours that are over begin again. */
  const go = (on: boolean) => {
    if (on && clock >= END_MIN) setClock(0);
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  const scene = (next: Partial<Setup>) => {
    change(next);
    setClock(0);
    setRunning(true);
  };

  useCheckSetting("sugarcurve", (setting) => {
    change({
      sugar_g: clamp(settingNumber(setting, "sugar_g", setup.sugar_g), SUGAR_G),
      half_min: clamp(settingNumber(setting, "half_min", setup.half_min), HALF_MIN),
      fasting_mmol_l: clamp(settingNumber(setting, "fasting_mmol_l", setup.fasting_mmol_l), FASTING_MMOL_L),
      answer: clamp(settingNumber(setting, "answer", setup.answer), ANSWER),
    });
    setRunning(false);
    setClock(clamp(settingNumber(setting, "clock_min", 0), [0, END_MIN]));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < END_MIN} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SCENES.map(([key, next]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => scene(next)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <BodyView setup={setup} minutes={minutes} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption_body")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CourseView setup={setup} minutes={minutes} held={held} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption_course")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} last={minutes[END_MIN].glucose_mmol_l} />
          {/* The run stops as soon as the reader is in the field, or the next frame would overwrite what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("clock")}
              unit="min"
              value={Math.round(clock)}
              min={0}
              max={END_MIN}
              step={1}
              digits={0}
              onChange={(v) => {
                setRunning(false);
                setClock(Math.round(clamp(v, [0, END_MIN])));
              }}
            />
          </div>
          <Controls setup={setup} onChange={change} />
          <SpeedToggle
            speeds={PACES}
            value={pace}
            onChange={setPace}
            label={p("pace")}
            labelOf={(minutesASecond) => `${n(minutesASecond, 0)} min/s`}
          />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
