import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TidalpowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tidalpower";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  AREA_KM2,
  begin,
  compare,
  figures,
  RANGE_M,
  seaM,
  TIDE_STEPS,
  TURBINES,
  WAIT_H,
  type Moment,
  type Plant,
  type Waited,
} from "./simulate/tidalpower";
import { SIDE } from "./stage";
import { TidalpowerComputed, TidalpowerModel, TidalpowerTrick } from "./tidalpower-sections";
import { BarrageView, bestWait, CourseChart, hoursAt } from "./tidalpower-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The pace: so many steps of the tide in one of the reader's seconds, a whole tide in 24. */
const STEPS_PER_S = 30;
/** The preview opens so many steps after high water, the turbines just started. */
const PREVIEW_STEPS = 185;

/** A run: its moment, and what is left of a step. */
interface Run {
  now: Moment;
  rest: number;
}

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const fresh = (plant: Plant): Run => ({ now: begin(plant), rest: 0 });

/** The run `dt` of the reader's seconds on: whole steps, the rest kept for the next frame. */
function later(plant: Plant, { now, rest }: Run, dt: number): Run {
  const due = rest + dt * STEPS_PER_S;
  const steps = Math.floor(due);
  return { now: advance(plant, now, steps), rest: due - steps };
}

type Status = "top" | "hold" | "run" | "fill";

/** Around high water the gates stand open as they do on the flood, but nothing fills any more. */
function statusOf(now: Moment): Status {
  return now.phase === "fill" && now.step < TIDE_STEPS / 2 ? "top" : now.phase;
}

/**
 * Power from ebb and flood (`experiments.tidalpower`): a bay shut off at high water, held while the sea falls and let out through
 * turbines, from the browser port (`simulate/tidalpower.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function TidalpowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tidalpower as TidalpowerRequest | undefined) ?? null;
  const [chosen, setPlant] = useState<Plant | null>(null);
  const plant = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tidalpower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tidalpower.at.dam")}</p>
          <p>{t("experiments.tidalpower.at.page")}</p>
        </>
      }
      whatHappens={<TidalpowerModel />}
      computed={<TidalpowerComputed />}
      sweetSpot={<TidalpowerTrick start={start} />}
    >
      {defaults.isPending || !plant ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TidalpowerPlay plant={plant} onPlant={setPlant} />
      )}
    </ExhibitFrame>
  );
}

/** One tide after the other, for the overview. */
export function TidalpowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tidalpower as TidalpowerRequest | undefined;
  return start ? <TidalpowerLoop plant={start} paused={paused} /> : <PreviewPending />;
}

function TidalpowerLoop({ plant, paused = false }: { plant: Plant } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [run, setRun] = useState<Run>(() => ({ now: advance(plant, begin(plant), PREVIEW_STEPS), rest: 0 }));
  useFrameLoop(running, (dt) => setRun((r) => later(plant, r, dt)));
  return <BarrageView plant={plant} now={run.now} />;
}

/** The wait, the tide, the basin and the turbines. */
function TidalpowerSliders({ plant, onChange }: { plant: Plant; onChange: (part: Partial<Plant>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tidalpower.play.${key}`);
  const sliders = [
    { key: "wait", field: "wait_h", ends: WAIT_H, unit: "h", step: 0.1, digits: 1 },
    { key: "range", field: "range_m", ends: RANGE_M, unit: "m", step: 0.1, digits: 1 },
    { key: "area", field: "area_km2", ends: AREA_KM2, unit: "km²", step: 0.1, digits: 1 },
    { key: "turbines", field: "turbines", ends: TURBINES, unit: "", step: 1, digits: 0 },
  ] as const;
  return sliders.map(({ key, field, ends, unit, step, digits }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit={unit}
      value={plant[field]}
      min={ends[0]}
      max={ends[1]}
      step={step}
      digits={digits}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [field]: field === "turbines" ? Math.round(clamp(v, ends)) : clamp(v, ends) })}
    />
  ));
}

/** What a tide comes to as set, and what the best wait would give. */
function TidalpowerTiles({ plant, best }: { plant: Plant; best: Waited }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tidalpower.play.${key}`);
  const whole = useMemo(() => figures(plant), [plant]);
  return (
    <Figures
      tiles={[
        { key: "tide", label: p("tide"), value: whole.tide_mwh, digits: 0, unit: "MWh" },
        { key: "share", label: p("share"), value: 100 * whole.share, digits: 0, unit: "%" },
        { key: "best", label: p("best"), value: best.wait_h, digits: 1, unit: "h" },
        { key: "best_tide", label: p("best_tide"), value: best.tide_mwh, digits: 0, unit: "MWh" },
        { key: "opened", label: p("opened"), value: whole.opened_m, digits: 1, unit: "m" },
        { key: "ran", label: p("ran"), value: whole.ran_h, digits: 1, unit: "h" },
        { key: "mean", label: p("mean"), value: whole.mean_mw, digits: 0, unit: "MW" },
        { key: "year", label: p("year"), value: whole.year_gwh, digits: 0, unit: "GWh" },
      ]}
    />
  );
}

function TidalpowerPlay({ plant, onPlant }: { plant: Plant; onPlant: (next: Plant) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.tidalpower.play.${key}`, values);
  const { running, setRunning } = useRunning({ initially: false });
  const [begun, setBegun] = useState(false);
  const [run, setRun] = useState<Run>(() => fresh(plant));
  const { range_m, area_km2, turbines } = plant;
  // The comparison tries every wait itself, so the one set does not matter to it.
  const best = useMemo(
    () => bestWait(compare({ range_m, area_km2, turbines, wait_h: 0 })),
    [range_m, area_km2, turbines],
  );
  const { now } = run;

  useFrameLoop(running, (dt) => setRun((r) => later(plant, r, dt)));

  /** Another plant: high water again, and nothing moves. */
  const change = (part: Partial<Plant>) => {
    const next = { ...plant, ...part };
    setRunning(false);
    setBegun(false);
    onPlant(next);
    setRun(fresh(next));
  };
  const setRunningAndBegun = (on: boolean) => {
    if (on) setBegun(true);
    setRunning(on);
  };
  /** Opened by hand: the wait is what has passed since high water, and the run goes on. */
  const openNow = () => {
    onPlant({ ...plant, wait_h: clamp(Math.floor(10 * hoursAt(now.step)) / 10, WAIT_H) });
    setRunningAndBegun(true);
  };

  // A check case's "Set it up": its plant at high water.
  useCheckSetting("tidalpower", (setting) => {
    change({
      range_m: settingNumber(setting, "range_m", range_m),
      wait_h: settingNumber(setting, "wait_h", plant.wait_h),
      area_km2: settingNumber(setting, "area_km2", area_km2),
      turbines: settingNumber(setting, "turbines", turbines),
    });
    return true;
  });

  const status = p(`status.${statusOf(now)}`, {
    head: formatNumber(Math.max(0, now.basin_m - seaM(plant, now.step)), 1, locale),
    power: formatNumber(now.power_mw, 0, locale),
    given: formatNumber(now.tide_mwh, 0, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunningAndBegun} started={begun} />
          <RestartButton onClick={() => setRun(fresh(plant))} onRunningChange={setRunningAndBegun} />
          <Button size="sm" variant="secondary" disabled={now.phase !== "hold"} onClick={openNow}>
            {p("open")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-4`}>
          <figure className="space-y-2">
            <BarrageView plant={plant} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CourseChart plant={plant} step={now.step} />
            <figcaption className="text-center text-caption text-muted">{p("course_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <div className="space-y-4">
            <TidalpowerSliders plant={plant} onChange={change} />
          </div>
          <TidalpowerTiles plant={plant} best={best} />
        </div>
      </div>
    </WidgetCard>
  );
}
