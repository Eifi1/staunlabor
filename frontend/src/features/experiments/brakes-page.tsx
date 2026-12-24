import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BrakesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BrakesComputed, BrakesModel, BrakesTrick } from "./brakes-sections";
import { GripChart, SceneView, SpeedChart } from "./brakes-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/brakes";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BRAKES, figures, ROADS, type Brakes, type BrakesFigures, type Cars, type Road } from "./simulate/brakes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: both speeds in km/h, the reaction in seconds. */
const SLOW_KMH = { lowest: 20, highest: 120 } as const;
const MORE_KMH = { lowest: 5, highest: 50 } as const;
const REACTION_S = { lowest: 0, highest: 3 } as const;
const ROAD_NAMES = Object.keys(ROADS) as Road[];
/** How long the preview shows both cars standing before it begins again, in seconds. */
const PREVIEW_HOLD_S = 2.5;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The cars a check case asks for, over the reader's. */
function carsFrom(cars: Cars, setting: CheckSetting): Cars {
  const n = (key: "slow_kmh" | "more_kmh" | "reaction_s") => settingNumber(setting, key, cars[key]);
  return {
    slow_kmh: n("slow_kmh"),
    more_kmh: n("more_kmh"),
    reaction_s: n("reaction_s"),
    road: ROAD_NAMES.find((road) => road === setting.road) ?? cars.road,
    brakes: BRAKES.find((brakes) => brakes === setting.brakes) ?? cars.brakes,
  };
}

/**
 * Twice as fast, four times as far (`experiments.brakes`): two cars brake for
 * the same ball, one a little faster, from the browser port
 * (`simulate/brakes.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function BrakesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.brakes as BrakesRequest | undefined) ?? null;
  const [chosen, setCars] = useState<Cars | null>(null);
  const cars = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="brakes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.brakes.at.cars")}</p>
          <p>{t("experiments.brakes.at.reaction")}</p>
          <p>{t("experiments.brakes.at.wheels")}</p>
        </>
      }
      whatHappens={<BrakesModel />}
      computed={<BrakesComputed />}
      sweetSpot={<BrakesTrick cars={start} />}
    >
      {defaults.isPending || !cars ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BrakesPlay cars={cars} onCars={setCars} />
      )}
    </ExhibitFrame>
  );
}

/** Both cars braking, again and again, for the overview. */
export function BrakesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const cars = defaults.data?.brakes as BrakesRequest | undefined;
  const loop = cars ? figures(cars).fast.stop_s + PREVIEW_HOLD_S : 1;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % loop));
  return cars ? <SceneView cars={cars} shown={figures(cars)} time={clock} /> : <PreviewPending />;
}

/** Both speeds and the drivers' reaction. */
function BrakesSliders({ cars, onCars }: { cars: Cars; onCars: (next: Partial<Cars>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.brakes.play.${key}`);
  return (
    <>
      <SliderField
        label={p("slow")}
        unit="km/h"
        value={cars.slow_kmh}
        min={SLOW_KMH.lowest}
        max={SLOW_KMH.highest}
        step={5}
        digits={0}
        marks={[30, 50, 80]}
        hint={p("slow_hint")}
        onChange={(v) => onCars({ slow_kmh: clamp(v, SLOW_KMH) })}
      />
      <SliderField
        label={p("more")}
        unit="km/h"
        value={cars.more_kmh}
        min={MORE_KMH.lowest}
        max={MORE_KMH.highest}
        step={5}
        digits={0}
        marks={[10, 20]}
        hint={p("more_hint")}
        onChange={(v) => onCars({ more_kmh: clamp(v, MORE_KMH) })}
      />
      <SliderField
        label={p("reaction")}
        unit="s"
        value={cars.reaction_s}
        min={REACTION_S.lowest}
        max={REACTION_S.highest}
        step={0.1}
        digits={1}
        marks={[1, 2]}
        hint={p("reaction_hint")}
        onChange={(v) => onCars({ reaction_s: clamp(v, REACTION_S) })}
      />
    </>
  );
}

/** The road, and whether the wheels are kept from locking. */
function BrakesChoices({ cars, onCars }: { cars: Cars; onCars: (next: Partial<Cars>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.brakes.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("road")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={cars.road}
        onChange={(road: Road) => onCars({ road })}
        options={ROAD_NAMES.map((road) => ({ value: road, label: p(`roads.${road}`) }))}
      />
      <ToggleGroup
        label={p("brakes")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={cars.brakes}
        onChange={(brakes: Brakes) => onCars({ brakes })}
        options={BRAKES.map((brakes) => ({ value: brakes, label: p(`kinds.${brakes}`) }))}
      />
      <p className="text-caption text-muted">{p(`kinds.${cars.brakes}_note`)}</p>
    </div>
  );
}

/** What is seen, and the figures, under the sliders. */
function BrakesReadout({ cars, shown, over }: { cars: Cars; shown: BrakesFigures; over: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.brakes.play.${key}`, o);
  const ending = shown.unbraked ? "unbraked" : "rest";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${over ? ending : "drive"}`, {
          slow: formatNumber(cars.slow_kmh, 0, locale),
          way: formatNumber(shown.slow.stop_m, 1, locale),
          rest: formatNumber(shown.rest_kmh, 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "rest", label: p("rest_tile"), value: shown.rest_kmh, digits: 1, unit: "km/h" },
          { key: "floor", label: p("floor_tile"), value: shown.floor_kmh, digits: 1, unit: "km/h" },
          { key: "further", label: p("further_tile"), value: shown.further_m, digits: 1, unit: "m" },
          { key: "ratio", label: p("ratio_tile"), value: shown.braking_ratio, digits: 2, unit: "×" },
          { key: "slows", label: p("slows_tile"), value: shown.deceleration, digits: 1, unit: "m/s²" },
          { key: "slip", label: p("slip_tile"), value: 100 * shown.slip, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function BrakesPlay({ cars, onCars }: { cars: Cars; onCars: (next: Cars) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(0);
  const shown = figures(cars);
  const end = shown.fast.stop_s;
  const over = clock >= end;

  useFrameLoop(running && !over, (dt) => setClock((c) => Math.min(end, c + dt)));

  /** Any change sends both cars back to where the drivers see the ball. */
  const change = (next: Partial<Cars>) => {
    setClock(0);
    onCars({ ...cars, ...next });
  };

  // A check case's "Set it up": its speeds, reaction, road and brakes, driven to the end at once.
  useCheckSetting("brakes", (setting) => {
    const next = carsFrom(cars, setting);
    onCars(next);
    setClock(figures(next).fast.stop_s);
    return true;
  });

  const p = (key: string) => t(`experiments.brakes.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <BrakesChoices cars={cars} onCars={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView cars={cars} shown={shown} time={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart cars={cars} shown={shown} time={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.brakes.chart.speed_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GripChart cars={cars} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.brakes.chart.grip_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BrakesSliders cars={cars} onCars={change} />
          <BrakesReadout cars={cars} shown={shown} over={over} />
        </div>
      </div>
    </WidgetCard>
  );
}
