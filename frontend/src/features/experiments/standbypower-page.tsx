import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StandbypowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/standbypower";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { YEAR_DAYS, figures, type Setup, type StandbypowerFigures } from "./simulate/standbypower";
import { SIDE } from "./stage";
import { StandbypowerComputed, StandbypowerModel, StandbypowerTrick } from "./standbypower-sections";
import { YearView, energyText, powerDigits } from "./standbypower-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: days gone by; devices, W each, hours a day unplugged; litres boiled and minutes showered a day. */
const DAYS = { min: 1, max: YEAR_DAYS, step: 1 } as const;
const DEVICES = { min: 0, max: 50, step: 1 } as const;
const POWER = { min: 0.1, max: 10, step: 0.1 } as const;
const OFF = { min: 0, max: 24, step: 1 } as const;
const KETTLE = { min: 0, max: 5, step: 0.1 } as const;
const SHOWER = { min: 0, max: 30, step: 0.5 } as const;
/** What the button "unplugged" sets, hours a day. */
const NIGHT_H = 8;

/** The preview: the year runs through once in so many seconds, then rests so many at its end. */
const PREVIEW = { year_s: 8, rest_s: 2 } as const;

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/**
 * The light that never goes out (`experiments.standbypower`): what standby uses in a year, from the browser port
 * (`simulate/standbypower.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StandbypowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.standbypower as StandbypowerRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="standbypower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.standbypower.at.light")}</p>
          <p>{t("experiments.standbypower.at.set")}</p>
        </>
      }
      whatHappens={<StandbypowerModel />}
      computed={<StandbypowerComputed />}
      sweetSpot={<StandbypowerTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StandbypowerPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The year running through, the bars growing, for the overview. */
export function StandbypowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.standbypower as StandbypowerRequest | undefined;
  return start ? <StandbypowerLoop start={start} paused={paused} /> : <PreviewPending />;
}

function StandbypowerLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const part = (clock % (PREVIEW.year_s + PREVIEW.rest_s)) / PREVIEW.year_s;
  const days = clamp(Math.ceil(part * YEAR_DAYS), DAYS);
  return <YearView setup={{ ...start, days }} />;
}

/** The water a day's standby could boil: millilitres below a litre. */
function waterText(litres: number, locale: string): string {
  if (litres < 1) return `${formatNumber(1000 * litres, 0, locale)}\u00a0mL`;
  return `${formatNumber(litres, litres < 10 ? 1 : 0, locale)}\u00a0L`;
}

function useStatus(setup: Setup, shown: StandbypowerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    day: formatNumber(setup.days, 0, locale),
    standby: energyText(shown.standby_kwh, locale),
    water: waterText(shown.litres, locale),
  };
  return t(`experiments.standbypower.play.status.${shown.standby_kwh > 0 ? "some" : "none"}`, values);
}

function StandbypowerSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.standbypower.play.${key}`);
  return (
    <>
      <SliderField
        label={p("days")}
        unit=""
        value={setup.days}
        {...DAYS}
        digits={0}
        onChange={(v) => onChange({ days: Math.round(clamp(v, DAYS)) })}
      />
      <SliderField
        label={p("devices")}
        unit=""
        value={setup.devices}
        {...DEVICES}
        digits={0}
        hint={p("devices_hint")}
        onChange={(v) => onChange({ devices: Math.round(clamp(v, DEVICES)) })}
      />
      <SliderField
        label={p("power")}
        unit="W"
        value={setup.power_w}
        {...POWER}
        digits={powerDigits(setup.power_w)}
        hint={p("power_hint")}
        onChange={(v) => onChange({ power_w: clamp(v, POWER) })}
      />
      <SliderField
        label={p("off")}
        unit="h"
        value={setup.off_h}
        {...OFF}
        digits={0}
        onChange={(v) => onChange({ off_h: clamp(v, OFF) })}
      />
      <SliderField
        label={p("kettle")}
        unit="L"
        value={setup.kettle_l}
        {...KETTLE}
        digits={1}
        hint={p("kettle_hint")}
        onChange={(v) => onChange({ kettle_l: clamp(v, KETTLE) })}
      />
      <SliderField
        label={p("shower")}
        unit="min"
        value={setup.shower_min}
        {...SHOWER}
        digits={1}
        hint={p("shower_hint")}
        onChange={(v) => onChange({ shower_min: clamp(v, SHOWER) })}
      />
    </>
  );
}

function StandbypowerPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.standbypower.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const single = setup.devices === 1 && setup.power_w === 1 && setup.off_h === 0 && setup.days === YEAR_DAYS;

  // A check case's "Set it up": the whole household.
  useCheckSetting("standbypower", (setting) => {
    onSetup({
      devices: settingNumber(setting, "devices", setup.devices),
      power_w: settingNumber(setting, "power_w", setup.power_w),
      off_h: settingNumber(setting, "off_h", setup.off_h),
      kettle_l: settingNumber(setting, "kettle_l", setup.kettle_l),
      shower_min: settingNumber(setting, "shower_min", setup.shower_min),
      days: settingNumber(setting, "days", setup.days),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={single}
            onClick={() => change({ devices: 1, power_w: 1, off_h: 0, days: YEAR_DAYS })}
          >
            {p("single")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.off_h === NIGHT_H}
            onClick={() => change({ off_h: NIGHT_H })}
          >
            {p("unplug")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <YearView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <StandbypowerSliders setup={setup} onChange={change} />
          <Figures
            tiles={[
              { key: "together", label: p("together"), value: shown.standby_w, digits: 1, unit: "W" },
              { key: "home", label: p("home"), value: 100 * shown.home_share, digits: 1, unit: "%" },
              { key: "seconds", label: p("seconds"), value: shown.shower_s, digits: 0, unit: "s" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
