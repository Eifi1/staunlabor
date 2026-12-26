import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { RectifierRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rectifier";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RectifierComputed, RectifierModel, RectifierTrick } from "./rectifier-sections";
import { SceneView, shortTime, useRectifierWords, WaveChart } from "./rectifier-views";
import {
  CAPACITOR_UF,
  CIRCUITS,
  DROP_V,
  figures,
  HERTZ,
  LOAD_OHM,
  STEADY_V,
  type CircuitKey,
  type Supply,
  type SupplyFigures,
} from "./simulate/rectifier";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long one swing of the source takes on the page, s: whatever its real pace. */
const SWING_S = 6;
/** The preview's first moment: the source just taking over again from the capacitor. */
const PREVIEW_FROM = 0.15;

const CIRCUIT_KEYS = Object.keys(CIRCUITS) as CircuitKey[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** On by so many seconds, within the two swings the chart shows. */
const onward = (cycles: number, dt: number) => (cycles + dt / SWING_S) % 2;

const diodesFrom = (value: number): Supply["diodes"] => (value === 0 ? 0 : value === 1 ? 1 : 4);

/** The circuit a check case asks for, over the reader's. */
function supplyFrom(current: Supply, setting: CheckSetting): Supply {
  return {
    diodes: diodesFrom(settingNumber(setting, "diodes", current.diodes)),
    smoothed: settingNumber(setting, "smoothed", 1) !== 0,
    capacitor_uf: settingNumber(setting, "capacitor_uf", current.capacitor_uf),
    load_ohm: settingNumber(setting, "load_ohm", current.load_ohm),
    hertz: settingNumber(setting, "hertz", current.hertz),
    drop_v: settingNumber(setting, "drop_v", current.drop_v),
  };
}

/**
 * From to-and-fro to forwards (`experiments.rectifier`): an alternating voltage, the diodes that let it pass one way only and the
 * capacitor that fills the gaps; from the browser port (`simulate/rectifier.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RectifierPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rectifier as RectifierRequest | undefined) ?? null;
  const [chosen, setSupply] = useState<Supply | null>(null);
  const supply = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rectifier"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rectifier.at.socket")}</p>
          <p>{t("experiments.rectifier.at.page")}</p>
        </>
      }
      whatHappens={<RectifierModel />}
      computed={<RectifierComputed />}
      sweetSpot={<RectifierTrick supply={supply} />}
    >
      {defaults.isPending || !supply ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RectifierPlay supply={supply} onSupply={setSupply} />
      )}
    </ExhibitFrame>
  );
}

/** The circuit at work, for the overview. */
export function RectifierPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const supply = defaults.data?.rectifier as RectifierRequest | undefined;
  const [cycles, setCycles] = useState(PREVIEW_FROM);
  useFrameLoop(!paused && supply !== undefined, (dt) => setCycles((c) => onward(c, dt)));
  if (!supply) return <PreviewPending />;
  return <SceneView supply={supply} cycles={cycles} />;
}

/** What the reader is told: what arrives at the device. */
function useStatus(f: SupplyFigures): string {
  const { say, locale } = useRectifierWords();
  const volts = (value: number) => formatNumber(value, 1, locale);
  return say(`play.status.${f.verdict}`, {
    low: volts(f.lowest_v),
    high: volts(f.highest_v),
    pulses: formatNumber(f.pulses_hz, 0, locale),
    least: volts(STEADY_V),
  });
}

/** A small voltage in millivolts, a large one in volts. */
const inVolts = (value: number | null) =>
  value !== null && value < 0.1 ? { value: 1000 * value, unit: "mV" } : { value, unit: "V" };

interface ControlsProps {
  supply: Supply;
  onSupply: (next: Supply) => void;
}

/** The capacitor, the device, the source's pace, the diodes' own voltage, what follows and the figures. */
function SupplyControls({ supply, onSupply }: ControlsProps) {
  const { say } = useRectifierWords();
  const f = useMemo(() => figures(supply), [supply]);
  const status = useStatus(f);
  const p = (key: string) => say(`play.${key}`);
  const bare = supply.diodes === 0;
  return (
    <>
      <Switch
        label={p("smoothed")}
        description={bare ? p("smoothed_bare") : p("smoothed_hint")}
        checked={supply.smoothed && !bare}
        disabled={bare}
        onCheckedChange={(smoothed: boolean) => onSupply({ ...supply, smoothed })}
      />
      <SliderField
        label={p("capacitor")}
        unit="µF"
        value={supply.capacitor_uf}
        min={CAPACITOR_UF[0]}
        max={CAPACITOR_UF[1]}
        step={1}
        digits={1}
        log
        disabled={bare || !supply.smoothed}
        hint={p("capacitor_hint")}
        onChange={(v) => onSupply({ ...supply, capacitor_uf: clamp(v, CAPACITOR_UF) })}
      />
      <SliderField
        label={p("load")}
        unit="Ω"
        value={supply.load_ohm}
        min={LOAD_OHM[0]}
        max={LOAD_OHM[1]}
        step={1}
        digits={0}
        log
        hint={p("load_hint")}
        onChange={(v) => onSupply({ ...supply, load_ohm: clamp(v, LOAD_OHM) })}
      />
      <SliderField
        label={p("hertz")}
        unit="Hz"
        value={supply.hertz}
        min={HERTZ[0]}
        max={HERTZ[1]}
        step={1}
        digits={0}
        log
        hint={p("hertz_hint")}
        onChange={(v) => onSupply({ ...supply, hertz: clamp(v, HERTZ) })}
      />
      <SliderField
        label={p("drop")}
        unit="V"
        value={supply.drop_v}
        min={DROP_V[0]}
        max={DROP_V[1]}
        step={0.1}
        digits={1}
        disabled={bare}
        hint={p("drop_hint")}
        onChange={(v) => onSupply({ ...supply, drop_v: clamp(v, DROP_V) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "mean", label: p("mean_tile"), value: f.mean_v, digits: 1, unit: "V" },
          { key: "current", label: p("current_tile"), value: 1000 * f.mean_a, digits: 0, unit: "mA" },
          { key: "ripple", label: p("ripple_tile"), digits: 2, ...inVolts(f.ripple_v) },
          {
            key: "rule",
            label: p("rule_tile"),
            digits: 2,
            ...inVolts(f.rule_v),
            note: f.rule_v === null ? p("rule_note") : undefined,
          },
          { key: "feeding", label: p("feeding_tile"), value: 100 * f.feeding, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function RectifierPlay({ supply, onSupply }: ControlsProps) {
  const { say, locale } = useRectifierWords();
  const { running, setRunning } = useRunning({});
  const [cycles, setCycles] = useState(0);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => setCycles((c) => onward(c, dt)));

  // A check case's "Set it up": its circuit, at rest at the case's moment.
  useCheckSetting("rectifier", (setting) => {
    onSupply(supplyFrom(supply, setting));
    setCycles(settingNumber(setting, "cycles", 0));
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={cycles > 0} />
          <RestartButton onClick={() => setCycles(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("diodes")}
            labelPlacement="above"
            size="sm"
            value={String(supply.diodes)}
            onChange={(v: string) => onSupply({ ...supply, diodes: diodesFrom(Number(v)) })}
            options={[
              { value: "0", label: p("none") },
              { value: "1", label: p("one") },
              { value: "4", label: p("four") },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            {CIRCUIT_KEYS.map((key) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => onSupply(CIRCUITS[key])}>
                {say(`circuits.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView supply={supply} cycles={cycles} />
            <figcaption className="text-center text-caption text-muted">
              {say("play.caption", { slow: String(SWING_S), real: shortTime(1 / supply.hertz, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <WaveChart supply={supply} cycles={cycles} />
            <figcaption className="text-center text-caption text-muted">{say("chart.wave_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SupplyControls supply={supply} onSupply={onSupply} />
        </div>
      </div>
    </WidgetCard>
  );
}
