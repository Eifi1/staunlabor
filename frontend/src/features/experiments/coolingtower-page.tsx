import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoolingtowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/coolingtower";
import { CoolingtowerComputed, CoolingtowerModel, CoolingtowerTrick } from "./coolingtower-sections";
import { FlowView, warmingText } from "./coolingtower-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  PLANTS,
  figures,
  plant,
  type Cooling,
  type CoolingtowerFigures,
  type Plant,
  type Setup,
} from "./simulate/coolingtower";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: heat, MW; steam and cooling water, °C; the share of the limit, %; the river, m³/s. */
const HEAT = { min: 500, max: 5000, step: 100 } as const;
const HOT = { min: 150, max: 900, step: 5 } as const;
const COLD = { min: 0, max: 100, step: 1 } as const;
const SHARE = { min: 10, max: 100, step: 1 } as const;
const RIVER = { min: 40, max: 1200, step: 5 } as const;
/** What the button "warmer" adds to the cooling water, °C. */
const WARMER_C = 10;

/** The preview: the steam made hotter and cooler again, so many seconds a round, between so many °C. */
const PREVIEW = { round_s: 8, least_c: 200, most_c: 800 } as const;

/** A typed number is kept by the field even beyond the slider's ends; the machine takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/**
 * Two thirds for the cooling tower (`experiments.coolingtower`): how much heat a power station must give away, from the browser
 * port (`simulate/coolingtower.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CoolingtowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coolingtower as CoolingtowerRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="coolingtower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coolingtower.at.station")}</p>
          <p>{t("experiments.coolingtower.at.set")}</p>
        </>
      }
      whatHappens={<CoolingtowerModel />}
      computed={<CoolingtowerComputed />}
      sweetSpot={<CoolingtowerTrick setup={setup} start={start ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CoolingtowerPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The flows parting anew as the steam gets hotter and cooler, for the overview. */
export function CoolingtowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coolingtower as CoolingtowerRequest | undefined;
  return start ? <CoolingtowerLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CoolingtowerLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const part = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round_s)) / 2;
  const setup = { ...start, hot_c: PREVIEW.least_c + (PREVIEW.most_c - PREVIEW.least_c) * part };
  return <FlowView setup={setup} shown={figures(setup)} />;
}

/** What becomes of the heat, and what even a perfect machine would have to give away. */
function useStatus(setup: Setup, shown: CoolingtowerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const mw = (value: number) => `${formatNumber(value, 0, locale)}\u00a0MW`;
  const values: Record<string, string> = {
    heat: mw(setup.heat_mw),
    power: mw(shown.electric_mw),
    waste: mw(shown.waste_mw),
    least: mw(shown.least_waste_mw),
    warmer: warmingText(shown.warming_k, locale),
  };
  const machine = setup.share >= 1 ? "perfect" : "real";
  return `${t(`experiments.coolingtower.play.status.${setup.cooling}`, values)} ${t(
    `experiments.coolingtower.play.status.${machine}`,
    values,
  )}`;
}

/** Which plant's temperatures and share are set, if one's are. */
function plantOf(setup: Setup): Plant | null {
  const same = (name: Plant) => {
    const its = plant(name, setup);
    return its.hot_c === setup.hot_c && its.cold_c === setup.cold_c && its.share === setup.share;
  };
  return (Object.keys(PLANTS) as Plant[]).find(same) ?? null;
}

function CoolingtowerChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolingtower.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("plant")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        allowEmpty
        value={plantOf(setup)}
        onChange={(v: Plant | null) => {
          if (v !== null) onSetup(plant(v, setup));
        }}
        options={(Object.keys(PLANTS) as Plant[]).map((name) => ({ value: name, label: p(`plant_${name}`) }))}
      />
      <ToggleGroup
        label={p("cooling")}
        labelPlacement="above"
        size="sm"
        value={setup.cooling}
        onChange={(v: Cooling) => onSetup({ ...setup, cooling: v })}
        options={[
          { value: "tower", label: p("cooling_tower") },
          { value: "river", label: p("cooling_river") },
        ]}
      />
    </>
  );
}

function CoolingtowerSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolingtower.play.${key}`);
  return (
    <>
      <SliderField
        label={p("hot")}
        unit="°C"
        value={setup.hot_c}
        {...HOT}
        digits={0}
        hint={p("hot_hint")}
        onChange={(v) => onChange({ hot_c: clamp(v, HOT) })}
      />
      <SliderField
        label={p("cold")}
        unit="°C"
        value={setup.cold_c}
        {...COLD}
        digits={0}
        hint={p("cold_hint")}
        onChange={(v) => onChange({ cold_c: clamp(v, COLD) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * setup.share}
        {...SHARE}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share: clamp(v, SHARE) / 100 })}
      />
      <SliderField
        label={p("heat")}
        unit="MW"
        value={setup.heat_mw}
        {...HEAT}
        digits={0}
        onChange={(v) => onChange({ heat_mw: clamp(v, HEAT) })}
      />
      {setup.cooling === "river" && (
        <SliderField
          label={p("river")}
          unit="m³/s"
          value={setup.river_m3_s}
          {...RIVER}
          digits={0}
          hint={p("river_hint")}
          onChange={(v) => onChange({ river_m3_s: clamp(v, RIVER) })}
        />
      )}
    </>
  );
}

function CoolingtowerTiles({ setup, shown }: { setup: Setup; shown: CoolingtowerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolingtower.play.${key}`);
  const away =
    setup.cooling === "tower"
      ? [
          { key: "litres", label: p("litres"), value: shown.evaporated_kg_s, digits: 0, unit: "kg/s" },
          { key: "per_kwh", label: p("per_kwh"), value: shown.evaporated_kg_kwh, digits: 1, unit: "kg/kWh" },
        ]
      : [{ key: "warming", label: p("warming"), value: shown.warming_k, digits: 2, unit: "°C" }];
  return (
    <Figures
      tiles={[
        { key: "efficiency", label: p("efficiency"), value: 100 * shown.efficiency, digits: 1, unit: "%" },
        { key: "limit", label: p("limit"), value: 100 * shown.limit, digits: 1, unit: "%" },
        { key: "electric", label: p("electric"), value: shown.electric_mw, digits: 0, unit: "MW" },
        { key: "waste", label: p("waste"), value: shown.waste_mw, digits: 0, unit: "MW" },
        ...away,
      ]}
    />
  );
}

function CoolingtowerPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolingtower.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": the whole power station.
  useCheckSetting("coolingtower", (setting) => {
    onSetup({
      heat_mw: settingNumber(setting, "heat_mw", setup.heat_mw),
      hot_c: settingNumber(setting, "hot_c", setup.hot_c),
      cold_c: settingNumber(setting, "cold_c", setup.cold_c),
      share: settingNumber(setting, "share", setup.share),
      cooling: setting.cooling === "river" ? "river" : "tower",
      river_m3_s: settingNumber(setting, "river_m3_s", setup.river_m3_s),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" disabled={setup.share >= 1} onClick={() => change({ share: 1 })}>
            {p("perfect")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.cold_c + WARMER_C > COLD.max}
            onClick={() => change({ cold_c: setup.cold_c + WARMER_C })}
          >
            {p("warmer")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FlowView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CoolingtowerChoices setup={setup} onSetup={onSetup} />
          <CoolingtowerSliders setup={setup} onChange={change} />
          <CoolingtowerTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
