import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VoltaicRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/voltaic";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BULB_A,
  figures,
  LAMPS,
  LEMON_OHM,
  METALS,
  MOST_HOURS,
  RED_V,
  WHITE_V,
  type Battery,
  type Lamp,
  type Metal,
  type VoltaicFigures,
} from "./simulate/voltaic";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VoltaicComputed, VoltaicModel, VoltaicTrick } from "./voltaic-sections";
import { CurrentChart, ROW_LEMONS, RowView } from "./voltaic-views";

/** The resistance slider's ends, Ω. */
const OHM = { lowest: 200, highest: 5000 } as const;
/** The clock: a quarter of an hour a second. */
const HOURS_PER_S = 0.25;
/** How fast the electrons are drawn, units a second: a pace that shows a current, and more with more. */
const PACE = { least: 14, perMa: 90, most: 90 } as const;
/** The preview's row, which lights the red diode. */
const PREVIEW_LEMONS = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pick = <T extends string>(all: readonly T[], value: number | string | undefined, fallback: T): T =>
  all.find((one) => one === value) ?? fallback;

/** The row a check case asks for, over the reader's. */
function setupFrom(current: Battery, setting: CheckSetting): Battery {
  return {
    left: pick(METALS, setting.left, current.left),
    right: pick(METALS, setting.right, current.right),
    lemons: Math.round(settingNumber(setting, "lemons", current.lemons)),
    resistance_ohm: settingNumber(setting, "resistance_ohm", current.resistance_ohm),
    lamp: pick(LAMPS, setting.lamp, current.lamp),
    hours: settingNumber(setting, "hours", 0),
  };
}

/**
 * Current from a lemon (`experiments.voltaic`): two metal plates in a lemon,
 * lemons in a row and a lamp on them, from the browser port
 * (`simulate/voltaic.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function VoltaicPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.voltaic as VoltaicRequest | undefined) ?? null;
  const [chosen, setBattery] = useState<Battery | null>(null);
  const battery = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="voltaic"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.voltaic.at.lemon")}</p>
          <p>{t("experiments.voltaic.at.row")}</p>
          <p>{t("experiments.voltaic.at.volta")}</p>
        </>
      }
      whatHappens={<VoltaicModel />}
      computed={<VoltaicComputed />}
      sweetSpot={<VoltaicTrick />}
    >
      {defaults.isPending || !battery ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VoltaicPlay battery={battery} onBattery={setBattery} />
      )}
    </ExhibitFrame>
  );
}

/** Three lemons lighting the red diode, for the overview. */
export function VoltaicPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.voltaic as VoltaicRequest | undefined;
  return start ? (
    <VoltaicPlay battery={{ ...start, lemons: PREVIEW_LEMONS }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the lamp shines, and why or why not. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  battery: Battery,
  shown: VoltaicFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.voltaic.play.status.${key}`, o);
  const current = n(shown.current_a * 1000, 2);
  if (!shown.negative) return s("same");
  if (battery.lamp === "bulb") {
    return s("bulb", {
      current,
      needs: n(BULB_A * 1000, 0),
      most: n(shown.most_a * 1000, 2),
      lemons: n(shown.bulb_lemons ?? 0, 0),
    });
  }
  if (battery.lamp === "resistor")
    return s("resistor", { current, across: n(shown.lamp_v, 2), open: n(shown.open_v, 2) });
  if (shown.lit) return s("lit", { current, metal: t(`experiments.voltaic.metals_the.${shown.negative}`) });
  return s("dark", {
    open: n(shown.open_v, 2),
    volts: n(battery.lamp === "red" ? RED_V : WHITE_V, 1),
    needed: String(shown.needed),
  });
}

/** The two plates and the lamp, above the views' column. */
function VoltaicChoices({ battery, onChange }: { battery: Battery; onChange: (next: Partial<Battery>) => void }) {
  const { t } = useTranslation();
  const metals = METALS.map((metal) => ({ value: metal, label: t(`experiments.voltaic.metals.${metal}`) }));
  const p = (key: string) => t(`experiments.voltaic.play.${key}`);
  return (
    <>
      {(["left", "right"] as const).map((side) => (
        <ToggleGroup
          key={side}
          label={p(side)}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={battery[side]}
          onChange={(metal: Metal) => onChange({ [side]: metal })}
          options={metals}
        />
      ))}
      <ToggleGroup
        label={p("lamp")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={battery.lamp}
        onChange={(lamp: Lamp) => onChange({ lamp })}
        options={LAMPS.map((lamp) => ({ value: lamp, label: t(`experiments.voltaic.lamps.${lamp}`) }))}
      />
    </>
  );
}

/** The lemons and their resistance, what is seen and the figures, in the column beside the views. */
function VoltaicControls({
  battery,
  onChange,
  shown,
}: {
  battery: Battery;
  onChange: (next: Partial<Battery>) => void;
  shown: VoltaicFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.voltaic.play.${key}`);
  return (
    <>
      <SliderField
        label={p("lemons")}
        unit=""
        value={battery.lemons}
        min={1}
        max={ROW_LEMONS}
        step={1}
        digits={0}
        hint={p("lemons_hint")}
        onChange={(v) => onChange({ lemons: Math.round(clamp(v, 1, ROW_LEMONS)) })}
      />
      <SliderField
        label={p("resistance")}
        unit="Ω"
        value={battery.resistance_ohm}
        min={OHM.lowest}
        max={OHM.highest}
        step={1}
        digits={0}
        marks={[LEMON_OHM]}
        hint={p("resistance_hint")}
        onChange={(v) => onChange({ resistance_ohm: clamp(v, OHM.lowest, OHM.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, battery, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "current", label: p("current_tile"), value: shown.current_a * 1000, digits: 2, unit: "mA" },
          {
            key: "electrons",
            label: p("electrons_tile"),
            value: shown.electrons_s / 1e12,
            digits: 0,
            unit: p("trillion"),
          },
          { key: "cell", label: p("cell_tile"), value: shown.cell_v, digits: 2, unit: "V" },
          { key: "table", label: p("table_tile"), value: shown.table_v, digits: 2, unit: "V" },
          { key: "open", label: p("open_tile"), value: shown.open_v, digits: 2, unit: "V" },
          { key: "lamp", label: p("lamp_tile"), value: shown.lamp_v, digits: 2, unit: "V" },
          { key: "dissolved", label: p("dissolved_tile"), value: shown.dissolved_kg * 1e6, digits: 2, unit: "mg" },
          { key: "gas", label: p("gas_tile"), value: shown.hydrogen_m3 * 1e6, digits: 2, unit: "mL" },
        ]}
      />
    </>
  );
}

function VoltaicPlay({
  battery,
  onBattery,
  preview = false,
  paused = false,
}: { battery: Battery; onBattery?: (next: Battery) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // How far the electrons have come, and in the preview the hours: its row is no state of its own.
  const [phase, setPhase] = useState(0);
  const [previewHours, setPreviewHours] = useState(0);
  const row = preview ? { ...battery, hours: previewHours } : battery;
  const shown = figures(row);
  const flows = shown.current_a > 0;

  // The clock counts the hours the current has flowed, so in the dark it stands.
  useFrameLoop(running && flows, (dt) => {
    setPhase((at) => at + dt * Math.min(PACE.most, PACE.least + PACE.perMa * shown.current_a * 1000));
    const hours = row.hours + dt * HOURS_PER_S;
    if (preview) {
      setPreviewHours(hours % MOST_HOURS);
      return;
    }
    onBattery?.({ ...battery, hours: Math.min(MOST_HOURS, hours) });
    if (hours >= MOST_HOURS) setRunning(false);
  });

  // A check case's "Set it up": its row and its hours, standing still, so the case's figures stay.
  useCheckSetting("voltaic", (setting) => {
    if (preview || !onBattery) return false;
    onBattery(setupFrom(battery, setting));
    setRunning(false);
    return true;
  });

  const scene = <RowView battery={row} shown={shown} phase={phase} />;
  if (preview || !onBattery) return scene;

  const p = (key: string) => t(`experiments.voltaic.play.${key}`);
  /** Another row: its plates are whole again, the clock at naught. */
  const change = (next: Partial<Battery>) => onBattery({ ...battery, ...next, hours: 0 });
  const run = (on: boolean) => {
    if (on && battery.hours >= MOST_HOURS) change({});
    setRunning(on);
  };
  const { needed } = shown;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={battery.hours > 0} />
          <RestartButton onClick={() => change({})} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={needed === null || needed > ROW_LEMONS || battery.lemons >= needed}
            onClick={() => needed !== null && change({ lemons: needed })}
          >
            {p("until")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <VoltaicChoices battery={battery} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <CurrentChart battery={battery} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.voltaic.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <VoltaicControls battery={battery} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
