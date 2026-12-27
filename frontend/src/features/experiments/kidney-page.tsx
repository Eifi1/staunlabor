import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { KidneyRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kidney";
import { ExhibitFrame } from "./exhibit-frame";
import { KidneyComputed, KidneyModel, KidneyTrick } from "./kidney-sections";
import { CourseView, FilterView } from "./kidney-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  GFR_ML_MIN,
  HEALTHY_ML_MIN,
  HOURS,
  MADE_G,
  SESSIONS,
  WATER_L,
  course,
  figures,
  type KidneyFigures,
  type Setup,
} from "./simulate/kidney";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The four buttons: two kidneys, a donor's one, none, and none with a dialysis three times a week. */
const SCENES = [
  ["two", { gfr_ml_min: HEALTHY_ML_MIN, sessions: 0 }],
  ["one", { gfr_ml_min: 0.7 * HEALTHY_ML_MIN, sessions: 0 }],
  ["none", { gfr_ml_min: 0, sessions: 0 }],
  ["dialysis", { gfr_ml_min: 0, sessions: 3, hours: 4 }],
] as const;
/** How many of the body's days pass in one of the reader's seconds; at a day a second the dialyser lights up once a second at most. */
const PACES = [0.25, 0.5, 1] as const;
type Pace = (typeof PACES)[number];
/** The preview: days a second, how far it runs, d, and how long it rests at the end, s. */
const PREVIEW = { pace: 0.25, end: 1, rest_s: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const halves = (v: number) => Math.round(2 * v) / 2;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.kidney.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * How a kidney cleans the blood (`experiments.kidney`): 180 litres filtered a day, 179 taken back, and the urea that stays out, from the
 * browser port (`simulate/kidney.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function KidneyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kidney as KidneyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="kidney"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kidney.at.blood")}</p>
          <p>{t("experiments.kidney.at.you")}</p>
          <p>{t("experiments.kidney.at.nobody")}</p>
        </>
      }
      whatHappens={<KidneyModel />}
      computed={<KidneyComputed />}
      sweetSpot={<KidneyTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KidneyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A day of two kidneys, again and again, for the overview. */
export function KidneyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kidney as KidneyRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const levels = useMemo(() => course(start), [start]);
  const shown = useMemo(() => figures(start, levels), [start, levels]);
  const [seconds, setSeconds] = useState(0);
  const round = PREVIEW.end / PREVIEW.pace + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setSeconds((was) => (was + dt) % round));
  return (
    <FilterView setup={start} levels={levels} shown={shown} clock={Math.min(PREVIEW.end, seconds * PREVIEW.pace)} />
  );
}

/** What the urea does at this setting. */
function StatusLine({ setup, shown }: { setup: Setup; shown: KidneyFigures }) {
  const { p, n } = useWords();
  const values = {
    start: n(shown.start_mmol_l, 1),
    end: n(shown.end_mmol_l, 1),
    rise: n(shown.rise_mmol_l, 1),
    high: n(shown.high_mmol_l ?? 0, 1),
    low: n(shown.low_mmol_l ?? 0, 1),
  };
  let key = "drift";
  if (setup.sessions > 0) key = "swing";
  else if (setup.gfr_ml_min === 0) key = "climb";
  // As the reader sees them: "from 4.9 to 4.9" would be no change at all.
  else if (values.start === values.high) key = "still";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${key}`, values)}
    </p>
  );
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("gfr")}
        unit="mL/min"
        readoutClassName="w-40"
        value={setup.gfr_ml_min}
        min={GFR_ML_MIN[0]}
        max={GFR_ML_MIN[1]}
        step={0.5}
        digits={1}
        marks={[0.7 * HEALTHY_ML_MIN, HEALTHY_ML_MIN]}
        hint={p("gfr_hint")}
        onChange={(v) => onChange({ gfr_ml_min: clamp(v, GFR_ML_MIN) })}
      />
      <SliderField
        label={p("sessions")}
        unit=""
        value={setup.sessions}
        min={SESSIONS[0]}
        max={SESSIONS[1]}
        step={1}
        digits={0}
        marks={[3]}
        hint={p("sessions_hint")}
        onChange={(v) => onChange({ sessions: Math.round(clamp(v, SESSIONS)) })}
      />
      <SliderField
        label={p("hours")}
        unit="h"
        value={setup.hours}
        min={HOURS[0]}
        max={HOURS[1]}
        step={0.5}
        digits={1}
        disabled={setup.sessions === 0}
        hint={p("hours_hint")}
        onChange={(v) => onChange({ hours: halves(clamp(v, HOURS)) })}
      />
      <SliderField
        label={p("made")}
        unit="g"
        value={setup.made_g}
        min={MADE_G[0]}
        max={MADE_G[1]}
        step={1}
        digits={0}
        hint={p("made_hint")}
        onChange={(v) => onChange({ made_g: Math.round(clamp(v, MADE_G)) })}
      />
      <SliderField
        label={p("water")}
        unit="L"
        value={setup.water_l}
        min={WATER_L[0]}
        max={WATER_L[1]}
        step={1}
        digits={0}
        hint={p("water_hint")}
        onChange={(v) => onChange({ water_l: Math.round(clamp(v, WATER_L)) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: KidneyFigures }) {
  const { p, n } = useWords();
  const tiles: Tile[] = [
    {
      key: "filtered",
      label: p("filtered_tile"),
      value: shown.filtered_l,
      digits: 0,
      unit: "L",
      note: p("filtered_note", { times: n(shown.plasma_times, 0) }),
    },
    { key: "back", label: p("back_tile"), value: shown.back_l, digits: 0, unit: "L" },
    { key: "turns", label: p("turns_tile"), value: shown.water_times, digits: 1, note: p("turns_note") },
    {
      key: "half",
      label: p("half_tile"),
      value: shown.half_h,
      digits: 1,
      unit: "h",
      note: shown.half_h === null ? p("never") : p("half_note"),
    },
    {
      key: "high",
      label: p("high_tile"),
      value: shown.high_mmol_l,
      digits: 1,
      unit: "mmol/L",
      note: shown.high_mmol_l === null ? p("never") : p("high_note"),
    },
    {
      key: "kidneys",
      label: p("kidneys_tile"),
      value: shown.kidneys_week_l,
      digits: 0,
      unit: "L",
      note: p("week_note"),
    },
    {
      key: "dialyser",
      label: p("dialyser_tile"),
      value: shown.dialyser_week_l,
      digits: 0,
      unit: "L",
      note: p("week_note"),
    },
    {
      key: "fallen",
      label: p("fallen_tile"),
      value: shown.fallen === null ? null : 100 * shown.fallen,
      digits: 0,
      unit: "%",
      note: shown.fallen === null ? p("no_dialysis") : undefined,
    },
  ];
  return <Figures tiles={tiles} />;
}

function KidneyPlay({ start }: { start: Setup }) {
  const { p, n } = useWords();
  // The two weeks wait until the reader starts them.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [pace, setPace] = useState<Pace>(PACES[1]);
  /** Since the start, d. */
  const [clock, setClock] = useState(0);
  const levels = useMemo(() => course(setup), [setup]);
  const shown = useMemo(() => figures(setup, levels), [setup, levels]);

  useFrameLoop(running, (dt) => {
    const next = Math.min(DAYS, clock + dt * pace);
    setClock(next);
    if (next >= DAYS) setRunning(false);
  });

  /** Run and Pause; two weeks that are over begin again. */
  const go = (on: boolean) => {
    if (on && clock >= DAYS) setClock(0);
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  const scene = (next: Partial<Setup>) => {
    change(next);
    setClock(0);
    setRunning(true);
  };

  useCheckSetting("kidney", (setting) => {
    change({
      gfr_ml_min: clamp(settingNumber(setting, "gfr_ml_min", setup.gfr_ml_min), GFR_ML_MIN),
      sessions: Math.round(clamp(settingNumber(setting, "sessions", setup.sessions), SESSIONS)),
      hours: halves(clamp(settingNumber(setting, "hours", setup.hours), HOURS)),
      made_g: clamp(settingNumber(setting, "made_g", setup.made_g), MADE_G),
      water_l: clamp(settingNumber(setting, "water_l", setup.water_l), WATER_L),
    });
    setRunning(false);
    setClock(clamp(settingNumber(setting, "days", 0), [0, DAYS]));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < DAYS} onRunningChange={go} />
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
            <FilterView setup={setup} levels={levels} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption_filter")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CourseView setup={setup} levels={levels} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption_course")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} />
          {/* The run stops as soon as the reader is in the field, or the next frame would overwrite what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("clock")}
              unit="d"
              value={Math.round(clock * 10) / 10}
              min={0}
              max={DAYS}
              step={0.1}
              digits={1}
              onChange={(v) => {
                setRunning(false);
                setClock(clamp(v, [0, DAYS]));
              }}
            />
          </div>
          <Controls setup={setup} onChange={change} />
          <SpeedToggle
            speeds={PACES}
            value={pace}
            onChange={setPace}
            label={p("pace")}
            labelOf={(days) => `${n(24 * days, 0)} h/s`}
          />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
