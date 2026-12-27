import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { LandslideRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/landslide";
import { ExhibitFrame } from "./exhibit-frame";
import { LandslideComputed, LandslideModel, LandslideTrick } from "./landslide-sections";
import { FactorChart, factorText, SceneView, useSlopeWords } from "./landslide-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  COHESION_KPA,
  DENSITY,
  END_DAYS,
  figures,
  FRICTION_DEG,
  levelM,
  moment,
  RAIN_DAYS,
  RAIN_MM,
  SLOPE_DEG,
  SOIL_M,
  type Moment,
  type Setup,
  type SlopeFigures,
} from "./simulate/landslide";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The buttons' slopes: the roots measured in a slide near Cincinnati, kPa, and a gentle slope, degrees. */
const ROOTS_KPA = 5.7;
const GENTLE_DEG = 18;
/** How long the slide takes in the drawing, in the clock's days, which run one a second: for the eye alone. */
const SLIP_DAYS = 0.6;
/** Where the preview starts, days, the soil half way down; and how long it stands before the rain begins anew. */
const PREVIEW_DAY = 4.4;
const REST_DAYS = 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The slope and the rain a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    slope_deg: n("slope_deg"),
    soil_m: n("soil_m"),
    friction_deg: n("friction_deg"),
    cohesion_kpa: n("cohesion_kpa"),
    density: n("density"),
    rain_mm: n("rain_mm"),
  };
}

/** The day the clock stops: once the soil has slid, or at the fortnight's end. */
const lastDay = (f: SlopeFigures) => (f.slide_day === null ? END_DAYS : f.slide_day + SLIP_DAYS);

/** The slope on a day: once it slides, its water stays as it was then. */
function momentOn(setup: Setup, f: SlopeFigures, day: number): Moment {
  return moment(setup, levelM(setup, Math.min(day, f.slide_day ?? END_DAYS)));
}

const slipOn = (f: SlopeFigures, day: number) =>
  f.slide_day === null ? 0 : clamp((day - f.slide_day) / SLIP_DAYS, [0, 1]);

/**
 * The slope after the rain (`experiments.landslide`): soil on rock, seven days of rain and seven without, from the browser port
 * (`simulate/landslide.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LandslidePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.landslide as LandslideRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="landslide"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.landslide.at.slope")}</p>
          <p>{t("experiments.landslide.at.page")}</p>
          <p>{t("experiments.landslide.at.no_guide")}</p>
        </>
      }
      whatHappens={<LandslideModel />}
      computed={<LandslideComputed />}
      sweetSpot={<LandslideTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LandslidePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The slope that slides in the rain, again and again, for the overview. */
export function LandslidePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = defaults.data?.landslide as LandslideRequest | undefined;
  const [day, setDay] = useState(PREVIEW_DAY);
  const f = useMemo(() => (setup ? figures(setup) : null), [setup]);
  const end = f ? lastDay(f) : END_DAYS;
  useFrameLoop(!paused, (dt) => setDay((d) => (d + dt > end + REST_DAYS ? 0 : d + dt)));
  if (!setup || !f) return <PreviewPending />;
  const shown = Math.min(day, end);
  return <SceneView setup={setup} day={shown} now={momentOn(setup, f, shown)} slip={slipOn(f, shown)} />;
}

/** What the reader is told: how the slope stands on this day, and once the rain is over, why it held. */
function useStatus(setup: Setup, f: SlopeFigures, day: number, now: Moment): string {
  const { say, locale } = useSlopeWords();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (f.critical_m === 0) return say("play.status.too_steep", { factor: factorText(f.dry, locale) });
  if (f.slide_day !== null && day >= f.slide_day) {
    return say("play.status.slid", { day: n(f.slide_day, 1), level: n(now.level_m, 2) });
  }
  const holds = say("play.status.holds", { day: n(day, 1), factor: factorText(now.factor, locale) });
  if (day < RAIN_DAYS) return holds;
  if (setup.rain_mm === 0) return `${holds} ${say("play.status.no_rain")}`;
  if (f.critical_m === null) return `${holds} ${say("play.status.even_full")}`;
  const why = f.steady_m > f.critical_m ? "too_short" : "too_little";
  return `${holds} ${say(`play.status.${why}`, { level: n(f.critical_m, 2) })}`;
}

interface PartProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The rain, the slope, the roots, and the soil. */
function SlopeSliders({ setup, onSetup }: PartProps) {
  const { say } = useSlopeWords();
  const slider = (
    key: keyof Setup,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
    name: string,
  ) => (
    <SliderField
      label={say(`play.${name}`)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={say(`play.${name}_hint`)}
      onChange={(v) => onSetup({ [key]: clamp(v, range) })}
    />
  );
  return (
    <>
      {slider("rain_mm", "mm", RAIN_MM, 5, 0, "rain")}
      {slider("slope_deg", "°", SLOPE_DEG, 1, 0, "slope")}
      {slider("cohesion_kpa", "kPa", COHESION_KPA, 0.1, 1, "roots")}
      {slider("soil_m", "m", SOIL_M, 0.01, 2, "soil")}
      {slider("friction_deg", "°", FRICTION_DEG, 1, 0, "friction")}
      {slider("density", "t/m³", DENSITY, 0.1, 1, "density")}
    </>
  );
}

function SlopeTiles({ f }: { f: SlopeFigures }) {
  const { say } = useSlopeWords();
  const p = (key: string) => say(`play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "dry", label: p("dry_tile"), value: f.dry, digits: 2 },
        { key: "full", label: p("full_tile"), value: f.full, digits: 2 },
        {
          key: "critical",
          label: p("critical_tile"),
          value: f.critical_m,
          digits: 2,
          unit: "m",
          note: f.critical_m === null ? p("critical_none") : undefined,
        },
        { key: "peak", label: p("peak_tile"), value: f.peak_m, digits: 2, unit: "m", note: p("peak_note") },
        {
          key: "steepest_dry",
          label: p("steepest_dry_tile"),
          value: f.steepest_dry_deg,
          digits: 1,
          unit: "°",
          note: f.steepest_dry_deg === null ? p("steepest_none") : undefined,
        },
        {
          key: "steepest_full",
          label: p("steepest_full_tile"),
          value: f.steepest_full_deg,
          digits: 1,
          unit: "°",
          note: f.steepest_full_deg === null ? p("steepest_none") : undefined,
        },
      ]}
    />
  );
}

function LandslidePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { say } = useSlopeWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [day, setDay] = useState(0);
  const f = useMemo(() => figures(setup), [setup]);
  const now = momentOn(setup, f, day);
  const end = lastDay(f);
  const status = useStatus(setup, f, day, now);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, day + dt);
    setDay(next);
    if (next >= end) setRunning(false);
  });

  /** Another slope or another rain: dry soil again, and the clock at rest. */
  const set = (next: Partial<Setup>) => {
    setRunning(false);
    setDay(0);
    onSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its slope and rain, before the first drop.
  useCheckSetting("landslide", (setting) => {
    set(setupFrom(setup, setting));
    return true;
  });

  /** On from where it is; at the end from the dry slope. */
  const go = (on: boolean) => {
    if (on && day >= end) setDay(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={day > 0 && day < end} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set({ cohesion_kpa: 0 })}>
            {p("bare")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ cohesion_kpa: ROOTS_KPA })}>
            {p("rooted")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ slope_deg: GENTLE_DEG })}>
            {p("gentle")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} day={day} now={now} slip={slipOn(f, day)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <FactorChart setup={setup} f={f} day={day} />
            <figcaption className="text-center text-caption text-muted">{say("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types a day is not overtaken by the clock. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("day")}
              unit={p("day_unit")}
              value={Math.min(day, END_DAYS)}
              min={0}
              max={END_DAYS}
              step={0.1}
              digits={1}
              hint={p("day_hint")}
              onChange={(v) => {
                setRunning(false);
                setDay(clamp(v, [0, END_DAYS]));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SlopeSliders setup={setup} onSetup={set} />
          <SlopeTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
