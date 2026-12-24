import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RotorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rotor";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RotorComputed, RotorModel, RotorTrick } from "./rotor-sections";
import { SceneView, TorqueChart } from "./rotor-views";
import {
  advance,
  figures,
  LEAST_BREAKDOWN_NM,
  LEAST_SLIP,
  MOST_BREAKDOWN_NM,
  MOST_LOAD_NM,
  MOST_SLIP,
  REST,
  SYNC_RPM,
  torque,
  type RotorFigures,
  type Setup,
  type State,
} from "./simulate/rotor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slower than real the motor is shown: the field then goes round twice a second. */
const SLOWED = 25;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** One push, in turns a minute; no push takes the wheel past the field. */
const PUSH_RPM = 1000;
/** For a reader who asked for reduced motion a change shows what became of it after so long, s. */
const OUTCOME_S = 10;
/** This near to where it settles the wheel counts as settled, turns a minute. */
const NEAR_RPM = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    phases: settingNumber(setting, "phases", current.phases),
    swapped: setting.swapped === "on",
    load_nm: settingNumber(setting, "load_nm", current.load_nm),
    breakdown_nm: settingNumber(setting, "breakdown_nm", current.breakdown_nm),
    breakdown_slip: settingNumber(setting, "breakdown_slip", current.breakdown_slip),
  };
}

/**
 * The field that turns (`experiments.rotor`): coils that stand still, the field they make together and the
 * wheel it takes along, from the browser port (`simulate/rotor.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function RotorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rotor as RotorRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rotor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rotor.at.motor")}</p>
          <p>{t("experiments.rotor.at.coils")}</p>
          <p>{t("experiments.rotor.at.you")}</p>
        </>
      }
      whatHappens={<RotorModel />}
      computed={<RotorComputed />}
      sweetSpot={<RotorTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RotorPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel running up and staying a little behind its field, for the overview. */
export function RotorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rotor as RotorRequest | undefined;
  return start ? <RotorPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The status line of a wheel that stands. */
function standingKey(setup: Setup, shown: RotorFigures): string {
  if (setup.phases === 1) return shown.carries ? "hums" : "one_heavy";
  if (shown.starts) return "starts";
  return shown.carries ? "stays" : "heavy";
}

/** The status line of a wheel that turns: braked by a field that goes the other way, settled, or on its way. */
function turningKey(setup: Setup, shown: RotorFigures, rpm: number): string {
  const one = setup.phases === 1;
  const way = setup.swapped ? -1 : 1;
  if (!one && way * rpm < 0) return "against";
  if (shown.run_rpm !== null && Math.abs(Math.abs(rpm) - shown.run_rpm) < NEAR_RPM) {
    if (!one && setup.load_nm === 0) return "free";
    return shown.starts ? "run" : "run_only";
  }
  return Math.sign(rpm) * torque(setup, rpm) > setup.load_nm ? "faster" : "slower";
}

/** The load, the motor's strength and the slip it is reached at. */
function RotorSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rotor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="Nm"
        value={setup.load_nm}
        min={0}
        max={MOST_LOAD_NM}
        step={0.1}
        digits={1}
        marks={[10, 65.9]}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ load_nm: clamp(v, 0, MOST_LOAD_NM) })}
      />
      <SliderField
        label={p("most")}
        unit="Nm"
        value={setup.breakdown_nm}
        min={LEAST_BREAKDOWN_NM}
        max={MOST_BREAKDOWN_NM}
        step={0.1}
        digits={1}
        marks={[131.8]}
        hint={p("most_hint")}
        onChange={(v) => onSetup({ breakdown_nm: clamp(v, LEAST_BREAKDOWN_NM, MOST_BREAKDOWN_NM) })}
      />
      <SliderField
        label={p("slip")}
        unit="%"
        value={100 * setup.breakdown_slip}
        min={100 * LEAST_SLIP}
        max={100 * MOST_SLIP}
        step={0.1}
        digits={1}
        marks={[12.4]}
        hint={p("slip_hint")}
        onChange={(v) => onSetup({ breakdown_slip: clamp(v / 100, LEAST_SLIP, MOST_SLIP) })}
      />
    </>
  );
}

/** What the wheel does now, in words, and what this motor can do, in numbers. */
function RotorReadout({ setup, shown, rpm }: { setup: Setup; shown: RotorFigures; rpm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.rotor.play.${key}`, o);
  const number = (v: number, digits: number) => formatNumber(v, digits, locale);
  const key = rpm === 0 ? standingKey(setup, shown) : turningKey(setup, shown, rpm);
  const heavy = shown.carries ? undefined : p("too_heavy");
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${key}`, {
          start: number(shown.start_nm, 1),
          most: number(shown.most_nm, 1),
          n: number(shown.run_rpm ?? 0, 0),
          less: number(SYNC_RPM - (shown.run_rpm ?? 0), 0),
        })}
      </p>
      <Figures
        tiles={[
          {
            key: "field",
            label: p("field"),
            value: setup.phases === 1 ? null : SYNC_RPM,
            digits: 0,
            unit: "/min",
            note: setup.phases === 1 ? p("field_swings") : undefined,
          },
          { key: "run", label: p("wheel"), value: shown.run_rpm, digits: 0, unit: "/min", note: heavy },
          {
            key: "lag",
            label: p("lag"),
            value: shown.slip === null ? null : 100 * shown.slip,
            digits: 1,
            unit: "%",
            note: heavy,
          },
          { key: "start", label: p("start"), value: shown.start_nm, digits: 1, unit: "Nm" },
          { key: "most", label: p("strongest"), value: shown.most_nm, digits: 1, unit: "Nm" },
          {
            key: "run_up",
            label: p("run_up"),
            value: shown.run_up_s,
            digits: 2,
            unit: "s",
            note: shown.run_up_s === null ? p("run_up_none") : p("run_up_note"),
          },
        ]}
      />
    </>
  );
}

/** How many coils carry a current, and whether two wires are swapped. */
function RotorChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rotor.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("coils")}
        labelPlacement="above"
        size="sm"
        value={String(setup.phases)}
        onChange={(v: string) => onSetup({ phases: Number(v) })}
        options={[
          { value: "3", label: p("three") },
          { value: "2", label: p("two") },
          { value: "1", label: p("one") },
        ]}
      />
      <ToggleGroup
        label={p("wires")}
        labelPlacement="above"
        size="sm"
        value={setup.swapped ? "on" : "off"}
        onChange={(v: string) => onSetup({ swapped: v === "on" })}
        options={[
          { value: "off", label: p("wires_right") },
          { value: "on", label: p("wires_swapped") },
        ]}
      />
    </div>
  );
}

function RotorPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // From rest; for a reader who asked for reduced motion the wheel is already where it settles.
  const [state, setState] = useState<State>(() =>
    preview || startsRunning() ? REST : advance(setup, REST, OUTCOME_S),
  );
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setState(advance(setup, state, Math.min(dt, MOST_FRAME_S) / SLOWED)));

  /** Goes on from `from` with `next`: in motion, or for reduced motion straight to what becomes of it. */
  const goOn = (next: Setup, from: State) => {
    const moves = startsRunning();
    setState(moves ? from : advance(next, from, OUTCOME_S));
    if (moves) setRunning(true);
  };
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    goOn(next, state);
    onSetup?.(next);
  };
  const push = () => {
    const way = Math.sign(state.rpm) || (setup.swapped ? -1 : 1);
    const pushed = { ...state, rpm: clamp(state.rpm + way * PUSH_RPM, -SYNC_RPM, SYNC_RPM) };
    // Under load one push may be too weak. In motion the next one adds to it; for reduced motion the wheel
    // would be back at a standstill at once, and no number of pushes would start it. So it is held there.
    const tooWeak = !startsRunning() && shown.carries && advance(setup, pushed, OUTCOME_S).rpm === 0;
    if (tooWeak) setState(pushed);
    else goOn(setup, pushed);
  };

  // A check case's "Set it up": its motor, standing or already running.
  useCheckSetting("rotor", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    goOn(next, setting.wheel === "running" ? { ...REST, rpm: figures(next).run_rpm ?? 0 } : REST);
    onSetup(next);
    return true;
  });

  const scene = <SceneView setup={setup} state={state} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.rotor.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={push}>
            {p("push")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setState(REST)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <RotorChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TorqueChart setup={setup} rpm={state.rpm} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rotor.chart.torque_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RotorSliders setup={setup} onSetup={change} />
          <RotorReadout setup={setup} shown={shown} rpm={state.rpm} />
        </div>
      </div>
    </WidgetCard>
  );
}
