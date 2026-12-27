import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlipVertical2 } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WatchbalanceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/watchbalance";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AMPLITUDE_DEG,
  BEATS,
  figures,
  IMBALANCE_UG_CM,
  TEMPERATURE_C,
  TURN_DEG,
  type BalanceFigures,
  type Posture,
  type Spring,
  type Watch,
} from "./simulate/watchbalance";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WatchbalanceComputed, WatchbalanceModel, WatchbalanceTrick } from "./watchbalance-sections";
import { RateChart, SceneView, signed } from "./watchbalance-views";

/** How many times slowed the wheel is drawn, and after how many of its own seconds the film starts over: a whole number of
 *  swings at every beat. */
const SLOWED = 10;
const FILM_S = 2;
/** Below so many seconds a day the page calls a rate right. */
const RIGHT_S = 0.05;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The watch a check case asks for, over the reader's. */
function watchFrom(watch: Watch, setting: CheckSetting): Watch {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const { posture, spring } = setting;
  return {
    amplitude_deg: n("amplitude_deg", watch.amplitude_deg),
    imbalance_ug_cm: n("imbalance_ug_cm", watch.imbalance_ug_cm),
    turn_deg: n("turn_deg", watch.turn_deg),
    posture: posture === "upright" || posture === "flat" ? posture : watch.posture,
    beats_h: n("beats_h", watch.beats_h),
    temperature_c: n("temperature_c", watch.temperature_c),
    spring: spring === "alloy" || spring === "steel" ? spring : watch.spring,
  };
}

/**
 * The heart of the watch (`experiments.watchbalance`): a balance wheel on its hairspring, turned and warmed as on a wrist, from
 * the browser port (`simulate/watchbalance.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function WatchbalancePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.watchbalance as WatchbalanceRequest | undefined) ?? null;
  const [chosen, setWatch] = useState<Watch | null>(null);
  const watch = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="watchbalance"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.watchbalance.at.watch")}</p>
          <p>{t("experiments.watchbalance.at.you")}</p>
        </>
      }
      whatHappens={<WatchbalanceModel />}
      computed={<WatchbalanceComputed />}
      sweetSpot={<WatchbalanceTrick watch={start} />}
    >
      {defaults.isPending || !watch ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WatchbalancePlay watch={watch} onWatch={setWatch} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel swinging, slowed, for the overview. */
export function WatchbalancePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.watchbalance as WatchbalanceRequest | undefined;
  return start ? <WatchbalancePlay watch={start} preview paused={paused} /> : <PreviewPending />;
}

/** How the watch hangs, how far its wheel swings, its heavy spot, its warmth, its spring and its beat. */
function WatchbalanceSliders({ watch, onWatch }: { watch: Watch; onWatch: (next: Partial<Watch>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.watchbalance.play.${key}`);
  return (
    <>
      <SliderField
        label={p("amplitude")}
        unit="°"
        value={watch.amplitude_deg}
        min={AMPLITUDE_DEG[0]}
        max={AMPLITUDE_DEG[1]}
        step={1}
        digits={0}
        marks={[220, 270]}
        hint={p("amplitude_hint")}
        onChange={(v) => onWatch({ amplitude_deg: clamp(v, AMPLITUDE_DEG) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={watch.turn_deg}
        min={TURN_DEG[0]}
        max={TURN_DEG[1]}
        step={5}
        digits={0}
        marks={[90, 180, 270]}
        hint={p("turn_hint")}
        onChange={(v) => onWatch({ turn_deg: clamp(v, TURN_DEG) })}
      />
      <SliderField
        label={p("imbalance")}
        unit="µg·cm"
        value={watch.imbalance_ug_cm}
        min={IMBALANCE_UG_CM[0]}
        max={IMBALANCE_UG_CM[1]}
        step={0.1}
        digits={1}
        marks={[5.4]}
        hint={p("imbalance_hint")}
        onChange={(v) => onWatch({ imbalance_ug_cm: clamp(v, IMBALANCE_UG_CM) })}
      />
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={watch.temperature_c}
        min={TEMPERATURE_C[0]}
        max={TEMPERATURE_C[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("temperature_hint")}
        onChange={(v) => onWatch({ temperature_c: clamp(v, TEMPERATURE_C) })}
      />
      <ToggleGroup
        label={p("spring")}
        labelPlacement="above"
        size="sm"
        value={watch.spring}
        onChange={(spring: Spring) => onWatch({ spring })}
        options={[
          { value: "alloy", label: p("alloy") },
          { value: "steel", label: p("steel") },
        ]}
      />
      <ToggleGroup
        label={p("beats")}
        labelPlacement="above"
        size="sm"
        value={String(watch.beats_h)}
        onChange={(beats: string) => onWatch({ beats_h: Number(beats) })}
        options={BEATS.map((beats) => ({ value: String(beats), label: formatNumber(beats / 3600, 0, locale) }))}
      />
    </>
  );
}

/** What the watch does, in words and in numbers. */
function WatchbalanceReadout({ shown }: { shown: BalanceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.watchbalance.play.${key}`, o);
  const { rate_s, spot_s, warmth_s } = shown;
  const verdict = Math.abs(rate_s) < RIGHT_S ? "right" : rate_s > 0 ? "gains" : "loses";
  const spotted = Math.abs(spot_s) >= RIGHT_S;
  const warmed = Math.abs(warmth_s) >= RIGHT_S;
  /** What a tile of one decimal would write as "−0.0" is naught. */
  const tidy = (v: number) => (Math.abs(v) < RIGHT_S ? 0 : v);
  // Two small ones may add up to a rate that counts: then both are named.
  const both = spotted === warmed && (spotted || verdict !== "right");
  const why = both ? "both" : spotted ? "spot" : warmed ? "warmth" : "none";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${verdict}`, { s: formatNumber(Math.abs(rate_s), 1, locale) })}{" "}
        {p(`why.${why}`, { spot: signed(spot_s, 1, locale), warmth: signed(warmth_s, 1, locale) })}
      </p>
      <Figures
        tiles={[
          { key: "rate", label: p("rate"), value: tidy(rate_s), digits: 1, unit: "s", note: p("rate_note") },
          { key: "month", label: p("month"), value: tidy(shown.month_s / 10) * 10, digits: 0, unit: "s" },
          { key: "spot", label: p("spot_tile"), value: tidy(spot_s), digits: 1, unit: "s", note: p("day_note") },
          { key: "over", label: p("over_tile"), value: tidy(shown.over_s), digits: 1, unit: "s", note: p("day_note") },
          { key: "warmth", label: p("warmth_tile"), value: tidy(warmth_s), digits: 1, unit: "s", note: p("day_note") },
          { key: "share", label: p("share"), value: 1000 * shown.share, digits: 2, unit: "‰", note: p("share_note") },
          {
            key: "stiffness",
            label: p("stiffness"),
            value: shown.stiffness_nnm,
            digits: 0,
            unit: "nN·m",
            note: p("stiffness_note"),
          },
        ]}
      />
    </>
  );
}

function WatchbalancePlay({
  watch,
  onWatch,
  preview = false,
  paused = false,
}: { watch: Watch; onWatch?: (next: Watch) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(watch), [watch]);

  useFrameLoop(running, (dt) => setSeconds((now) => (now + dt / SLOWED) % FILM_S));

  // A check case's "Set it up": its watch, the wheel swinging.
  useCheckSetting("watchbalance", (setting) => {
    if (preview || !onWatch) return false;
    onWatch(watchFrom(watch, setting));
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView watch={watch} shown={shown} t={seconds} />;
  if (preview || !onWatch) return scene;

  const p = (key: string) => t(`experiments.watchbalance.play.${key}`);
  const change = (next: Partial<Watch>) => onWatch({ ...watch, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} />
          <IconAction
            icon={FlipVertical2}
            label={p("over")}
            disabled={watch.posture === "flat"}
            onClick={() => change({ turn_deg: (watch.turn_deg + 180) % 360 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("posture")}
            labelPlacement="above"
            size="sm"
            value={watch.posture}
            onChange={(posture: Posture) => change({ posture })}
            options={[
              { value: "upright", label: p("upright") },
              { value: "flat", label: p("flat") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateChart watch={watch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.watchbalance.chart.rate_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WatchbalanceSliders watch={watch} onWatch={change} />
          <WatchbalanceReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
