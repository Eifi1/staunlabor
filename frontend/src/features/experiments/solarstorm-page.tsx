import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SolarstormRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/solarstorm";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GROUND_OHM_M,
  LENGTH_KM,
  LINES,
  PERIOD_MIN,
  SATURATION_A,
  SWING_NT,
  type Storm,
  type StormFigures,
} from "./simulate/solarstorm";
import { SolarstormComputed, SolarstormModel, SolarstormTrick } from "./solarstorm-sections";
import { amperes, LengthChart, SceneView } from "./solarstorm-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One swing of minutes takes so many seconds on the screen. */
const SWING_S = 8;
/** The drawing starts an eighth of a swing on, where the current is at its peak: a still picture shows it. */
const START_SHARE = 0.125;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The storm and line a check case asks for, over the reader's. */
function stormFrom(storm: Storm, setting: CheckSetting): Storm {
  const n = (key: keyof Storm) => settingNumber(setting, key, storm[key]);
  return {
    swing_nt: n("swing_nt"),
    period_min: n("period_min"),
    ground_ohm_m: n("ground_ohm_m"),
    length_km: n("length_km"),
    line_kv: n("line_kv"),
  };
}

/**
 * The storm that cuts the power (`experiments.solarstorm`): a magnetic swing makes a field along the ground, and a long line
 * earthed at both ends carries the current it drives, from the browser port (`simulate/solarstorm.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SolarstormPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.solarstorm as SolarstormRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="solarstorm"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.solarstorm.at.night")}</p>
          <p>{t("experiments.solarstorm.at.you")}</p>
        </>
      }
      whatHappens={<SolarstormModel />}
      computed={<SolarstormComputed />}
      sweetSpot={<SolarstormTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SolarstormPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The current swinging through the line and the ground, for the overview. */
export function SolarstormPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.solarstorm as SolarstormRequest | undefined;
  return start ? <SolarstormPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The peak in words: the field along the ground, each conductor's current, and the transformers' mark. */
function useStatus(shown: StormFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    field: `${formatNumber(shown.field_v_km, 2, locale)}\u00a0V/km`,
    amps: amperes(shown.phase_a, locale),
    mark: `${formatNumber(SATURATION_A, 0, locale)}\u00a0A`,
    endless: amperes(shown.endless_a, locale),
  };
  const level = shown.saturates ? "over" : shown.saturation_km === null ? "never" : "under";
  const s = (key: string) => t(`experiments.solarstorm.play.status.${key}`, values);
  return `${s("peak")} ${s(level)}`;
}

/** The magnetic swing and its time, the ground, the line's length. */
function SolarstormSliders({ storm, onChange }: { storm: Storm; onChange: (change: Partial<Storm>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.solarstorm.play.${key}`);
  return (
    <>
      <SliderField
        label={p("swing")}
        unit="nT"
        value={storm.swing_nt}
        min={SWING_NT[0]}
        max={SWING_NT[1]}
        step={1}
        digits={0}
        log
        hint={p("swing_hint")}
        onChange={(v) => onChange({ swing_nt: clamp(v, SWING_NT) })}
      />
      <SliderField
        label={p("period")}
        unit="min"
        value={storm.period_min}
        min={PERIOD_MIN[0]}
        max={PERIOD_MIN[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ period_min: clamp(v, PERIOD_MIN) })}
      />
      <SliderField
        label={p("ground")}
        readoutClassName="w-36"
        unit="Ω·m"
        value={storm.ground_ohm_m}
        min={GROUND_OHM_M[0]}
        max={GROUND_OHM_M[1]}
        step={1}
        digits={0}
        log
        hint={p("ground_hint")}
        onChange={(v) => onChange({ ground_ohm_m: clamp(v, GROUND_OHM_M) })}
      />
      <SliderField
        label={p("length")}
        unit="km"
        value={storm.length_km}
        min={LENGTH_KM[0]}
        max={LENGTH_KM[1]}
        step={5}
        digits={0}
        onChange={(v) => onChange({ length_km: clamp(v, LENGTH_KM) })}
      />
    </>
  );
}

function SolarstormTiles({ shown }: { shown: StormFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.solarstorm.play.tiles.${key}`);
  const digits = (value: number) => (value < 99.95 ? 1 : 0);
  return (
    <Figures
      tiles={[
        { key: "rate", label: p("rate"), value: shown.rate_nt_min, digits: digits(shown.rate_nt_min), unit: "nT/min" },
        { key: "voltage", label: p("voltage"), value: shown.voltage_v, digits: digits(shown.voltage_v), unit: "V" },
        { key: "loop", label: p("loop"), value: shown.loop_ohm, digits: 2, unit: "Ω" },
        { key: "current", label: p("current"), value: shown.current_a, digits: digits(shown.current_a), unit: "A" },
        { key: "from", label: p("from"), value: shown.saturation_km, digits: 0, unit: "km" },
        { key: "depth", label: p("depth"), value: shown.depth_km, digits: 0, unit: "km" },
      ]}
    />
  );
}

function SolarstormPlay({ start, preview = false, paused = false }: { start: Storm } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [storm, setStorm] = useState<Storm>(start);
  const [share, setShare] = useState(START_SHARE);
  const shown = useMemo(() => figures(storm), [storm]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => setShare((now) => (now + dt / SWING_S) % 1));

  // A check case's "Set it up": its magnetic swing, its ground and its line.
  useCheckSetting("solarstorm", (setting) => {
    if (preview) return false;
    setStorm(stormFrom(storm, setting));
    return true;
  });

  const scene = <SceneView storm={storm} shown={shown} share={share} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.solarstorm.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.line")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(storm.line_kv)}
            onChange={(kv: string) => setStorm({ ...storm, line_kv: Number(kv) })}
            options={Object.keys(LINES).map((kv) => ({ value: kv, label: `${kv}\u00a0kV` }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LengthChart storm={storm} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SolarstormSliders storm={storm} onChange={(change) => setStorm({ ...storm, ...change })} />
          <SolarstormTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
