import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FuelcellRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fuelcell";
import { ExhibitFrame } from "./exhibit-frame";
import { FuelcellComputed, FuelcellModel, FuelcellTrick } from "./fuelcell-sections";
import { CellView, CurveChart } from "./fuelcell-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, SKIN_MOHM, SUPPLY_A, type FuelcellFigures, type Setup } from "./simulate/fuelcell";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the least current in A, the skin in mΩ, the supply in A, the cells in a row. */
const LOWEST_A = 0.1;
const SKIN = { lowest: 5, highest: 60 } as const;
const SUPPLY = { lowest: 5, highest: 40 } as const;
const CELLS = { lowest: 1, highest: 100 } as const;
/** How many times the measured cell's catalyst. */
const CATALYSTS = [0.01, 1, 100] as const;
/** Under this voltage of a cell the status speaks of a short circuit. */
const SHORT_V = 0.01;
/** So near its most the power is the most, as far as its figures show. */
const AT_PEAK = 0.9995;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How many rounds a second the picture's molecules make: more with more current, and never a flicker. */
const roundsPerS = (currentA: number) => clamp(currentA / 20, 0.05, 0.8);

const setupOf = ({ current_a, catalyst, skin_mohm, supply_a, cells }: FuelcellRequest): Setup => ({
  current_a,
  catalyst,
  skin_mohm,
  supply_a,
  cells,
});

/** The cell a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    current_a: n("current_a"),
    catalyst: n("catalyst"),
    skin_mohm: n("skin_mohm"),
    supply_a: n("supply_a"),
    cells: Math.round(n("cells")),
  };
}

/** The rounds the molecules have made while `running`, faster or slower with the current. */
function useRounds(running: boolean, currentA: number) {
  const [round, setRound] = useState(0);
  useFrameLoop(running, (dt) => setRound((r) => (r + dt * roundsPerS(currentA)) % 1));
  return round;
}

/**
 * Power from hydrogen without a fire (`experiments.fuelcell`): a fuel cell whose skin lets the
 * nuclei through and sends the electrons round by a lamp, from the browser port
 * (`simulate/fuelcell.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function FuelcellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.fuelcell as FuelcellRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="fuelcell"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fuelcell.at.cell")}</p>
          <p>{t("experiments.fuelcell.at.play")}</p>
        </>
      }
      whatHappens={<FuelcellModel />}
      computed={<FuelcellComputed />}
      sweetSpot={<FuelcellTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FuelcellPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cell at its most power, the molecules on their way, for the overview. */
export function FuelcellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const sent = defaults.data?.fuelcell as FuelcellRequest | undefined;
  const start = sent ? figures(setupOf(sent)) : null;
  const round = useRounds(running, start?.peak_a ?? 0);
  if (!sent || !start) return <PreviewPending />;
  const shown = figures({ ...setupOf(sent), current_a: start.peak_a });
  return <CellView shown={shown} cells={sent.cells} round={round} />;
}

/** What the reader is told: what the lamp gets, and what more or less current would do. */
function statusOf(s: Say, shown: FuelcellFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const a = n(shown.current_a, 1);
  if (shown.volts < SHORT_V) return s("short", { a });
  const runs = s("runs", {
    a,
    v: n(shown.volts, 2),
    w: n(shown.power_w, 1),
    share: n(100 * shown.share, 0),
  });
  if (shown.power_w >= AT_PEAK * shown.peak_w) return `${runs} ${s("peak")}`;
  return `${runs} ${s(shown.current_a < shown.peak_a ? "under" : "over", { peak: n(shown.peak_a, 1) })}`;
}

/** The current, the skin, the supply and the cells in a row. */
function FuelcellSliders({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: FuelcellFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fuelcell.play.${key}`);
  // The track ends where this cell does, rounded down to the slider's step.
  const most = Math.floor(shown.most_a * 100) / 100;
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={shown.current_a}
        min={LOWEST_A}
        max={most}
        step={0.01}
        digits={2}
        marks={[shown.peak_a]}
        hint={p("current_hint")}
        onChange={(v) => onSetup({ ...setup, current_a: clamp(v, LOWEST_A, most) })}
      />
      <SliderField
        label={p("skin")}
        unit="mΩ"
        value={setup.skin_mohm}
        min={SKIN.lowest}
        max={SKIN.highest}
        step={0.1}
        digits={1}
        marks={[SKIN_MOHM]}
        hint={p("skin_hint")}
        onChange={(v) => onSetup({ ...setup, skin_mohm: clamp(v, SKIN.lowest, SKIN.highest) })}
      />
      <SliderField
        label={p("supply")}
        unit="A"
        value={setup.supply_a}
        min={SUPPLY.lowest}
        max={SUPPLY.highest}
        step={0.5}
        digits={1}
        marks={[SUPPLY_A]}
        hint={p("supply_hint")}
        onChange={(v) => onSetup({ ...setup, supply_a: clamp(v, SUPPLY.lowest, SUPPLY.highest) })}
      />
      <SliderField
        label={p("cells")}
        unit=""
        value={setup.cells}
        min={CELLS.lowest}
        max={CELLS.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("cells_hint")}
        onChange={(v) => onSetup({ ...setup, cells: Math.round(clamp(v, CELLS.lowest, CELLS.highest)) })}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function FuelcellReadout({ shown }: { shown: FuelcellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.fuelcell.play.${key}`, o);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "power", label: p("power_tile"), value: shown.power_w, digits: 1, unit: "W" },
          { key: "heat", label: p("heat_tile"), value: shown.heat_w, digits: 1, unit: "W" },
          { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
          { key: "volts", label: p("volts_tile"), value: shown.volts, digits: 2, unit: "V" },
          { key: "hydrogen", label: p("hydrogen_tile"), value: shown.hydrogen_g_h, digits: 2, unit: "g/h" },
          { key: "water", label: p("water_tile"), value: shown.water_g_h, digits: 1, unit: "g/h" },
          { key: "kilogram", label: p("kilogram_tile"), value: shown.kwh_per_kg, digits: 1, unit: "kWh" },
          { key: "most", label: p("most_tile"), value: shown.peak_w, digits: 1, unit: "W" },
        ]}
      />
    </>
  );
}

function FuelcellPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const { running, setRunning } = useRunning({});
  const shown = figures(setup);
  const round = useRounds(running, shown.current_a);

  // A check case's "Set it up": its current, catalyst, skin, supply and cells.
  useCheckSetting("fuelcell", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.fuelcell.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={round > 0} />
          <Button variant="secondary" size="sm" onClick={() => setSetup({ ...setup, current_a: shown.peak_a })}>
            {p("to_peak")}
          </Button>
          <IconAction icon={RotateCcw} label={p("to_measured")} variant="secondary" onClick={() => setSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("catalyst")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(setup.catalyst)}
            onChange={(v: string) =>
              setSetup({ ...setup, catalyst: CATALYSTS.find((times) => String(times) === v) ?? setup.catalyst })
            }
            options={[
              { value: "0.01", label: p("catalysts.poorer") },
              { value: "1", label: p("catalysts.measured") },
              { value: "100", label: p("catalysts.better") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CellView shown={shown} cells={setup.cells} round={round} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurveChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fuelcell.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FuelcellSliders setup={setup} onSetup={setSetup} shown={shown} />
          <FuelcellReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
