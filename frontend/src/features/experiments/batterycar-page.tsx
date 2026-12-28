import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BatterycarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BatterycarComputed, BatterycarModel, BatterycarTrick } from "./batterycar-sections";
import { boxStops, LanesView, MassChart, massText } from "./batterycar-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/batterycar";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BATTERY_WH_KG,
  ELECTRIC,
  ENGINE,
  figures,
  FLIGHT,
  fuelKg,
  GLIDE,
  RANGE_KM,
  SPEED_KM_H,
  type BatterycarFigures,
  type Setup,
  type Vehicle,
} from "./simulate/batterycar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.batterycar.status",
  widest: {
    under_way_car: { km: "000", left: "00.0" },
  },
};

/** The whole way takes so many of the reader's seconds, whatever the range. */
const WAY_S = 8;
/** The preview starts so far along the way, and rests at its end for this share more. */
const PREVIEW = { from: 0.1, until: 1.2 } as const;
const VEHICLES = ["car", "plane"] as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * A kilo of petrol, 23 kilos of battery (`experiments.batterycar`): what the store weighs that takes a car or an aeroplane so far, from
 * the browser port (`simulate/batterycar.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BatterycarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.batterycar as BatterycarRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="batterycar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.batterycar.at.stores")}</p>
          <p>{t("experiments.batterycar.at.page")}</p>
        </>
      }
      whatHappens={<BatterycarModel />}
      computed={<BatterycarComputed />}
      sweetSpot={<BatterycarTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BatterycarPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both cars on their way again and again, for the overview. */
export function BatterycarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.batterycar as BatterycarRequest | undefined;
  return start ? <BatterycarLoop start={start} paused={paused} /> : <PreviewPending />;
}

function BatterycarLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [share, setShare] = useState<number>(PREVIEW.from);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setShare((was) => (was >= PREVIEW.until ? 0 : was + dt / WAY_S)));
  return <LanesView setup={start} shown={shown} share={share} />;
}

/** What the sliders set: everything but the vehicle. */
type Numbers = Omit<Setup, "vehicle">;

/** The range, the battery, both drives' shares, and the car's speed or the aeroplane's glide. */
function BatterycarSliders({ setup, onChange }: { setup: Setup; onChange: (part: Partial<Numbers>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.batterycar.play.${key}`);
  const sliders = [
    { key: "range_km", ends: RANGE_KM, times: 1, unit: "km", step: 10, digits: 0 },
    { key: "battery_wh_kg", ends: BATTERY_WH_KG, times: 1, unit: "Wh/kg", step: 1, digits: 0 },
    { key: "electric", ends: ELECTRIC, times: 100, unit: "%", step: 0.5, digits: 1 },
    { key: "engine", ends: ENGINE, times: 100, unit: "%", step: 0.5, digits: 1 },
    setup.vehicle === "car"
      ? ({ key: "speed_km_h", ends: SPEED_KM_H, times: 1, unit: "km/h", step: 5, digits: 0 } as const)
      : ({ key: "glide", ends: GLIDE, times: 1, unit: "", step: 0.5, digits: 1 } as const),
  ] as const;
  return sliders.map(({ key, ends, times, unit, step, digits }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit={unit}
      value={setup[key] * times}
      min={ends[0] * times}
      max={ends[1] * times}
      step={step}
      digits={digits}
      hint={p(`${key}_hint`)}
      onChange={(v) => {
        const part: Partial<Numbers> = { [key]: clamp((digits === 0 ? Math.round(v) : v) / times, ends) };
        onChange(part);
      }}
    />
  ));
}

function BatterycarTiles({ vehicle, shown }: { vehicle: Vehicle; shown: BatterycarFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.batterycar.play.${key}`);
  const small = (kg: number | null) => (kg !== null && kg < 10 ? 1 : 0);
  const { battery_kg, carries_itself_kg, fuel_kg } = shown;
  return (
    <Figures
      tiles={[
        { key: "battery", label: p("battery"), value: battery_kg, digits: small(battery_kg), unit: "kg" },
        { key: "itself", label: p("itself"), value: carries_itself_kg, digits: small(carries_itself_kg), unit: "kg" },
        { key: "energy", label: p("energy"), value: shown.battery_kwh, digits: 0, unit: "kWh" },
        { key: "fuel", label: p(`fuel_${vehicle}`), value: fuel_kg, digits: small(fuel_kg), unit: "kg" },
        { key: "current", label: p("current"), value: shown.battery_kwh_100km, digits: 1, unit: "kWh" },
        ...(vehicle === "car"
          ? [{ key: "petrol", label: p("petrol"), value: shown.petrol_l_100km, digits: 1, unit: "L" }]
          : []),
        { key: "furthest", label: p("furthest"), value: shown.furthest_km, digits: 0, unit: "km" },
      ]}
    />
  );
}

/** What a kilo of fuel is worth in battery, what the battery weighs as much as, and whether its box is still to scale. */
function Verdict({ vehicle, shown }: { vehicle: Vehicle; shown: BatterycarFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.batterycar.verdict.${key}`, values);
  const { battery_kg, people, rest_kg, kilos_for_one } = shown;
  const ratio = formatNumber(kilos_for_one, kilos_for_one < 10 ? 1 : 0, locale);
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-primary">{p(`ratio_${vehicle}`, { ratio })}</p>
      {battery_kg !== null && people !== null && (
        <p>
          {vehicle === "car"
            ? p("people", { people: formatNumber(people, 1, locale) })
            : p("times", { times: formatNumber(battery_kg / rest_kg, 2, locale) })}
        </p>
      )}
      {battery_kg !== null && boxStops(battery_kg, rest_kg) && <p>{p("box_stops")}</p>}
    </div>
  );
}

/** The line under the drawing: at the start, on the way, at the end, or where no battery comes so far. */
function useStatus(setup: Setup, shown: BatterycarFigures, share: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { vehicle, range_km } = setup;
  const p = (key: string, values: Record<string, string>) =>
    t(`experiments.batterycar.status.${key}_${vehicle}`, values);
  const km = (value: number) => formatNumber(value, 0, locale);
  // Rounded down, so that a range just out of reach never reads as the furthest one.
  if (shown.battery_kg === null) return p("none", { km: km(range_km), furthest: km(Math.floor(shown.furthest_km)) });
  const battery = massText(shown.battery_kg, locale);
  if (share <= 0) return p("start", { km: km(range_km), battery, fuel: massText(shown.fuel_kg, locale) });
  if (share >= 1) return p("done", { km: km(range_km), battery });
  const left = massText(fuelKg(setup, range_km * (1 - share)), locale);
  return p("under_way", { km: km(range_km * share), battery, left });
}

function BatterycarPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.batterycar.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [share, setShare] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = share + dt / WAY_S;
    setShare(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  /** A new setting begins at the start of the way, with both stores full. */
  const set = (next: Setup) => {
    setRunning(false);
    setShare(0);
    setSetup(next);
  };
  const run = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };

  // A check case's "Set it up": its vehicle, its way and its drives, at the start.
  useCheckSetting("batterycar", (setting) => {
    const at = (key: keyof Numbers) => settingNumber(setting, key, setup[key]);
    set({
      vehicle: setting.vehicle === "plane" ? "plane" : "car",
      range_km: at("range_km"),
      battery_wh_kg: at("battery_wh_kg"),
      electric: at("electric"),
      engine: at("engine"),
      speed_km_h: at("speed_km_h"),
      glide: at("glide"),
    });
    return true;
  });

  const { vehicle } = setup;
  const status = useStatus(setup, shown, share);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={share > 0 && share < 1} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("vehicle")}
            labelPlacement="above"
            size="sm"
            value={vehicle}
            onChange={(v: Vehicle) => set(v === "plane" ? FLIGHT : start)}
            options={VEHICLES.map((v) => ({ value: v, label: p(`vehicles.${v}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-4`}>
          <figure className="space-y-2">
            <LanesView setup={setup} shown={shown} share={share} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <MassChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Verdict vehicle={vehicle} shown={shown} />
          <div className="space-y-4">
            <BatterycarSliders setup={setup} onChange={(part) => set({ ...setup, ...part })} />
          </div>
          <BatterycarTiles vehicle={vehicle} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
