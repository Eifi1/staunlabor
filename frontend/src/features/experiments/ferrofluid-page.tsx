import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ferrofluid";
import { ExhibitFrame } from "./exhibit-frame";
import {
  FerrofluidComputed,
  FerrofluidModel,
  FerrofluidNumbers,
  FerrofluidTrick,
  GrowthChart,
} from "./ferrofluid-sections";
import { SideView, TopView } from "./ferrofluid-views";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIELD_MAX_MT,
  FLUID_NAMES,
  SEED,
  SINK_PER_S,
  figures,
  rise,
  type Dish,
  type FerrofluidFigures,
  type FluidName,
} from "./simulate/ferrofluid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The spikes' clock against real time: real time, or ten times slower, for
 *  ripples that grow in hundredths of a second. */
const SPEEDS = [1, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The spikes count as come once risen to this share of their drawn height. */
const RISEN = 0.9;
/** The preview swings the field this far either side of the onset, over this
 *  many seconds. */
const PREVIEW_SWING = 0.25;
const PREVIEW_LOOP_S = 8;

const clampField = (mt: number) => Math.min(FIELD_MAX_MT, Math.max(0, mt));

/** The dish a check case's setting asks for, the rest as `dish`. */
function dishOf(dish: Dish, setting: CheckSetting): Dish {
  const fluid = FLUID_NAMES.find((name) => name === setting.fluid) ?? dish.fluid;
  return { fluid, field_mt: clampField(settingNumber(setting, "field_mt", dish.field_mt)) };
}

/** How fast the drawn spikes change at a dish's figures: the fastest ripple's
 *  rate past the onset, sinking back below it. */
const rateOf = (f: FerrofluidFigures) => (f.rate_per_s > 0 ? f.rate_per_s : -SINK_PER_S);

/**
 * The spikes in the ferrofluid (`experiments.ferrofluid`): a dish of magnetic
 * fluid over a coil, flat until the field passes its onset, then standing in
 * spikes, from the browser port (`simulate/ferrofluid.ts`, held to the engine
 * by `simulate.test.ts`). No route: the dish comes with the defaults.
 */
export function FerrofluidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ferrofluid ?? null;
  const [chosen, setChosen] = useState<Dish | null>(null);
  const dish = chosen ?? start;
  const held = useHeld();
  const f = useMemo(() => (dish ? figures(dish) : null), [dish]);
  // A check case's "Set it up": the case's fluid and field.
  useCheckSetting("ferrofluid", (setting) => {
    if (!dish) return false;
    setChosen(dishOf(dish, setting));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="ferrofluid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ferrofluid.at.dish")}</p>
          <p>{t("experiments.ferrofluid.at.spikes")}</p>
        </>
      }
      whatHappens={<FerrofluidModel />}
      computed={<FerrofluidComputed />}
      sweetSpot={dish ? <FerrofluidTrick dish={dish} /> : null}
    >
      {defaults.isPending || !dish || !f ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <FerrofluidPlay dish={dish} f={f} held={held} onDish={setChosen} />
          <WidgetCard title={t("experiments.ferrofluid.growth.title")} hint={t("experiments.ferrofluid.growth.hint")}>
            <GrowthChart dish={dish} f={f} />
          </WidgetCard>
          <FerrofluidNumbers f={f} held={held.shown} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The thick fluid's field swung either side of its onset: the spikes come and go. */
export function FerrofluidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ferrofluid;
  const onset = useMemo(() => (start ? figures(start).onset_mt : 0), [start]);
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  if (!start) return <PreviewPending />;
  const field = onset * (1 + PREVIEW_SWING * Math.sin((2 * Math.PI * time) / PREVIEW_LOOP_S));
  return <FerrofluidPlay dish={{ ...start, field_mt: field }} f={figures({ ...start, field_mt: field })} preview />;
}

/** The drawn spikes' rise, stepped frame by frame at the dish's rate. */
function useSpikes(f: FerrofluidFigures, running: boolean, speed: number, held?: Held) {
  const sim = useRef(SEED);
  const [amplitude, setAmplitude] = useState(SEED);
  useFrameLoop(running, (dt) => {
    sim.current = rise(sim.current, rateOf(f), dt * speed);
    setAmplitude(sim.current);
    if (held && !held.shown && sim.current >= RISEN) held.show();
  });
  return amplitude;
}

function FerrofluidPlay({
  dish,
  f,
  held,
  onDish,
  preview = false,
  paused = false,
}: {
  dish: Dish;
  f: FerrofluidFigures;
  held?: Held;
  onDish?: (next: Dish) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [speed, setSpeed] = useState<Speed>(1);
  const { running, setRunning } = useRunning({ preview, paused });
  const amplitude = useSpikes(f, running, preview ? 1 : speed, held);
  const views = (
    <div className="view-group mx-auto grid w-full grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <SideView f={f} fieldMt={dish.field_mt} amplitude={amplitude} />
      <div className="mx-auto w-full max-w-[14rem] sm:max-w-none">
        <TopView f={f} amplitude={amplitude} />
      </div>
    </div>
  );
  if (preview) return views;
  const set = (next: Partial<Dish>) => {
    onDish?.({ ...dish, ...next });
    setRunning(true);
  };
  const c1 = (v: number) => formatNumber(v, 1, locale);
  return (
    <WidgetCard
      title={t("experiments.ferrofluid.play.title")}
      hint={t("experiments.ferrofluid.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.ferrofluid.play.fluid")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={dish.fluid}
            onChange={(v: FluidName) => set({ fluid: v })}
            options={FLUID_NAMES.map((name) => ({ value: name, label: t(`experiments.ferrofluid.fluids.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ferrofluid.play.caption")}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {f.band_mm === null
              ? t("experiments.ferrofluid.play.flat")
              : t("experiments.ferrofluid.play.growing", {
                  short: c1(f.band_mm[0]),
                  long: c1(f.band_mm[1]),
                  fastest: c1(f.fastest_mm ?? 0),
                  rate: c1(f.rate_per_s),
                })}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.ferrofluid.play.field")}
            unit="mT"
            value={dish.field_mt}
            min={0}
            max={FIELD_MAX_MT}
            step={0.1}
            digits={1}
            hint={t("experiments.ferrofluid.play.field_hint")}
            marks={held?.shown ? [{ value: f.onset_mt, label: t("experiments.ferrofluid.play.mark") }] : undefined}
            onChange={(mt) => set({ field_mt: clampField(Math.round(mt * 10) / 10) })}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <PlayFigures f={f} held={held} />
        </div>
      </div>
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm font-medium text-primary">
            {t("experiments.ferrofluid.play.verdict", {
              wavelength: formatNumber(f.wavelength_mm, 2, locale),
              spacing: c1(f.spike_mm),
            })}
          </p>
        </HeldAnswer>
      )}
    </WidgetCard>
  );
}

/** The play card's figures: the fluid's field and magnetisation, the onset
 *  and the spikes' distance (held), the fastest ripple and its rate. */
function PlayFigures({ f, held }: { f: FerrofluidFigures; held?: Held }) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.ferrofluid.figures.${key}`);
  return (
    <Figures
      tiles={[
        { key: "inside", label: n("inside"), value: f.inside_ka_m, digits: 2, unit: "kA/m" },
        { key: "magnetisation", label: n("magnetisation"), value: f.magnetisation_ka_m, digits: 2, unit: "kA/m" },
        { key: "onset", label: n("onset"), value: f.onset_mt, digits: 2, unit: "mT", held: !held?.shown },
        { key: "spacing", label: n("spacing"), value: f.spike_mm, digits: 1, unit: "mm", held: !held?.shown },
        { key: "fastest", label: n("fastest"), value: f.fastest_mm, digits: 1, unit: "mm" },
        { key: "rate", label: n("rate"), value: f.rate_per_s, digits: 1, unit: "1/s" },
      ]}
    />
  );
}
