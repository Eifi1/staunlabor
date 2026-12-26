import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BikecomputerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BikecomputerComputed, BikecomputerModel, BikecomputerTrick } from "./bikecomputer-sections";
import { RideChart, WheelView } from "./bikecomputer-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bikecomputer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { END_S, figures, moment, type ComputerFigures, type Method, type Setup } from "./simulate/bikecomputer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const SPEED = { lowest: 3, highest: 40 } as const;
const ENTERED = { lowest: 1400, highest: 2400 } as const;
/** Tyres as CatEye's table has them: width and rim in mm, as printed on the tyre, and the circumference in mm. */
const TYRES = [
  ["47-406", 1515],
  ["54-559", 2068],
  ["25-622", 2105],
  ["28-622", 2136],
  ["32-622", 2155],
  ["40-622", 2200],
] as const;
const GATES = [1, 2, 5] as const;
/** The ride is shown at half its pace, so that the magnet can be followed. */
const PACE = 0.5;
/** The preview's ride begins just before the brakes. */
const PREVIEW_START = 3;
/** A display that lags by less than this, s, is not spoken of. */
const LAG = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The ride's clock a frame on, back to the start after its end. */
const onward = (clock: number, dt: number) => (clock + PACE * dt > END_S ? 0 : clock + PACE * dt);

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    speed_kmh: settingNumber(setting, "speed_kmh", now.speed_kmh),
    wheel_mm: settingNumber(setting, "wheel_mm", now.wheel_mm),
    set_mm: settingNumber(setting, "set_mm", now.set_mm),
    method: setting.method === "count" ? "count" : "time",
    gate_s: settingNumber(setting, "gate_s", now.gate_s),
  };
}

/**
 * The speedometer on a bicycle (`experiments.bikecomputer`): a magnet on a spoke, a switch on the fork, and what a small
 * computer makes of the clicks on a ride that ends at a standstill, from the browser port (`simulate/bikecomputer.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BikecomputerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bikecomputer as BikecomputerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bikecomputer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bikecomputer.at.bicycle")}</p>
          <p>{t("experiments.bikecomputer.at.here")}</p>
        </>
      }
      whatHappens={<BikecomputerModel />}
      computed={<BikecomputerComputed />}
      sweetSpot={<BikecomputerTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BikecomputerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ride again and again, from just before the brakes, for the overview. */
export function BikecomputerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bikecomputer as BikecomputerRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_START);
  useFrameLoop(running, (dt) => setClock((was) => onward(was, dt)));
  return <WheelView setup={start} now={moment(start, clock)} />;
}

/** Which of the page's sentences holds for the even ride. */
function verdict(setup: Setup, shown: ComputerFigures, same: boolean): string {
  if (setup.method === "count") return shown.fewest === shown.most ? "even" : "jump";
  if (shown.timed_kmh === 0) return "slow";
  if (setup.set_mm === setup.wheel_mm) return "right";
  if (same) return "close";
  return setup.set_mm > setup.wheel_mm ? "high" : "low";
}

function Status({ setup, shown }: { setup: Setup; shown: ComputerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const [display, truly] = [n(shown.timed_kmh, 1), n(setup.speed_kmh, 1)];
  const values: Record<string, string> = {
    truly,
    display,
    period: n(shown.period_s, 2),
    metres: n(setup.set_mm / 1000, 3),
    error: n(Math.abs(shown.error_pct), 2),
    gate: String(setup.gate_s),
    fewest: String(shown.fewest),
    most: String(shown.most),
    low: n(shown.fewest * shown.step_kmh, 1),
    high: n(shown.most * shown.step_kmh, 1),
  };
  const lag = shown.zero_s - shown.stop_s;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.bikecomputer.play.status.${verdict(setup, shown, display === truly)}`, values)}
      {lag >= LAG && ` ${t("experiments.bikecomputer.play.status.lag", { lag: n(lag, 2) })}`}
    </p>
  );
}

/** Whether the computer times or counts, for how long it counts, and the tyre on the wheel. */
function Choices({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bikecomputer.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("method")}
        labelPlacement="above"
        size="sm"
        value={setup.method}
        onChange={(method: Method) => onChange({ method })}
        options={[
          { value: "time", label: p("method_time") },
          { value: "count", label: p("method_count") },
        ]}
      />
      {setup.method === "count" && (
        <ToggleGroup
          label={p("gate")}
          labelPlacement="above"
          size="sm"
          value={String(setup.gate_s)}
          onChange={(s: string) => onChange({ gate_s: Number(s) })}
          options={GATES.map((s) => ({ value: String(s), label: `${s}\u00a0s` }))}
        />
      )}
      <ToggleGroup
        label={p("tyre")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.wheel_mm)}
        onChange={(mm: string) => onChange({ wheel_mm: Number(mm) })}
        options={TYRES.map(([name, mm]) => ({ value: String(mm), label: name }))}
      />
    </div>
  );
}

function RideSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bikecomputer.play.${key}`);
  return (
    <>
      <SliderField
        label={p("entered")}
        unit="mm"
        value={setup.set_mm}
        min={ENTERED.lowest}
        max={ENTERED.highest}
        step={1}
        digits={0}
        marks={[setup.wheel_mm]}
        hint={p("entered_hint")}
        onChange={(v) => onChange({ set_mm: Math.round(clamp(v, ENTERED.lowest, ENTERED.highest)) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.5}
        digits={1}
        marks={[20]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_kmh: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
    </>
  );
}

function RideTiles({ setup, shown }: { setup: Setup; shown: ComputerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bikecomputer.play.${key}`);
  const own =
    setup.method === "time"
      ? { key: "patience", label: p("patience"), value: shown.patience_s, digits: 2, unit: "s" }
      : { key: "step", label: p("step"), value: shown.step_kmh, digits: 1, unit: "km/h" };
  return (
    <Figures
      tiles={[
        { key: "period", label: p("period"), value: shown.period_s, digits: 3, unit: "s" },
        { key: "error", label: p("error"), value: shown.error_pct, digits: 2, unit: "%" },
        { key: "hundred", label: p("hundred"), value: shown.per_100_km, digits: 1, unit: "km" },
        own,
        { key: "stop", label: p("stop"), value: shown.stop_s, digits: 2, unit: "s" },
        { key: "zero", label: p("zero"), value: shown.zero_s, digits: 2, unit: "s" },
      ]}
    />
  );
}

function BikecomputerPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bikecomputer.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (some: Partial<Setup>) => setSetup((was) => ({ ...was, ...some }));

  useFrameLoop(running, (dt) => setClock((was) => onward(was, dt)));

  // A check case's "Set it up": its wheel, the length entered, the speed and the method.
  useCheckSetting("bikecomputer", (setting) => {
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.set_mm === setup.wheel_mm}
            onClick={() => change({ set_mm: setup.wheel_mm })}
          >
            {p("correct")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <WheelView setup={setup} now={moment(setup, clock)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RideChart setup={setup} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bikecomputer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          <RideSliders setup={setup} onChange={change} />
          {/* The clock moves with the frames: it stands as soon as the reader is in its field, or his number would be lost. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("clock")}
              unit="s"
              value={clock}
              min={0}
              max={END_S}
              step={0.1}
              digits={1}
              hint={p("clock_hint")}
              onChange={(v) => {
                setRunning(false);
                setClock(clamp(v, 0, END_S));
              }}
            />
          </div>
          <RideTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
