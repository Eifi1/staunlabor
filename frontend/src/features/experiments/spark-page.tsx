import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SparkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spark";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ATM_PA,
  GASES,
  ULTIMATE_PA,
  figures,
  pumpedPa,
  type GasName,
  type SparkFigures,
  type Tube,
} from "./simulate/spark";
import { SparkComputed, SparkModel, SparkTrick } from "./spark-sections";
import { CurveView, SceneView, pressureText, voltText } from "./spark-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the supply in V, the gap in cm, the pressure in Pa (the pump's limit to the air outside), γ. */
const SUPPLY_V = { lowest: 100, highest: 100_000 } as const;
const GAP_CM = { lowest: 0.1, highest: 10 } as const;
const PRESSURE_PA = { lowest: ULTIMATE_PA, highest: ATM_PA } as const;
const GAMMA = { lowest: 0.001, highest: 0.1 } as const;
/** The preview's loop, s: the pump from the air outside to its limit, 13.8 s, and a rest. */
const PREVIEW_LOOP_S = 16;
/** How often a spark's zigzag changes, a second. */
const FLICKER_HZ = 20;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isGas = (name: unknown): name is GasName => typeof name === "string" && Object.hasOwn(GASES, name);

/** The tube a check case asks for, over the reader's. */
function tubeFrom(current: Tube, setting: CheckSetting): Tube {
  const n = (key: "gap_m" | "pressure_pa" | "gamma" | "supply_v") => settingNumber(setting, key, current[key]);
  return {
    gas: isGas(setting.gas) ? setting.gas : current.gas,
    gap_m: n("gap_m"),
    pressure_pa: n("pressure_pa"),
    gamma: n("gamma"),
    supply_v: n("supply_v"),
  };
}

/**
 * When does the spark jump? (`experiments.spark`): a gap between two discs in a
 * tube, a supply and a pump; the gas breaks down where Paschen's law says, from
 * the browser port (`simulate/spark.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SparkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spark as SparkRequest | undefined) ?? null;
  const [chosen, setTube] = useState<Tube | null>(null);
  const tube = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="spark"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spark.at.tube")}</p>
          <p>{t("experiments.spark.at.pump")}</p>
          <p>{t("experiments.spark.at.question")}</p>
        </>
      }
      whatHappens={<SparkModel />}
      computed={<SparkComputed />}
      sweetSpot={<SparkTrick tube={start} />}
    >
      {defaults.isPending || !tube ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SparkPlay tube={tube} onTube={setTube} />
      )}
    </ExhibitFrame>
  );
}

/** The pump drawing the air out of the page's tube, the glow lighting and going out, again and again. */
export function SparkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spark as SparkRequest | undefined;
  return start ? <SparkPlay tube={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the gas breaks down, and if not, which way the pressure must go. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  tube: Tube,
  shown: SparkFigures,
  locale: string,
) {
  const s = (key: string, o: Record<string, string>) => t(`experiments.spark.play.status.${key}`, o);
  const v = (x: number) => voltText(x, locale);
  const p = (x: number) => pressureText(x, locale);
  if (shown.breakdown_v === null)
    return s("wall", { wall: p(shown.wall_pa), k: formatNumber(shown.needed, 1, locale) });
  const now = { p: p(tube.pressure_pa), vb: v(shown.breakdown_v), supply: v(tube.supply_v) };
  if (shown.lit) return s("lit", now);
  if (shown.high_pa === null || shown.low_pa === null) {
    return s("weak", { ...now, least: v(shown.least_v), at: p(shown.least_pa) });
  }
  if (tube.pressure_pa > shown.high_pa) return s("dense", { ...now, high: p(shown.high_pa) });
  return s("thin", { ...now, low: p(shown.low_pa) });
}

/** A voltage's tile: volts under a kilovolt, else kilovolts. */
const voltTile = (key: string, label: string, v: number | null, note?: string): Tile =>
  v !== null && v >= 1000
    ? { key, label, value: v / 1000, digits: 2, unit: "kV", note }
    : { key, label, value: v, digits: 0, unit: "V", note };

/** A pressure's tile: pascals under a kilopascal, else kilopascals. */
const pressureTile = (key: string, label: string, p: number | null, note?: string): Tile =>
  p !== null && p >= 1000
    ? { key, label, value: p / 1000, digits: 2, unit: "kPa", note }
    : { key, label, value: p, digits: 1, unit: "Pa", note };

/** The figures under the sliders. */
function SparkFigureTiles({ shown }: { shown: SparkFigures }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.spark.play.tiles.${key}`);
  const never = shown.breakdown_v === null ? f("never") : undefined;
  const window = shown.high_pa === null ? f("too_weak") : undefined;
  return (
    <Figures
      tiles={[
        voltTile("breakdown", f("breakdown"), shown.breakdown_v, never),
        {
          key: "field",
          label: f("field"),
          value: shown.field_v_m === null ? null : shown.field_v_m / 1e6,
          digits: 2,
          unit: "kV/mm",
        },
        {
          key: "ep",
          label: f("e_over_p"),
          value: shown.e_over_p,
          digits: 0,
          unit: "V/(Pa·m)",
          note: shown.e_over_p !== null && !shown.fitted ? f("outside_fit") : undefined,
        },
        voltTile("least", f("least"), shown.least_v),
        voltTile("measured", f("measured"), shown.measured_least_v),
        pressureTile("lights", f("lights"), shown.high_pa, window),
        pressureTile("out", f("out"), shown.low_pa, window),
        { key: "paths", label: f("paths"), value: shown.free_paths, digits: shown.free_paths < 100 ? 1 : 0 },
        { key: "per_path", label: f("per_path"), value: shown.volts_per_path, digits: 1, unit: "V" },
      ]}
    />
  );
}

/** The supply, the gap, the pressure and the cathode, what is seen and the figures, in the column beside the views. */
function SparkControls({ tube, onTube, shown }: { tube: Tube; onTube: (next: Tube) => void; shown: SparkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spark.play.${key}`);
  return (
    <>
      <SliderField
        label={p("supply")}
        unit="V"
        value={tube.supply_v}
        min={SUPPLY_V.lowest}
        max={SUPPLY_V.highest}
        step={1}
        digits={0}
        log
        marks={[1000, 30_000]}
        hint={p("supply_hint")}
        onChange={(v) => onTube({ ...tube, supply_v: clamp(v, SUPPLY_V.lowest, SUPPLY_V.highest) })}
      />
      <SliderField
        label={p("pressure")}
        unit="Pa"
        value={tube.pressure_pa}
        min={PRESSURE_PA.lowest}
        max={PRESSURE_PA.highest}
        step={1}
        digits={1}
        log
        marks={[shown.least_pa]}
        readoutClassName="w-36"
        hint={p("pressure_hint")}
        onChange={(v) => onTube({ ...tube, pressure_pa: clamp(v, PRESSURE_PA.lowest, PRESSURE_PA.highest) })}
      />
      <SliderField
        label={p("gap")}
        unit="cm"
        value={tube.gap_m * 100}
        min={GAP_CM.lowest}
        max={GAP_CM.highest}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("gap_hint")}
        onChange={(v) => onTube({ ...tube, gap_m: clamp(v, GAP_CM.lowest, GAP_CM.highest) / 100 })}
      />
      <SliderField
        label={p("gamma")}
        unit=""
        value={tube.gamma}
        min={GAMMA.lowest}
        max={GAMMA.highest}
        step={0.0001}
        digits={4}
        log
        marks={[0.01]}
        hint={p("gamma_hint")}
        onChange={(v) => onTube({ ...tube, gamma: clamp(v, GAMMA.lowest, GAMMA.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, tube, shown, locale)}
      </p>
      <SparkFigureTiles shown={shown} />
    </>
  );
}

function SparkPlay({
  tube,
  onTube,
  preview = false,
  paused = false,
}: { tube: Tube; onTube?: (next: Tube) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  // In the preview the pump runs from the page's start on the loop's clock.
  const drawn = preview ? { ...tube, pressure_pa: pumpedPa(tube.pressure_pa, clock) } : tube;
  const shown = figures(drawn);

  // The pump: each frame the pressure falls by e^(−dt·S/V), down to the pump's limit, where it stops.
  useFrameLoop(running, (dt) => {
    if (preview || !onTube) {
      setClock((c) => (c + dt) % PREVIEW_LOOP_S);
      return;
    }
    setClock((c) => c + dt);
    const next = pumpedPa(tube.pressure_pa, dt);
    onTube({ ...tube, pressure_pa: next });
    if (next <= ULTIMATE_PA) setRunning(false);
  });

  // A check case's "Set it up": its gas, gap, pressure, cathode and supply, the pump stopped.
  useCheckSetting("spark", (setting) => {
    if (preview || !onTube) return false;
    setRunning(false);
    onTube(tubeFrom(tube, setting));
    return true;
  });

  const frame = Math.floor(clock * FLICKER_HZ);
  const scene = <SceneView tube={drawn} shown={shown} frame={frame} />;
  if (preview || !onTube) return scene;

  const p = (key: string) => t(`experiments.spark.play.${key}`);
  const change = (next: Tube) => onTube(next);
  const atLimit = tube.pressure_pa <= ULTIMATE_PA;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={tube.pressure_pa < ATM_PA}
            disabled={atLimit && !running}
          />
          <RestartButton
            labels={{ restart: p("vent") }}
            onClick={() => {
              setRunning(false);
              change({ ...tube, pressure_pa: ATM_PA });
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              change({ ...tube, pressure_pa: clamp(shown.least_pa, PRESSURE_PA.lowest, PRESSURE_PA.highest) })
            }
          >
            {p("minimum")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} max-w-xs space-y-3`}>
          <Select
            label={p("gas")}
            value={tube.gas}
            onChange={(e) => isGas(e.target.value) && change({ ...tube, gas: e.target.value })}
          >
            {Object.keys(GASES).map((name) => (
              <option key={name} value={name}>
                {t(`experiments.spark.play.gases.${name}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveView tube={tube} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spark.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SparkControls tube={tube} onTube={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
