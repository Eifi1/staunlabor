import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TiredbatteryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tiredbattery";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CLOCK_END, figures, type Setup, type TiredbatteryFigures } from "./simulate/tiredbattery";
import { SIDE } from "./stage";
import { TiredbatteryComputed, TiredbatteryModel, TiredbatteryTrick } from "./tiredbattery-sections";
import { PowerChart, SceneView } from "./tiredbattery-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the charge left in per cent, the torch's power, W, and the cold, °C. */
const CHARGE = { min: 0, max: 100, step: 1 } as const;
const POWER = { min: 0.1, max: 1.2, step: 0.05 } as const;
const CELSIUS = { min: -20, max: 40, step: 1 } as const;
const [FROST, ROOM] = [-20, 20];

/** How much of the whole charge goes in a second of the run. */
const RATE = 0.06;
/** The preview: the charge runs down at so much a second, then rests so many seconds at the clock's end. */
const PREVIEW = { rate: 0.09, rest_s: 1.5 } as const;

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (value: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, value));

/**
 * Empty for the torch, fine for the clock (`experiments.tiredbattery`): one battery as it is used up and what two devices still
 * get out of it, from the browser port (`simulate/tiredbattery.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function TiredbatteryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tiredbattery as TiredbatteryRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tiredbattery"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tiredbattery.at.torch")}</p>
          <p>{t("experiments.tiredbattery.at.set")}</p>
        </>
      }
      whatHappens={<TiredbatteryModel />}
      computed={<TiredbatteryComputed />}
      sweetSpot={<TiredbatteryTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TiredbatteryPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The battery running down, again and again, for the overview. */
export function TiredbatteryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tiredbattery as TiredbatteryRequest | undefined;
  return start ? <TiredbatteryLoop start={start} paused={paused} /> : <PreviewPending />;
}

function TiredbatteryLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const round = (start.charge - CLOCK_END) / PREVIEW.rate + PREVIEW.rest_s;
  const setup = { ...start, charge: Math.max(CLOCK_END, start.charge - (clock % round) * PREVIEW.rate) };
  return <SceneView setup={setup} shown={figures(setup)} />;
}

/** Where the run ends: at the charge that stops the later of the two devices. */
function runEnd(shown: TiredbatteryFigures): number {
  return shown.torch_end >= CLOCK_END ? CLOCK_END : Math.floor(100 * shown.torch_end) / 100;
}

/** The most power, W, to two digits: just under what the torch needs must not read as enough while it is dark. */
function mostShown(setup: Setup, shown: TiredbatteryFigures): number {
  const rounded = Math.round(100 * shown.most_w) / 100;
  return !shown.lit && rounded >= setup.power_w ? Math.floor(100 * shown.most_w) / 100 : rounded;
}

/** Which of the two still goes, and why the other does not. */
function useStatus(setup: Setup, shown: TiredbatteryFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const key = shown.lit ? (shown.clock_runs ? "both" : "light") : shown.clock_runs ? "dark" : "none";
  const values: Record<string, string> = {
    charge: n(100 * setup.charge, 0),
    need: n(setup.power_w, 2),
    most: n(mostShown(setup, shown), 2),
    under: n(shown.torch_v, 2),
    rest: n(shown.rest_v, 2),
    days: n(shown.clock_d, 0),
  };
  return t(`experiments.tiredbattery.play.status.${key}`, values);
}

function TiredbatterySliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tiredbattery.play.${key}`);
  return (
    <>
      <SliderField
        label={p("charge")}
        unit="%"
        value={100 * setup.charge}
        {...CHARGE}
        digits={0}
        onChange={(v) => onChange({ charge: clamp(v, CHARGE) / 100 })}
      />
      <SliderField
        label={p("power")}
        unit="W"
        value={setup.power_w}
        {...POWER}
        digits={2}
        hint={p("power_hint")}
        onChange={(v) => onChange({ power_w: clamp(v, POWER) })}
      />
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={setup.celsius}
        {...CELSIUS}
        digits={0}
        hint={p("celsius_hint")}
        onChange={(v) => onChange({ celsius: clamp(v, CELSIUS) })}
      />
    </>
  );
}

function BatteryFigures({ setup, shown }: { setup: Setup; shown: TiredbatteryFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tiredbattery.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "inner", label: p("inner"), value: shown.inner_ohm, digits: 2, unit: "Ω" },
        { key: "most", label: p("most"), value: mostShown(setup, shown), digits: 2, unit: "W" },
        { key: "heat", label: p("heat"), value: 100 * shown.heat_share, digits: 0, unit: "%" },
        { key: "torch_left", label: p("torch_left"), value: 60 * shown.torch_h, digits: 0, unit: "min" },
        { key: "clock_left", label: p("clock_left"), value: shown.clock_d, digits: 0, unit: "d" },
        { key: "clock_drop", label: p("clock_drop"), value: 1000 * shown.clock_drop_v, digits: 2, unit: "mV" },
      ]}
    />
  );
}

function TiredbatteryPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tiredbattery.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const end = runEnd(shown);

  useFrameLoop(running, (dt) => {
    const charge = Math.max(end, setup.charge - RATE * dt);
    if (charge <= end) setRunning(false);
    onSetup({ ...setup, charge });
  });

  /** On from here, or from a full battery where nothing is left to use up. */
  const run = (next: boolean) => {
    if (next && setup.charge <= end) onSetup({ ...setup, charge: 1 });
    setRunning(next);
  };
  /** The reader's hand: the run stops, or its next frame would overwrite what was set. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    onSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its battery and its torch.
  useCheckSetting("tiredbattery", (setting) => {
    change({
      charge: settingNumber(setting, "charge", setup.charge),
      power_w: settingNumber(setting, "power_w", setup.power_w),
      celsius: settingNumber(setting, "celsius", setup.celsius),
    });
    return true;
  });

  const frosty = setup.celsius === FROST;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={setup.charge < 1 && setup.charge > end} />
          <RestartButton onClick={() => onSetup({ ...setup, charge: 1 })} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => change({ celsius: frosty ? ROOM : FROST })}>
            {p(frosty ? "warm" : "frost")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PowerChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tiredbattery.power.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>{status}</StatusLine>
          {/* Whoever goes to a slider or its number stops the run, or the next frame would overwrite what is typed. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <TiredbatterySliders setup={setup} onChange={change} />
          </div>
          <BatteryFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
