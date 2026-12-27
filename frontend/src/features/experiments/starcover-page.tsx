import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StarcoverRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/starcover";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CLOCK_S,
  COUNT,
  LENGTH_KM,
  PRESS_S,
  RATIO,
  SHAPES,
  SPEED_KM_S,
  TILT_DEG,
  figures,
  stations,
  type Setup,
  type StarcoverFigures,
} from "./simulate/starcover";
import { SIDE } from "./stage";
import { StarcoverComputed, StarcoverModel, StarcoverTrick } from "./starcover-sections";
import { ShadowView } from "./starcover-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The shadow's way over the observers takes this many seconds on the page, however long it really does. */
const PASS_S = 5;
/** The preview's clock runs on so far past the way's end, then the shadow comes anew. */
const PREVIEW_REST = 1.6;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
type Say = (key: string, o?: Record<string, string>) => string;

/**
 * A shadow shows the shape (`experiments.starcover`): an asteroid's shadow sweeps over a line of observers, each times how
 * long a star is gone, and the lengths side by side are the stone's outline; from the browser port (`simulate/starcover.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StarcoverPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.starcover as StarcoverRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="starcover"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.starcover.at.night")}</p>
          <p>{t("experiments.starcover.at.watch")}</p>
        </>
      }
      whatHappens={<StarcoverModel />}
      computed={<StarcoverComputed />}
      sweetSpot={start && <StarcoverTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShadowCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The shadow going over the observers again and again, for the overview; it stands still where it has gone by. */
export function StarcoverPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.starcover as StarcoverRequest | undefined;
  return start ? <PreviewShadow start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewShadow({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  // Null until the first frame, so a preview that never runs shows the whole record.
  const [clock, setClock] = useState<number | null>(null);
  useFrameLoop(running, (dt) => setClock((c) => ((c ?? 0) + dt / PASS_S) % PREVIEW_REST));
  const progress = Math.min(1, clock ?? 1);
  return <ShadowView setup={start} progress={progress} outline={progress >= 1} />;
}

/**
 * What the reader is told: how many timed it, and how large the stone is by their times. An inexact press can cost a time, so
 * "nobody reported one" is told apart from "the shadow met nobody" by who really lost the star (`hidden`).
 */
function statusOf(
  s: Say,
  setup: Setup,
  shown: StarcoverFigures,
  { passing, hidden }: { passing: boolean; hidden: boolean },
  locale: string,
): string {
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  if (passing) return s("passing");
  if (shown.hits === 0) return s(hidden ? "lost" : "none");
  if (shown.measured_km === null) return s("one", { time: n(shown.longest_s, 2), km: n(shown.longest_km) });
  const says = s("sized", {
    hits: String(shown.hits),
    of: String(setup.count),
    km: n(shown.measured_km),
    real: n(shown.true_km),
  });
  const more = [setup.clock_s > 0 && s("clock"), setup.press_s > 0 && s("press")].filter(Boolean);
  return [says, ...more].join(" ");
}

/** The stone, the observers and their clocks, and what follows from their times. */
function Controls({
  setup,
  onSetup,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: StarcoverFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o: Record<string, string> = {}) => t(`experiments.starcover.play.${key}`, o);
  const row = (
    key: Exclude<keyof Setup, "shape" | "seed">,
    name: string,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={p(name)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={p(`${name}_hint`)}
      onChange={(v) => onSetup({ ...setup, [key]: clamp(v, range) })}
    />
  );
  const spread = shown.spread_km;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("count")}
        unit=""
        value={setup.count}
        min={COUNT[0]}
        max={COUNT[1]}
        step={1}
        digits={0}
        hint={p("count_hint")}
        onChange={(v) => onSetup({ ...setup, count: Math.round(clamp(v, COUNT)) })}
      />
      {row("clock_s", "clock", "s", CLOCK_S, 0.1, 1)}
      {row("press_s", "press", "s", PRESS_S, 0.05, 2)}
      {row("tilt_deg", "tilt", "°", TILT_DEG, 5, 0)}
      {row("length_km", "length", "km", LENGTH_KM, 10, 0)}
      {setup.shape === "ellipse" && row("ratio", "ratio", "", RATIO, 0.05, 2)}
      {row("speed_km_s", "speed", "km/s", SPEED_KM_S, 1, 0)}
      <Figures
        tiles={[
          {
            key: "measured",
            label: p("measured_tile"),
            value: shown.measured_km,
            digits: 1,
            unit: "km",
            note:
              shown.measured_km === null
                ? p("measured_none")
                : spread
                  ? p("measured_note", { km: formatNumber(spread, 1, locale) })
                  : undefined,
          },
          { key: "true", label: p("true_tile"), value: shown.true_km, digits: 1, unit: "km" },
          { key: "time", label: p("time_tile"), value: shown.longest_s, digits: 2, unit: "s" },
          { key: "chord", label: p("chord_tile"), value: shown.longest_km, digits: 1, unit: "km" },
          { key: "strip", label: p("strip_tile"), value: shown.strip_km, digits: 1, unit: "km" },
          { key: "area", label: p("area_tile"), value: shown.area_km2, digits: 0, unit: "km²" },
          { key: "shift", label: p("shift_tile"), value: shown.shift_km, digits: 1, unit: "km" },
        ]}
      />
    </>
  );
}

function ShadowCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.starcover.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [outline, setOutline] = useState(false);
  // How far the shadow is on its way, 0 to 1; the page opens with the record complete.
  const [progress, setProgress] = useState(1);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);
  const hidden = useMemo(() => stations(setup).some((station) => station.gone.length > 0), [setup]);

  useFrameLoop(running, (dt) => {
    const next = progress + dt / PASS_S;
    setProgress(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its stone and observers, the shadow gone by.
  useCheckSetting("starcover", (setting) => {
    const n = (key: Exclude<keyof Setup, "shape">) => settingNumber(setting, key, setup[key]);
    setSetup({
      shape: SHAPES.find((shape) => shape === setting.shape) ?? setup.shape,
      length_km: n("length_km"),
      ratio: n("ratio"),
      tilt_deg: n("tilt_deg"),
      speed_km_s: n("speed_km_s"),
      count: n("count"),
      clock_s: n("clock_s"),
      press_s: n("press_s"),
      seed: n("seed"),
    });
    setProgress(1);
    setRunning(false);
    return true;
  });

  /** On with the shadow, or from the start once it has gone by. */
  const go = (on: boolean) => {
    if (on && progress >= 1) setProgress(0);
    setRunning(on);
  };
  const status = statusOf(
    (key, o) => t(`experiments.starcover.play.status.${key}`, o ?? {}),
    setup,
    shown,
    { passing: progress < 1, hidden },
    locale,
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={progress < 1} labels={{ start: p("pass") }} />
          <IconAction
            icon={Shuffle}
            label={p("redraw")}
            variant="secondary"
            disabled={setup.clock_s === 0 && setup.press_s === 0}
            onClick={() => setSetup({ ...setup, seed: setup.seed + 1 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("shape")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.shape}
            onChange={(v: string) => setSetup({ ...setup, shape: SHAPES.find((shape) => shape === v) ?? setup.shape })}
            options={SHAPES.map((shape) => ({ value: shape, label: p(`shapes.${shape}`) }))}
          />
          <Switch label={p("outline")} description={p("outline_hint")} checked={outline} onCheckedChange={setOutline} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ShadowView setup={setup} progress={progress} outline={outline} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={setSetup} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
