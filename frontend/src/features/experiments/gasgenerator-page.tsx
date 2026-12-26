import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GasgeneratorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gasgenerator";
import { ExhibitFrame } from "./exhibit-frame";
import { GasgeneratorComputed, GasgeneratorModel, GasgeneratorTrick } from "./gasgenerator-sections";
import { BagView, FillChart } from "./gasgenerator-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BAG_L,
  DRIVER_MS,
  END_MS,
  figures,
  FUELS,
  GRAMS,
  TABLET_MM,
  TEMP_C,
  type FuelName,
  type GasGeneratorFigures,
  type Generator,
} from "./simulate/gasgenerator";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's pace: milliseconds of the impact a second, fifty times slower than it is. */
const PACE = 20;
/** The preview begins with the tablets alight. */
const PREVIEW_FROM_MS = 20;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));
const generatorOf = ({ fuel, grams, bag_l, temp_c, tablet_mm }: GasgeneratorRequest): Generator => ({
  fuel,
  grams,
  bag_l,
  temp_c,
  tablet_mm,
});

/** The generator a check case asks for, over the reader's. */
function generatorFrom(current: Generator, setting: CheckSetting): Generator {
  const n = (key: "grams" | "bag_l" | "temp_c" | "tablet_mm") => settingNumber(setting, key, current[key]);
  const fuel = setting.fuel === "azide" || setting.fuel === "guanidine" ? setting.fuel : current.fuel;
  return { fuel, grams: n("grams"), bag_l: n("bag_l"), temp_c: n("temp_c"), tablet_mm: n("tablet_mm") };
}

/**
 * A bag full of gas (`experiments.gasgenerator`): a handful of tablets, lit 15 ms after the impact, fills an airbag before the driver
 * is there, from the browser port (`simulate/gasgenerator.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function GasgeneratorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.gasgenerator as GasgeneratorRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="gasgenerator"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gasgenerator.at.bag")}</p>
          <p>{t("experiments.gasgenerator.at.play")}</p>
        </>
      }
      whatHappens={<GasgeneratorModel />}
      computed={<GasgeneratorComputed />}
      sweetSpot={<GasgeneratorTrick start={start && generatorOf(start)} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GasgeneratorPlay start={generatorOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The bag filling, again and again, for the overview. */
export function GasgeneratorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gasgenerator as GasgeneratorRequest | undefined;
  return start ? <GasgeneratorPlay start={generatorOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: full before the driver, full too late, or never full. Compared as it is written, to a tenth. */
function useStatus(shown: GasGeneratorFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.gasgenerator.play.status.${key}`, o);
  if (shown.full_at_ms === null) {
    return s("never", { share: formatNumber(Math.min(99.9, 100 * shown.end_share), 1, locale) });
  }
  const at = Math.round(10 * shown.full_at_ms) / 10;
  return s(at <= DRIVER_MS ? "early" : "late", { at: formatNumber(at, 1, locale) });
}

function tilesOf(p: (key: string) => string, shown: GasGeneratorFigures): Tile[] {
  return [
    { key: "gas", label: p("gas_tile"), value: shown.gas_l, digits: 1, unit: "L" },
    { key: "solid", label: p("solid_tile"), value: shown.solid_cm3, digits: 0, unit: "cm³" },
    { key: "times", label: p("times_tile"), value: shown.times, digits: 0 },
    { key: "needed", label: p("needed_tile"), value: shown.needed_g, digits: 1, unit: "g" },
    {
      key: "full",
      label: p("full_tile"),
      value: shown.full_ms,
      digits: 1,
      unit: "ms",
      note: shown.full_ms === null ? p("never") : undefined,
    },
    { key: "end", label: p("end_tile"), value: Math.max(1, shown.end_share), digits: 2, unit: "atm" },
  ];
}

/** The solid and its grams, the bag, the gas's temperature and the tablets, what comes of it in words, and the figures. */
function GasgeneratorControls({
  generator,
  shown,
  onGenerator,
}: {
  generator: Generator;
  shown: GasGeneratorFigures;
  onGenerator: (next: Generator) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gasgenerator.play.${key}`);
  const status = useStatus(shown);
  const coolest = FUELS[generator.fuel].coolest_c;
  return (
    <>
      <SliderField
        label={p("tablet")}
        unit="mm"
        value={generator.tablet_mm}
        min={TABLET_MM[0]}
        max={TABLET_MM[1]}
        step={0.1}
        digits={1}
        hint={p("tablet_hint")}
        onChange={(v) => onGenerator({ ...generator, tablet_mm: within(...TABLET_MM, v) })}
      />
      <SliderField
        label={p("grams")}
        unit="g"
        value={generator.grams}
        min={GRAMS[0]}
        max={GRAMS[1]}
        step={1}
        digits={0}
        hint={p("grams_hint")}
        onChange={(v) => onGenerator({ ...generator, grams: within(...GRAMS, v) })}
      />
      <SliderField
        label={p("bag")}
        unit="L"
        value={generator.bag_l}
        min={BAG_L[0]}
        max={BAG_L[1]}
        step={1}
        digits={0}
        hint={p("bag_hint")}
        onChange={(v) => onGenerator({ ...generator, bag_l: within(...BAG_L, v) })}
      />
      <SliderField
        label={p("temp")}
        unit="°C"
        value={generator.temp_c}
        min={coolest}
        max={TEMP_C[1]}
        step={5}
        digits={0}
        hint={p("temp_hint")}
        onChange={(v) => onGenerator({ ...generator, temp_c: within(coolest, TEMP_C[1], v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, shown)} />
    </>
  );
}

function GasgeneratorPlay({ start, preview = false, paused = false }: { start: Generator } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [generator, setGenerator] = useState(start);
  // For a reader who asked for reduced motion the clock stands where the driver meets the bag.
  const [ms, setMs] = useState(() => (preview ? PREVIEW_FROM_MS : startsRunning() ? 0 : DRIVER_MS));

  useFrameLoop(running, (dt) => {
    const next = ms + dt * PACE;
    if (preview) {
      setMs(next < END_MS ? next : 0);
      return;
    }
    setMs(Math.min(next, END_MS));
    if (next >= END_MS) setRunning(false);
  });

  // A check case's "Set it up": its generator, at the moment the case is about.
  useCheckSetting("gasgenerator", (setting) => {
    if (preview) return false;
    setGenerator(generatorFrom(generator, setting));
    setMs(within(0, END_MS, settingNumber(setting, "clock_ms", DRIVER_MS)));
    setRunning(false);
    return true;
  });

  const scene = <BagView generator={generator} ms={ms} />;
  if (preview) return scene;

  // Another generator is another impact.
  const change = (next: Generator) => {
    const moves = startsRunning();
    setGenerator(next);
    setMs(moves ? 0 : DRIVER_MS);
    setRunning(moves);
  };
  const p = (key: string) => t(`experiments.gasgenerator.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The clock has run out: the next impact.
              if (on && ms >= END_MS) setMs(0);
              setRunning(on);
            }}
            started={ms > 0}
          />
          <RestartButton onClick={() => setMs(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("fuel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={generator.fuel}
            onChange={(fuel: FuelName) =>
              change({
                ...generator,
                fuel,
                grams: FUELS[fuel].usual_g,
                temp_c: Math.max(generator.temp_c, FUELS[fuel].coolest_c),
              })
            }
            options={[
              { value: "azide", label: p("azide") },
              { value: "guanidine", label: p("guanidine") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FillChart generator={generator} ms={ms} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gasgenerator.chart.fill_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GasgeneratorControls generator={generator} shown={figures(generator)} onGenerator={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
