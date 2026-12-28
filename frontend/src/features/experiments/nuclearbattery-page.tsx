import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NuclearbatteryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/nuclearbattery";
import { ExhibitFrame } from "./exhibit-frame";
import { NuclearbatteryComputed, NuclearbatteryModel, NuclearbatteryTrick } from "./nuclearbattery-sections";
import { PowerChart, ProbeView, areaText, powerText } from "./nuclearbattery-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  PANEL_M2,
  YEARS,
  figures,
  type Couples,
  type NuclearbatteryFigures,
  type Setup,
} from "./simulate/nuclearbattery";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One year a second at the launch, where much happens, and one more for every eight years gone by. */
const PACE_A = 8;
/** What Run adds for a reader who asked for reduced motion, years. */
const STEP_A = 5;
/** November 2026, years after the launch. */
const LATE_2026 = 49.2;
/** The preview begins far out, and rests at the end for so many seconds. */
const PREVIEW = { from: 20, rest_s: 3 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const onward = (years: number, dt: number) => years + dt * (1 + years / PACE_A);

/**
 * Nearly fifty years of power without the Sun (`experiments.nuclearbattery`): Voyager 1's plutonium generators beside a solar panel that
 * flies along, from the browser port (`simulate/nuclearbattery.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function NuclearbatteryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nuclearbattery as NuclearbatteryRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="nuclearbattery"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.nuclearbattery.at.probe")}</p>
          <p>{t("experiments.nuclearbattery.at.page")}</p>
        </>
      }
      whatHappens={<NuclearbatteryModel />}
      computed={<NuclearbatteryComputed />}
      sweetSpot={<NuclearbatteryTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NuclearbatteryPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The probe on its way out, over and over, for the overview. */
export function NuclearbatteryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nuclearbattery as NuclearbatteryRequest | undefined;
  return start ? <NuclearbatteryLoop start={start} paused={paused} /> : <PreviewPending />;
}

function NuclearbatteryLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [{ years }, setClock] = useState({ years: PREVIEW.from as number, rested: 0 });
  useFrameLoop(running, (dt) =>
    setClock((was) => {
      if (was.years < YEARS[1]) return { years: Math.min(YEARS[1], onward(was.years, dt)), rested: 0 };
      return was.rested < PREVIEW.rest_s ? { ...was, rested: was.rested + dt } : { years: 0, rested: 0 };
    }),
  );
  return <ProbeView setup={{ ...start, years }} />;
}

/** The page's sentence: when, where, what both give, and how large the panel would have to be. */
function useValues(setup: Setup, shown: NuclearbatteryFigures): Record<string, string> {
  const locale = useLocale();
  return {
    years: formatNumber(setup.years, 1, locale),
    distance: formatNumber(shown.distance_au, 1, locale),
    generator: powerText(shown.electric_w, locale),
    panel: powerText(shown.panel_w, locale),
    needed: areaText(shown.needed_m2, locale),
  };
}

interface ControlsProps {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}

function NuclearbatteryControls({ setup, onChange, onHold }: ControlsProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nuclearbattery.play.${key}`);
  return (
    <>
      {/* The clock moves this slider, so a reader who types in its field stops it first. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("years")}
          unit=""
          value={setup.years}
          min={YEARS[0]}
          max={YEARS[1]}
          step={0.1}
          digits={1}
          hint={p("years_hint")}
          onChange={(years) => onChange({ years: clamp(years, YEARS) })}
        />
      </div>
      <SliderField
        label={p("panel")}
        unit="m²"
        value={setup.panel_m2}
        min={PANEL_M2[0]}
        max={PANEL_M2[1]}
        step={1}
        digits={0}
        hint={p("panel_hint")}
        onChange={(area) => onChange({ panel_m2: clamp(area, PANEL_M2) })}
      />
      <ToggleGroup
        label={p("couples")}
        labelPlacement="above"
        size="sm"
        value={setup.couples}
        onChange={(couples: Couples) => onChange({ couples })}
        options={[
          { value: "ageing", label: p("ageing") },
          { value: "fresh", label: p("fresh") },
        ]}
      />
    </>
  );
}

function NuclearbatteryPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.nuclearbattery.play.${key}`);
  // Waits for Run, the probe still beside the Earth.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const values = useValues(setup, shown);
  const [first, last] = YEARS;

  useFrameLoop(running, (dt) => {
    const years = Math.min(last, onward(setup.years, dt));
    setSetup({ ...setup, years });
    if (years >= last) setRunning(false);
  });

  /** A year set by hand stands; the panel and the couples may change while the years run. */
  const change = (next: Partial<Setup>) => {
    if (next.years !== undefined) setRunning(false);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up".
  useCheckSetting("nuclearbattery", (setting) => {
    change({
      years: settingNumber(setting, "years", setup.years),
      couples: setting.couples === "fresh" ? "fresh" : "ageing",
      panel_m2: settingNumber(setting, "panel_m2", setup.panel_m2),
    });
    return true;
  });

  /** Lets the years go on, from the launch once all are gone; five at a time for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    const from = setup.years >= last ? first : setup.years;
    if (on && !startsRunning()) {
      change({ years: Math.min(last, from + STEP_A) });
      return;
    }
    if (on) setSetup((was) => ({ ...was, years: from }));
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.years > first && setup.years < last} onRunningChange={run} />
          <RestartButton onClick={() => setSetup((was) => ({ ...was, years: first }))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.years === LATE_2026}
            onClick={() => change({ years: LATE_2026 })}
          >
            {p("late")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <ProbeView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nuclearbattery.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <PowerChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nuclearbattery.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine
            room={{
              at: "experiments.nuclearbattery.play",
              widest: {
                status: {
                  years: formatNumber(last, 1, locale),
                  distance: formatNumber(200, 1, locale),
                  generator: formatNumber(400, 0, locale),
                  panel: formatNumber(0.44, 2, locale),
                  needed: formatNumber(30_000, 0, locale),
                },
              },
            }}
          >
            {t("experiments.nuclearbattery.play.status", values)}
          </StatusLine>
          <NuclearbatteryControls setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <Figures
            tiles={[
              { key: "share", label: p("share"), value: 100 * shown.efficiency, digits: 1, unit: "%" },
              { key: "lost", label: p("lost"), value: shown.lost_w, digits: 1, unit: "W" },
              { key: "fuel", label: p("fuel"), value: shown.fuel_kg, digits: 1, unit: "kg" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
