import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeatpumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heatpump";
import { ExhibitFrame } from "./exhibit-frame";
import { HeatpumpComputed, HeatpumpModel, HeatpumpTrick } from "./heatpump-sections";
import { ReachChart, SceneView } from "./heatpump-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SHARE, SHARE_LEAST, figures, type HeatpumpFigures, type Machine, type Place } from "./simulate/heatpump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, in °C and in per cent of the limit. */
const COLD_C = { lowest: -20, highest: 15 } as const;
const WARM_C = { lowest: 30, highest: 65 } as const;
const SHARE_PCT = { lowest: 100 * SHARE_LEAST, highest: 100 } as const;
/** The fridge's inside and the coil behind it, assumed. */
const FRIDGE = { cold_c: 4, warm_c: 35 } as const;
/** The refrigerant's rounds a second as drawn; the preview's sweep of the air: middle and swing in °C, seconds. */
const ROUNDS_S = 0.08;
const PREVIEW = { middle: -2.5, swing: 12.5, loop: 12 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The machine a check case asks for, over the reader's. */
function machineFrom(current: Machine, setting: CheckSetting): Machine {
  const n = (key: "cold_c" | "warm_c" | "share") => settingNumber(setting, key, current[key]);
  const place = setting.place === "fridge" || setting.place === "house" ? setting.place : current.place;
  return { place, cold_c: n("cold_c"), warm_c: n("warm_c"), share: n("share") };
}

/**
 * The heat pump (`experiments.heatpump`): a kilowatt-hour of electricity that
 * lifts heat out of the cold air into a house, or out of a fridge into the
 * kitchen, from the browser port (`simulate/heatpump.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HeatpumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.heatpump as HeatpumpRequest | undefined) ?? null;
  const [chosen, setMachine] = useState<Machine | null>(null);
  const machine = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="heatpump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heatpump.at.house")}</p>
          <p>{t("experiments.heatpump.at.ring")}</p>
          <p>{t("experiments.heatpump.at.fridge")}</p>
        </>
      }
      whatHappens={<HeatpumpModel />}
      computed={<HeatpumpComputed />}
      sweetSpot={<HeatpumpTrick machine={start} />}
    >
      {defaults.isPending || !start || !machine ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeatpumpPlay start={start} machine={machine} onMachine={setMachine} />
      )}
    </ExhibitFrame>
  );
}

/** A house whose air outside grows milder and colder again, for the overview. */
export function HeatpumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heatpump as HeatpumpRequest | undefined;
  return start ? <HeatpumpPlay start={start} machine={start} preview paused={paused} /> : <PreviewPending />;
}

/** The cold side, the warm side and the share of the limit; the first two named after the place. */
function HeatpumpSliders({ machine, onMachine }: { machine: Machine; onMachine: (next: Machine) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heatpump.play.${key}`);
  const side = (key: string) => p(`${machine.place}.${key}`);
  const set = (next: Partial<Machine>) => onMachine({ ...machine, ...next });
  const house = machine.place === "house";
  return (
    <>
      <SliderField
        label={side("cold")}
        unit="°C"
        value={machine.cold_c}
        min={COLD_C.lowest}
        max={COLD_C.highest}
        step={1}
        digits={0}
        marks={house ? [-7, 7] : [-18, 4]}
        hint={side("cold_hint")}
        onChange={(v) => set({ cold_c: clamp(v, COLD_C) })}
      />
      <SliderField
        label={side("warm")}
        unit="°C"
        value={machine.warm_c}
        min={WARM_C.lowest}
        max={WARM_C.highest}
        step={1}
        digits={0}
        marks={house ? [35, 55] : [35]}
        hint={side("warm_hint")}
        onChange={(v) => set({ warm_c: clamp(v, WARM_C) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={machine.share * 100}
        min={SHARE_PCT.lowest}
        max={SHARE_PCT.highest}
        step={1}
        digits={0}
        marks={[100 * SHARE]}
        hint={p("share_hint")}
        onChange={(v) => set({ share: clamp(v, SHARE_PCT) / 100 })}
      />
    </>
  );
}

function HeatpumpTiles({ machine, shown }: { machine: Machine; shown: HeatpumpFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heatpump.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "cop", label: p("cop_tile"), value: shown.cop, digits: 2 },
        { key: "limit", label: p("limit_tile"), value: shown.limit, digits: 2 },
        { key: "lift", label: p("lift_tile"), value: shown.lift_k, digits: 0, unit: "K" },
        { key: "ten", label: p("ten_tile"), value: shown.electricity_kwh, digits: 1, unit: "kWh" },
        { key: "gain", label: p(`${machine.place}.gain_tile`), value: shown.gain_kwh, digits: 2, unit: "kWh" },
        { key: "low", label: p("low_tile"), value: shown.low_bar, digits: 1, unit: "bar" },
        { key: "high", label: p("high_tile"), value: shown.high_bar, digits: 1, unit: "bar" },
        { key: "squeeze", label: p("squeeze_tile"), value: shown.squeeze, digits: 1 },
      ]}
    />
  );
}

function HeatpumpPlay({
  start,
  machine: chosen,
  onMachine,
  preview = false,
  paused = false,
}: { start: Machine; machine: Machine; onMachine?: (next: Machine) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const swept = PREVIEW.middle - PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.loop);
  const machine = preview ? { ...chosen, cold_c: swept } : chosen;
  const shown = figures(machine);

  // A check case's "Set it up": where the machine stands, its two sides and its share.
  useCheckSetting("heatpump", (setting) => {
    if (preview || !onMachine) return false;
    onMachine(machineFrom(machine, setting));
    return true;
  });

  const scene = <SceneView machine={machine} shown={shown} round={(clock * ROUNDS_S) % 1} />;
  if (preview || !onMachine) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.heatpump.play.${key}`, o);
  /** The other machine, at the temperatures it usually works between. */
  const moveTo = (place: Place) =>
    onMachine({ ...machine, ...(place === "fridge" ? FRIDGE : { cold_c: start.cold_c, warm_c: start.warm_c }), place });
  const status = p(`${machine.place}.status`, {
    cold: formatNumber(machine.cold_c, 0, locale),
    drawn: formatNumber(shown.drawn_kwh, 2, locale),
    heat: formatNumber(shown.cop, 2, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            value={machine.place}
            onChange={moveTo}
            options={[
              { value: "house", label: p("house.name") },
              { value: "fridge", label: p("fridge.name") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ReachChart machine={machine} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heatpump.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HeatpumpSliders machine={machine} onMachine={onMachine} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HeatpumpTiles machine={machine} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
