import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ContrailRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/contrail";
import { ContrailComputed, ContrailModel, ContrailTrick } from "./contrail-sections";
import { HumidityChart, SkyView } from "./contrail-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EFFICIENCY_PCT,
  figures,
  HEIGHT_KM,
  HUMIDITY_PCT,
  MIXED_UNTIL_S,
  SECONDS,
  WARMER_K,
  type ContrailFigures,
  type Setup,
} from "./simulate/contrail";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview starts anew after so many seconds: by then both jets have left the picture and a short trail is gone. */
const PREVIEW_S = 16;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    height_km: n("height_km"),
    warmer_k: n("warmer_k"),
    humidity_pct: n("humidity_pct"),
    a_pct: n("a_pct"),
    b_pct: n("b_pct"),
    seconds: n("seconds"),
  };
}

/** The port's figures; the clock changes none of them, so they are worked out anew only when another slider moves. */
function useShown({ height_km, warmer_k, humidity_pct, a_pct, b_pct }: Setup): ContrailFigures {
  return useMemo(
    () => figures({ height_km, warmer_k, humidity_pct, a_pct, b_pct, seconds: 0 }),
    [height_km, warmer_k, humidity_pct, a_pct, b_pct],
  );
}

/**
 * The line in the sky (`experiments.contrail`): two jets side by side, one more frugal than the other, and which of them draws a line, from the
 * browser port (`simulate/contrail.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ContrailPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.contrail as ContrailRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="contrail"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.contrail.at.sky")}</p>
          <p>{t("experiments.contrail.at.page")}</p>
        </>
      }
      whatHappens={<ContrailModel />}
      computed={<ContrailComputed />}
      sweetSpot={<ContrailTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ContrailPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** Both jets crossing the picture, again and again, for the overview. */
export function ContrailPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.contrail as ContrailRequest | undefined;
  return start ? <ContrailLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ContrailLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(start.seconds);
  useFrameLoop(running, (dt) => setSeconds((s) => (s + dt) % PREVIEW_S));
  const shown = useShown(start);
  return <SkyView setup={{ ...start, seconds }} shown={shown} />;
}

/** Which of the page's sentences fits this sky. */
function phaseOf({ a, b, stays }: ContrailFigures): string {
  if (!a.draws && !b.draws) return "none";
  const who = a.draws && b.draws ? "both" : a.draws ? "only_a" : "only_b";
  return `${who}_${stays ? "stays" : "fades"}`;
}

/** Whether every jet that draws no line here would draw one lower down: then the air is too thin for it, not too warm. */
function isTooThin(heightKm: number, { a, b }: ContrailFigures): boolean {
  const without = [a, b].filter((jet) => !jet.draws);
  return without.length > 0 && without.every(({ from_km }) => from_km !== null && from_km < heightKm);
}

function useStatus(setup: Setup, shown: ContrailFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const more = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.contrail.play.status_more.${key}`, values);
  /** How long a trail lasts: tenths of a second, seconds or minutes; past the measured thinning only "more than". */
  const lasts = (s: number | null) => {
    if (s === null) return "";
    if (s >= MIXED_UNTIL_S) return more("beyond", { time: `${n(Math.floor(s / 60))}\u00a0min` });
    if (s >= 119.5) return `${n(s / 60)}\u00a0min`;
    return `${n(s, s < 9.95 ? 1 : 0)}\u00a0s`;
  };
  // Rounded down: an exhaust that just misses saturation must not read as having reached it.
  const peak = (pct: number) => n(Math.floor(10 * pct) / 10, 1);
  const { a, b } = shown;
  const values: Record<string, string> = {
    height: n(setup.height_km, 2),
    peak_a: peak(a.peak_pct),
    peak_b: peak(b.peak_pct),
    gap_a: n(a.begins_m ?? 0),
    gap_b: n(b.begins_m ?? 0),
    gone_a: lasts(a.gone_s),
    gone_b: lasts(b.gone_s),
  };
  const beyond = [a, b].some(({ gone_s }) => gone_s !== null && gone_s >= MIXED_UNTIL_S);
  return [
    t(`experiments.contrail.play.status.${phaseOf(shown)}`, values),
    beyond && more("beyond_note"),
    isTooThin(setup.height_km, shown) && more("thin_note"),
  ]
    .filter(Boolean)
    .join(" ");
}

/** The sliders after the clock's: each one's bounds are the engine's. */
const SLIDERS = [
  { key: "height_km", unit: "km", ends: HEIGHT_KM, step: 0.05, digits: 2, hint: false },
  { key: "humidity_pct", unit: "%", ends: HUMIDITY_PCT, step: 1, digits: 0, hint: true },
  { key: "warmer_k", unit: "°C", ends: WARMER_K, step: 0.5, digits: 1, hint: true },
  { key: "a_pct", unit: "%", ends: EFFICIENCY_PCT, step: 1, digits: 0, hint: true },
  { key: "b_pct", unit: "%", ends: EFFICIENCY_PCT, step: 1, digits: 0, hint: false },
] as const;

function Controls({
  setup,
  onTime,
  onHold,
  onChange,
}: {
  setup: Setup;
  onTime: (seconds: number) => void;
  onHold: () => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.contrail.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ key, unit, ends, step, digits, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
      {/* Whoever is in this field stops the clock, or the next frame would write over what he types. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("seconds")}
          unit="s"
          value={setup.seconds}
          min={SECONDS[0]}
          max={SECONDS[1]}
          step={0.5}
          digits={1}
          onChange={(v) => onTime(clamp(v, SECONDS))}
        />
      </div>
    </>
  );
}

/** The air both fly in, and from which height and up to which warmth each draws a line. */
function ContrailTiles({ shown }: { shown: ContrailFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.contrail.play.tiles.${key}`);
  const { a, b } = shown;
  return (
    <Figures
      tiles={[
        { key: "air", label: w("air"), value: shown.air_c, digits: 1, unit: "°C" },
        // Rounded down, as in the sentence: 100 % is where a trail stays.
        { key: "ice", label: w("ice"), value: Math.floor(shown.over_ice_pct), digits: 0, unit: "%" },
        { key: "limit_a", label: w("limit_a"), value: a.threshold_c, digits: 1, unit: "°C" },
        { key: "limit_b", label: w("limit_b"), value: b.threshold_c, digits: 1, unit: "°C" },
        { key: "from_a", label: w("from_a"), value: a.from_km, digits: 2, unit: "km" },
        { key: "from_b", label: w("from_b"), value: b.from_km, digits: 2, unit: "km" },
      ]}
    />
  );
}

function ContrailPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  // The page opens on a still picture with one line in it; the clock starts by hand.
  const { running, setRunning } = useRunning({ preview: false, paused: false, initially: false });
  const shown = useShown(setup);
  const status = useStatus(setup, shown);
  const { seconds } = setup;
  const end = SECONDS[1];

  useFrameLoop(running, (dt) => {
    // A hair short of the end is the end.
    const over = seconds + dt > end - 1e-9;
    onSetup({ ...setup, seconds: over ? end : seconds + dt });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const go = (on: boolean) => {
    if (on && seconds >= end) onSetup({ ...setup, seconds: 0 });
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setTime = (next: number) => {
    setRunning(false);
    onSetup({ ...setup, seconds: next });
  };

  // A check case's "Set it up": its air, its two jets and its time, at rest.
  useCheckSetting("contrail", (setting) => {
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.contrail.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={go} />
          <RestartButton onClick={() => onSetup({ ...setup, seconds: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SkyView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <HumidityChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p role="status" className="min-h-[5lh] text-sm font-medium text-primary">
            {status}
          </p>
          <Controls
            setup={setup}
            onTime={setTime}
            onHold={() => setRunning(false)}
            onChange={(next) => onSetup({ ...setup, ...next })}
          />
          <ContrailTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
