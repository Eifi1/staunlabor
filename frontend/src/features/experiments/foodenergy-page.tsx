import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FoodenergyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/foodenergy";
import { ExhibitFrame } from "./exhibit-frame";
import { FoodenergyComputed, FoodenergyModel, FoodenergyTrick } from "./foodenergy-sections";
import { BombView, SceneView } from "./foodenergy-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAR_KG,
  EFFICIENCY,
  figures,
  GRAMS,
  PERSON_KG,
  WAYS,
  type EnergyFigures,
  type FoodName,
  type Setup,
  type Way,
} from "./simulate/foodenergy";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const FOOD_NAMES: readonly FoodName[] = ["chocolate", "butter", "banana", "cucumber"];
/** From the ground to the top in so many seconds, whatever the height; the preview rests there before the next one. */
const RISE_S = 5;
const PREVIEW_ROUND_S = 9;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "grams" | "car_kg" | "person_kg" | "efficiency") => settingNumber(setting, key, current[key]);
  return {
    food: FOOD_NAMES.find((name) => name === setting.food) ?? current.food,
    way: WAYS.find((name) => name === setting.way) ?? current.way,
    grams: n("grams"),
    car_kg: n("car_kg"),
    person_kg: n("person_kg"),
    efficiency: n("efficiency"),
  };
}

/**
 * The energy in food (`experiments.foodenergy`): a portion lifts a car or carries a person up the stairs,
 * from the browser port (`simulate/foodenergy.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function FoodenergyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.foodenergy as FoodenergyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="foodenergy"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.foodenergy.at.bar")}</p>
          <p>{t("experiments.foodenergy.at.page")}</p>
        </>
      }
      whatHappens={<FoodenergyModel />}
      computed={<FoodenergyComputed />}
      sweetSpot={<FoodenergyTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FoodenergyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bar lifts the car, again and again, for the overview. */
export function FoodenergyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.foodenergy as FoodenergyRequest | undefined;
  return start ? <FoodenergyPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is about to happen, is happening or has happened. */
function useStatus(setup: Setup, shown: EnergyFigures, progress: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = (value: number) => formatNumber(value, value < 10 ? 1 : 0, locale);
  const words = { energy: number(shown.energy_kj), height: number(shown.height_m), heat: number(shown.heat_kj) };
  const moment = progress <= 0 ? "ready" : progress < 1 ? "going" : "done";
  return t(`experiments.foodenergy.play.status.${moment}_${setup.way}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** Which food, and what its energy is to do, above the views. */
function Choices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.foodenergy.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("food")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.food}
        onChange={(food: FoodName) => onChange({ food })}
        options={FOOD_NAMES.map((name) => ({ value: name, label: t(`experiments.foodenergy.foods.${name}`) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way: Way) => onChange({ way })}
        options={WAYS.map((name) => ({ value: name, label: p(`ways.${name}`) }))}
      />
    </div>
  );
}

/** The portion, and what it lifts: the car, or the person with the muscles' share. */
function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.foodenergy.play.${key}`);
  const mass = (key: "car_kg" | "person_kg", bounds: readonly [number, number], step: number) => (
    <SliderField
      label={p(key)}
      unit="kg"
      value={setup[key]}
      min={bounds[0]}
      max={bounds[1]}
      step={step}
      digits={0}
      onChange={(v) => onChange({ [key]: clamp(v, bounds) })}
    />
  );
  return (
    <>
      <SliderField
        label={p("grams")}
        unit="g"
        value={setup.grams}
        min={GRAMS[0]}
        max={GRAMS[1]}
        step={5}
        digits={0}
        onChange={(v) => onChange({ grams: clamp(v, GRAMS) })}
      />
      {setup.way === "lift" ? (
        mass("car_kg", CAR_KG, 10)
      ) : (
        <>
          {mass("person_kg", PERSON_KG, 1)}
          <SliderField
            label={p("efficiency")}
            unit="%"
            value={100 * setup.efficiency}
            min={100 * EFFICIENCY[0]}
            max={100 * EFFICIENCY[1]}
            step={1}
            digits={0}
            hint={p("efficiency_hint")}
            onChange={(v) => onChange({ efficiency: clamp(v / 100, EFFICIENCY) })}
          />
        </>
      )}
    </>
  );
}

/** The portion's energy, what it lifts and what else it would do. */
function EnergyTiles({ shown }: { shown: EnergyFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, unit: string, digits = value < 10 ? 1 : 0): Tile => ({
    key,
    label: t(`experiments.foodenergy.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("energy", shown.energy_kj, "kJ"),
        tile("kcal", shown.energy_kcal, "kcal"),
        tile("table", shown.table_kj, "kJ"),
        tile("height", shown.height_m, "m"),
        ...(shown.climb_h === null ? [] : [tile("climb", shown.climb_h, "h")]),
        ...(shown.climb_with_rest_m === null ? [] : [tile("with_rest", shown.climb_with_rest_m, "m")]),
        tile("rest", shown.rest_h, "h"),
        tile("bath", shown.bath_k, "°C", 1),
        tile("petrol", shown.petrol_g, "g"),
        tile("battery", shown.battery_kg, "kg", 2),
      ]}
    />
  );
}

function FoodenergyPlay({ start, preview = false, paused = false }: { start: FoodenergyRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The portion lies whole until the reader sets it off: how high it goes is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [risen, setRisen] = useState(0);
  const progress = Math.min(1, (preview ? risen % PREVIEW_ROUND_S : risen) / RISE_S);
  const shown = figures(setup);
  const status = useStatus(setup, shown, progress);

  useFrameLoop(running, (dt) => {
    setRisen(risen + dt);
    if (!preview && risen + dt >= RISE_S) setRunning(false);
  });

  /** Starts or stops; from the top it begins anew at the ground. */
  const run = (on: boolean) => {
    if (on && progress >= 1) setRisen(0);
    setRunning(on);
  };

  // A check case's "Set it up": its portion, already used up.
  useCheckSetting("foodenergy", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    setRisen(RISE_S);
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} progress={progress} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.foodenergy.play.${key}`);
  const change: Change = (next) => setSetup({ ...setup, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={risen > 0} onRunningChange={run} />
          <RestartButton onClick={() => setRisen(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1" data-no-dock>
            <BombView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.foodenergy.bomb.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={change} />
          <EnergyTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
