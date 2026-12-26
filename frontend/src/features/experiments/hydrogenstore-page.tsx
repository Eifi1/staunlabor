import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HydrogenstoreRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hydrogenstore";
import { ExhibitFrame } from "./exhibit-frame";
import { HydrogenstoreComputed, HydrogenstoreModel, HydrogenstoreTrick } from "./hydrogenstore-sections";
import { CostChart, placeOf, WayView } from "./hydrogenstore-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CELL,
  ELECTROLYSER,
  ELECTRONICS,
  figures,
  FILLS,
  HOURS,
  PRICE_CT,
  SQUEEZE_KWH_KG,
  type HydrogenstoreFigures,
  type Setup,
} from "./simulate/hydrogenstore";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The three kilowatt-hours take so many of the reader's seconds. */
const WAY_S = 10;
/** The preview starts so far along the way, and rests at its end for this share more. */
const PREVIEW = { from: 0.9, until: 1.4 } as const;
/** The two tasks set by a button: a night's store, and one for two weeks without wind, twice a year. */
const NIGHT = { hours: 10, fills: 365 } as const;
const LULL = { hours: 336, fills: 2 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The detour over hydrogen (`experiments.hydrogenstore`): what is left of three kilowatt-hours of wind that are stored as hydrogen,
 * and when that is still the cheapest store, from the browser port (`simulate/hydrogenstore.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HydrogenstorePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hydrogenstore as HydrogenstoreRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hydrogenstore"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hydrogenstore.at.detour")}</p>
          <p>{t("experiments.hydrogenstore.at.page")}</p>
        </>
      }
      whatHappens={<HydrogenstoreModel />}
      computed={<HydrogenstoreComputed />}
      sweetSpot={<HydrogenstoreTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HydrogenstorePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The stream running through again and again, for the overview. */
export function HydrogenstorePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hydrogenstore as HydrogenstoreRequest | undefined;
  return start ? <HydrogenstoreLoop start={start} paused={paused} /> : <PreviewPending />;
}

function HydrogenstoreLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [share, setShare] = useState<number>(PREVIEW.from);
  const { way } = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setShare((was) => (was >= PREVIEW.until ? 0 : was + dt / WAY_S)));
  return <WayView way={way} share={share} />;
}

/** The steps of the way, in per cent and kWh, and the task the stores are given. */
function HydrogenstoreSliders({ setup, onChange }: { setup: Setup; onChange: (part: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hydrogenstore.play.${key}`);
  const sliders = [
    { key: "electrolyser", ends: ELECTROLYSER, times: 100, unit: "%", step: 0.5, digits: 1 },
    { key: "squeeze_kwh_kg", ends: SQUEEZE_KWH_KG, times: 1, unit: "kWh/kg", step: 0.1, digits: 1 },
    { key: "cell", ends: CELL, times: 100, unit: "%", step: 0.5, digits: 1 },
    { key: "electronics", ends: ELECTRONICS, times: 100, unit: "%", step: 0.5, digits: 1 },
    { key: "hours", ends: HOURS, times: 1, unit: "h", step: 1, digits: 0, log: true },
    { key: "fills", ends: FILLS, times: 1, unit: "", step: 1, digits: 0, log: true },
    { key: "price_ct", ends: PRICE_CT, times: 1, unit: "ct/kWh", step: 0.5, digits: 1 },
  ] as const;
  return sliders.map(({ key, ends, times, unit, step, digits, ...track }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit={unit}
      value={setup[key] * times}
      min={ends[0] * times}
      max={ends[1] * times}
      step={step}
      digits={digits}
      log={"log" in track}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: clamp((digits === 0 ? Math.round(v) : v) / times, ends) })}
    />
  ));
}

function HydrogenstoreTiles({ shown }: { shown: HydrogenstoreFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hydrogenstore.play.${key}`);
  const { way, battery, lake, hydrogen } = shown;
  return (
    <Figures
      tiles={[
        { key: "back", label: p("back"), value: way.back, digits: 2, unit: "kWh" },
        { key: "share", label: p("share"), value: 100 * hydrogen.round_trip, digits: 0, unit: "%" },
        { key: "mass", label: p("mass"), value: 1000 * way.hydrogen_kg, digits: 0, unit: "g" },
        { key: "battery", label: p("battery"), value: battery.build_usd, digits: 0, unit: "$" },
        { key: "lake", label: p("lake"), value: lake.build_usd, digits: 0, unit: "$" },
        { key: "hydrogen", label: p("hydrogen"), value: hydrogen.build_usd, digits: 0, unit: "$" },
      ]}
    />
  );
}

/** Which store is the cheapest at the task set, from when on it is hydrogen, and whether the year has time for so many fillings. */
function Verdict({ setup, shown }: { setup: Setup; shown: HydrogenstoreFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.hydrogenstore.verdict.${key}`, values);
  const whole = (value: number) => formatNumber(value, 0, locale);
  const { battery, lake, hydrogen, pays_from_h } = shown;
  const least = Math.min(battery.delivered_ct, lake.delivered_ct, hydrogen.delivered_ct);
  const cheapest = (["battery", "lake", "hydrogen"] as const).find((key) => shown[key].delivered_ct === least);
  const pressed = [battery, lake, hydrogen].some((store) => store.fills < setup.fills - 0.5);
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-primary">{p(cheapest ?? "hydrogen", { ct: whole(least) })}</p>
      <p>{pays_from_h === null ? p("never") : p("from", { hours: whole(pays_from_h) })}</p>
      {pressed && (
        <p>
          {p("pressed", {
            battery: whole(battery.fills),
            lake: whole(lake.fills),
            hydrogen: whole(hydrogen.fills),
          })}
        </p>
      )}
    </div>
  );
}

function HydrogenstorePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.hydrogenstore.play.${key}`, values);
  const [setup, setSetup] = useState<Setup>(start);
  // The whole way stands coloured as the page opens; a run begins at the wind.
  const [share, setShare] = useState(1);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = share + dt / WAY_S;
    setShare(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  const change = (part: Partial<Setup>) => setSetup((was) => ({ ...was, ...part }));
  const run = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };

  // A check case's "Set it up": its steps and its task, the way run through.
  useCheckSetting("hydrogenstore", (setting) => {
    const at = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setRunning(false);
    setShare(1);
    setSetup({
      electrolyser: at("electrolyser"),
      squeeze_kwh_kg: at("squeeze_kwh_kg"),
      cell: at("cell"),
      electronics: at("electronics"),
      hours: at("hours"),
      fills: at("fills"),
      price_ct: at("price_ct"),
    });
    return true;
  });

  const { way } = shown;
  const status = p(`status.${placeOf(way, share)}`, {
    back: formatNumber(way.back, 2, locale),
    share: formatNumber(100 * shown.hydrogen.round_trip, 0, locale),
    hydrogen: formatNumber(way.hydrogen, 2, locale),
    grams: formatNumber(1000 * way.hydrogen_kg, 0, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={share > 0 && share < 1} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => change(NIGHT)}>
            {p("night")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change(LULL)}>
            {p("lull")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-4`}>
          <figure className="space-y-2">
            <WayView way={way} share={share} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CostChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("cost_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Verdict setup={setup} shown={shown} />
          <div className="space-y-4">
            <HydrogenstoreSliders setup={setup} onChange={change} />
          </div>
          <HydrogenstoreTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
