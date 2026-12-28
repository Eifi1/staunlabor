import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CloudchargeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cloudcharge";
import { CloudchargeComputed, CloudchargeModel, CloudchargeTrick } from "./cloudcharge-sections";
import { CloudView, FieldChart } from "./cloudcharge-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHARGE_FC,
  CRYSTALS_L,
  figures,
  FLASH_V_M,
  GRAUPEL_M3,
  moment,
  SIZE_MM,
  TEMP_C,
  WATCH_S,
  type ChargeFigures,
  type Moment,
  type Setup,
} from "./simulate/cloudcharge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A minute of the cloud's time in a second. */
const PACE = 60;
/** The preview: slower, from two minutes before the first flash to three after it, over and over, s. */
const PREVIEW = { pace: 20, from: 780, to: 1080 } as const;
/** The buttons: the storm's middle, the temperature at which nothing is parted, a warmer layer, and bigger soft hail. */
const CLOUDS = [
  ["cold", { temp_c: -20, size_mm: 3 }],
  ["turning", { temp_c: -15, size_mm: 3 }],
  ["warm", { temp_c: -10, size_mm: 3 }],
  ["big", { temp_c: -20, size_mm: 4 }],
] as const;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.cloudcharge.play.status",
  widest: {
    neutral: { min: "00.0" },
    grows: { min: "00.0", charge: "00.0", field: "000" },
    flashed: { min: "00.0", flashes: "000", field: "000" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The cloud a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    temp_c: n("temp_c"),
    charge_fc: n("charge_fc"),
    size_mm: n("size_mm"),
    graupel_m3: n("graupel_m3"),
    crystals_l: n("crystals_l"),
  };
}

/**
 * How a cloud charges itself (`experiments.cloudcharge`): soft hail and ice crystals part charge as they touch, and the fall draws it apart until
 * lightning goes, from the browser port (`simulate/cloudcharge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CloudchargePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloudcharge as CloudchargeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cloudcharge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cloudcharge.at.cloud")}</p>
          <p>{t("experiments.cloudcharge.at.page")}</p>
        </>
      }
      whatHappens={<CloudchargeModel />}
      computed={<CloudchargeComputed />}
      sweetSpot={<CloudchargeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CloudchargePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The minutes around the first flash, again and again, for the overview. */
export function CloudchargePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloudcharge as CloudchargeRequest | undefined;
  return start ? <CloudchargePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits the cloud just now. */
function phaseOf(shown: ChargeFigures, now: Moment, seconds: number): string {
  if (shown.graupel_fc === 0) return "neutral";
  if (seconds === 0) return "fresh";
  if (now.flashes > 0) return "flashed";
  return seconds >= WATCH_S ? "none" : "grows";
}

function useStatus(shown: ChargeFigures, now: Moment, seconds: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  // Rounded down, so that the sentence never runs ahead of the flash; a hair is forgiven, or 186 would read 185.
  const down = (value: number, digits: number) =>
    formatNumber(Math.floor(value * 10 ** digits + 1e-6) / 10 ** digits, digits, locale);
  const words: Record<string, string> = {
    min: down(seconds / 60, 1),
    charge: down(now.parted_c, 1),
    field: down(Math.abs(now.kv_m), 0),
    most: formatNumber(FLASH_V_M / 1000, 0, locale),
    flashes: formatNumber(now.flashes, 0, locale),
  };
  return t(`experiments.cloudcharge.play.status.${phaseOf(shown, now, seconds)}`, words);
}

/** The five numbers of the cloud's layer, one slider each. */
const SLIDERS = [
  { key: "temp_c", unit: "°C", range: TEMP_C, step: 0.5, digits: 1, hint: true },
  { key: "size_mm", unit: "mm", range: SIZE_MM, step: 0.1, digits: 1, hint: false },
  { key: "graupel_m3", unit: "1/m³", range: GRAUPEL_M3, step: 10, digits: 0, hint: false },
  { key: "crystals_l", unit: "1/L", range: CRYSTALS_L, step: 5, digits: 0, hint: false },
  { key: "charge_fc", unit: "fC", range: CHARGE_FC, step: 1, digits: 0, hint: true },
] as const;

function Controls({
  setup,
  seconds,
  onTime,
  onChange,
}: {
  setup: Setup;
  seconds: number;
  onTime: (seconds: number) => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cloudcharge.play.${key}`);
  return (
    <>
      {/* A number typed while the clock runs would be overwritten by the next frame: the clock stops. */}
      <div onFocusCapture={() => onTime(seconds)}>
        <SliderField
          label={p("time")}
          unit="min"
          value={seconds / 60}
          min={0}
          max={WATCH_S / 60}
          step={0.1}
          digits={1}
          onChange={(minutes) => onTime(clamp(60 * minutes, [0, WATCH_S]))}
        />
      </div>
      {SLIDERS.map(({ key, unit, range, step, digits, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={range[0]}
          max={range[1]}
          step={step}
          digits={digits}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: clamp(v, range) })}
        />
      ))}
    </>
  );
}

/** What a touch leaves, the fall, the charge parted in a minute, the flashes and how much ice the reader has put into the air. */
function CloudTiles({ shown }: { shown: ChargeFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.cloudcharge.play.${key}`);
  const [first] = shown.flashes;
  const minutes = (key: string, seconds: number | undefined | null, note: string): Tile => {
    const label = w(`tiles.${key}`);
    if (seconds === undefined || seconds === null) return { key, label, value: null, digits: 1, note: w(note) };
    return { key, label, value: seconds / 60, digits: 1, unit: "min" };
  };
  return (
    <Figures
      tiles={[
        { key: "touch", label: w("tiles.touch"), value: shown.graupel_fc, digits: 1, unit: "fC" },
        { key: "fall", label: w("tiles.fall"), value: shown.fall_m_s, digits: 1, unit: "m/s" },
        { key: "ice", label: w("tiles.ice"), value: shown.graupel_g_m3, digits: 1, unit: "g/m³" },
        { key: "every", label: w("tiles.every"), value: 1 / shown.touches_s, digits: 1, unit: "s" },
        { key: "parted", label: w("tiles.parted"), value: shown.parted_c_km3_min, digits: 2, unit: "C" },
        minutes("first", first?.t_s, "no_flash"),
        minutes("interval", shown.interval_s, first ? "one_flash" : "no_flash"),
        first
          ? { key: "taken", label: w("tiles.taken"), value: first.charge_c, digits: 1, unit: "C" }
          : { key: "taken", label: w("tiles.taken"), value: null, digits: 1, note: w("no_flash") },
      ]}
    />
  );
}

function CloudchargePlay({ start, preview = false, paused = false }: { start: CloudchargeRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState<number>(preview ? PREVIEW.from : 0);
  // The whole hour, worked out anew only when a slider moves.
  const shown = useMemo(() => figures(setup), [setup]);
  const now = moment(setup, shown, seconds);
  const status = useStatus(shown, now, seconds);

  useFrameLoop(running, (dt) => {
    if (preview) {
      const next = seconds + dt * PREVIEW.pace;
      setSeconds(next > PREVIEW.to ? PREVIEW.from : next);
      return;
    }
    const next = seconds + dt * PACE;
    // A hair short of the end is the end.
    const over = next > WATCH_S - 1e-6;
    setSeconds(over ? WATCH_S : next);
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && seconds >= WATCH_S) setSeconds(0);
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setTime = (next: number) => {
    setRunning(false);
    setSeconds(next);
  };

  // A check case's "Set it up": its cloud, at rest at its first flash, or uncharged where none comes.
  useCheckSetting("cloudcharge", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setSetup(next);
    setTime(figures(next).flashes[0]?.t_s ?? 0);
    return true;
  });

  const scene = <CloudView setup={setup} shown={shown} now={now} seconds={seconds} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.cloudcharge.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {CLOUDS.map(([key, cloud]) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => setSetup({ ...setup, ...cloud })}>
              {p(`clouds.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <FieldChart shown={shown} now={now} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            seconds={seconds}
            onTime={setTime}
            onChange={(next) => setSetup({ ...setup, ...next })}
          />
          <CloudTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
