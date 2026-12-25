import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CruisingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CruisingComputed, CruisingModel, CruisingTrick } from "./cruising-sections";
import { EnergyChart, SceneView } from "./cruising-views";
import { CHECKS } from "./checks/cruising";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type Car, type CruisingFigures } from "./simulate/cruising";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const SPEED = { lowest: 10, highest: 160 } as const;
const WIND = { lowest: -30, highest: 60 } as const;
const DRAG = { lowest: 0.4, highest: 1.2 } as const;
const MASS = { lowest: 800, highest: 3000 } as const;
const AUX = { lowest: 0, highest: 6 } as const;
/** How far the drawing's road and air go in a second for each km/h, in its own units. */
const PACE = 1.6;
/** The preview's drive: from slow to fast and back, km/h, in so many seconds. */
const PREVIEW = { middle: 85, swing: 45, loop: 12 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The car on its way (`experiments.cruising`): what the tyres and the air cost over
 * 100 km at a steady speed, from the browser port (`simulate/cruising.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CruisingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cruising as CruisingRequest | undefined) ?? null;
  const [chosen, setCar] = useState<Car | null>(null);
  const car = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cruising"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cruising.at.car")}</p>
          <p>{t("experiments.cruising.at.forces")}</p>
          <p>{t("experiments.cruising.at.bar")}</p>
        </>
      }
      whatHappens={<CruisingModel />}
      computed={<CruisingComputed />}
      sweetSpot={<CruisingTrick car={start} />}
    >
      {defaults.isPending || !car ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CruisingPlay car={car} onCar={setCar} />
      )}
    </ExhibitFrame>
  );
}

/** The page's car going faster and slower, over and over, for the overview. */
export function CruisingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cruising as CruisingRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const turn = (2 * Math.PI) / PREVIEW.loop;
  const speed = PREVIEW.middle - PREVIEW.swing * Math.cos(turn * clock);
  const way = PACE * (PREVIEW.middle * clock - (PREVIEW.swing / turn) * Math.sin(turn * clock));
  return <SceneView car={{ ...start, speed_km_h: speed }} road={way} air={way} />;
}

/** Which line the drive calls for: the wind pushes, no wind against the car, or who takes more. */
function statusKey(shown: CruisingFigures): "pushes" | "still" | "tyres" | "equal" | "air" {
  if (Math.abs(shown.air_km_h) < 0.5) return "still";
  if (shown.air_km_h < 0) return "pushes";
  const percent = Math.round(100 * shown.air_share);
  if (percent === 50) return "equal";
  return percent < 50 ? "tyres" : "air";
}

/** The speed, the wind, the car and what runs besides. */
function CruisingSliders({ car, onCar }: { car: Car; onCar: (next: Car) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cruising.play.${key}`);
  const set = (next: Partial<Car>) => onCar({ ...car, ...next });
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={car.speed_km_h}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={1}
        digits={0}
        marks={[50, 100]}
        hint={p("speed_hint")}
        onChange={(v) => set({ speed_km_h: clamp(v, SPEED) })}
      />
      <SliderField
        label={p("wind")}
        unit="km/h"
        value={car.wind_km_h}
        min={WIND.lowest}
        max={WIND.highest}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("wind_hint")}
        onChange={(v) => set({ wind_km_h: clamp(v, WIND) })}
      />
      <SliderField
        label={p("drag")}
        unit="m²"
        value={car.drag_m2}
        min={DRAG.lowest}
        max={DRAG.highest}
        step={0.01}
        digits={2}
        hint={p("drag_hint")}
        onChange={(v) => set({ drag_m2: clamp(v, DRAG) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={car.mass_kg}
        min={MASS.lowest}
        max={MASS.highest}
        step={10}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => set({ mass_kg: clamp(v, MASS) })}
      />
      <SliderField
        label={p("aux")}
        unit="kW"
        value={car.aux_kw}
        min={AUX.lowest}
        max={AUX.highest}
        step={0.1}
        digits={1}
        hint={p("aux_hint")}
        onChange={(v) => set({ aux_kw: clamp(v, AUX) })}
      />
    </>
  );
}

function CruisingTiles({ shown }: { shown: CruisingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cruising.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "total", label: p("total_tile"), value: shown.total_kwh, digits: 1, unit: "kWh" },
        { key: "wind", label: p("wind_tile"), value: shown.wind_kwh, digits: 1, unit: "kWh" },
        { key: "minutes", label: p("minutes_tile"), value: shown.minutes, digits: 0, unit: "min" },
        { key: "wheels", label: p("wheels_tile"), value: shown.wheels_kw, digits: 1, unit: "kW" },
        { key: "equal", label: p("equal_tile"), value: shown.equal_km_h, digits: 0, unit: "km/h" },
        {
          key: "best",
          label: p("best_tile"),
          value: shown.best_km_h,
          digits: 0,
          unit: "km/h",
          note: shown.best_km_h === null ? p("best_none") : undefined,
        },
      ]}
    />
  );
}

function CruisingPlay({ car, onCar }: { car: Car; onCar: (next: Car) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [way, setWay] = useState({ road: 0, air: 0 });
  const shown = figures(car);

  useFrameLoop(running, (dt) =>
    setWay((w) => ({
      road: w.road + dt * PACE * car.speed_km_h,
      air: w.air + dt * PACE * (car.speed_km_h + car.wind_km_h),
    })),
  );

  // A check case's "Set it up": its speed, wind and car.
  useCheckSetting("cruising", (setting) => {
    const n = (key: keyof Car) => settingNumber(setting, key, car[key]);
    onCar({
      speed_km_h: n("speed_km_h"),
      wind_km_h: n("wind_km_h"),
      drag_m2: n("drag_m2"),
      mass_kg: n("mass_kg"),
      aux_kw: n("aux_kw"),
    });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.cruising.play.${key}`, o);
  const air = Math.round(100 * shown.air_share);
  const status = p(`status.${statusKey(shown)}`, {
    speed: formatNumber(car.speed_km_h, 0, locale),
    air: formatNumber(air, 0, locale),
    tyres: formatNumber(100 - air, 0, locale),
  });
  /** A button that drives at a speed the port found, where there is one on the slider. */
  const goTo = (key: string, speed: number | null) => (
    <Button
      variant="secondary"
      size="sm"
      disabled={speed === null || speed > SPEED.highest || speed === car.speed_km_h}
      onClick={() => speed !== null && onCar({ ...car, speed_km_h: speed })}
    >
      {p(key)}
    </Button>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={way.road > 0} />
          {goTo("equal", shown.equal_km_h)}
          {goTo("best", shown.best_km_h)}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView car={car} road={way.road} air={way.air} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyChart car={car} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cruising.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CruisingSliders car={car} onCar={onCar} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CruisingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
