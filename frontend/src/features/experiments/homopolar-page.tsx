import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HomopolarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/homopolar";
import { ExhibitFrame } from "./exhibit-frame";
import { HomopolarComputed, HomopolarModel, HomopolarTrick } from "./homopolar-sections";
import { SceneView } from "./homopolar-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CELL_OHM,
  DIAMETER_M,
  PRESS_N,
  RING_M,
  THICKNESS_M,
  figures,
  speedRadS,
  turnedRad,
  type HomopolarFigures,
  type Motor,
} from "./simulate/homopolar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.homopolar.play.status",
  widest: {
    spins: { rpm: "0'000" },
  },
};

/** The sliders: the magnet in mm, the ring in mm, a leg's press in mN, the cell in Ω. */
const SLIDERS = {
  diameter: { lowest: DIAMETER_M[0] * 1000, highest: DIAMETER_M[1] * 1000 },
  thickness: { lowest: THICKNESS_M[0] * 1000, highest: THICKNESS_M[1] * 1000 },
  ring: { lowest: RING_M[0] * 1000, highest: RING_M[1] * 1000 },
  press: { lowest: PRESS_N[0] * 1000, highest: 20 },
  cell: { lowest: 0.05, highest: 2 },
} as const;
/** The preview spins the page's wire up from rest, again and again, every so many seconds. */
const PREVIEW_LOOP_S = 6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const perMinute = (omega: number) => (omega * 60) / (2 * Math.PI);

/** The motor a check case asks for, over the reader's. */
function setupFrom(current: Motor, setting: CheckSetting): Motor {
  const n = (key: keyof Motor) => settingNumber(setting, key, current[key]);
  return {
    diameter_m: n("diameter_m"),
    thickness_m: n("thickness_m"),
    ring_m: n("ring_m"),
    press_n: n("press_n"),
    cell_ohm: n("cell_ohm"),
  };
}

/**
 * The simplest motor (`experiments.homopolar`): a cell standing on a disc
 * magnet and a copper frame whose legs touch the magnet's side, spinning up
 * from rest once the circuit closes, from the browser port
 * (`simulate/homopolar.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function HomopolarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.homopolar as HomopolarRequest | undefined) ?? null;
  const [chosen, setMotor] = useState<Motor | null>(null);
  const motor = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="homopolar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.homopolar.at.setup")}</p>
          <p>{t("experiments.homopolar.at.spin")}</p>
          <p>{t("experiments.homopolar.at.faraday")}</p>
        </>
      }
      whatHappens={<HomopolarModel />}
      computed={<HomopolarComputed />}
      sweetSpot={motor ? <HomopolarTrick motor={motor} /> : null}
    >
      {defaults.isPending || !motor ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HomopolarPlay motor={motor} onMotor={setMotor} />
      )}
    </ExhibitFrame>
  );
}

/** The page's wire spinning up, for the overview. */
export function HomopolarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.homopolar as HomopolarRequest | undefined;
  return start ? <HomopolarPlay motor={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether the wire spins and how fast, or why it stands. */
function statusOf(s: Say, shown: HomopolarFigures, omega: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (!shown.runs) {
    return s("stands", { push: n(shown.start_push_n_m * 1e6, 1), friction: n(shown.friction_n_m * 1e6, 1) });
  }
  return s("spins", {
    rpm: n(perMinute(omega), 0),
    steady: n(perMinute(shown.steady_rad_s), 0),
    rise: n(shown.rise_s ?? 0, 2),
  });
}

/** One slider of the motor, in the slider's own unit, `scale` of them to the engine's. */
function MotorSlider({
  name,
  value,
  scale,
  step,
  digits,
  unit,
  marks,
  onChange,
}: {
  name: keyof typeof SLIDERS;
  value: number;
  scale: number;
  step: number;
  digits: number;
  unit: string;
  marks: number[];
  onChange: (engine: number) => void;
}) {
  const { t } = useTranslation();
  const { lowest, highest } = SLIDERS[name];
  return (
    <SliderField
      label={t(`experiments.homopolar.play.${name}`)}
      unit={unit}
      value={value * scale}
      min={lowest}
      max={highest}
      step={step}
      digits={digits}
      marks={marks}
      hint={t(`experiments.homopolar.play.${name}_hint`)}
      onChange={(v) => onChange(clamp(v, lowest, highest) / scale)}
    />
  );
}

/** The magnet, the ring, the press and the cell, the status and the figures, beside the views. */
function HomopolarControls({
  motor,
  onMotor,
  shown,
  omega,
}: {
  motor: Motor;
  onMotor: (next: Motor) => void;
  shown: HomopolarFigures;
  omega: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.homopolar.play.${key}`);
  const set = (key: keyof Motor) => (v: number) => onMotor({ ...motor, [key]: v });
  return (
    <>
      <MotorSlider
        name="diameter"
        value={motor.diameter_m}
        scale={1000}
        step={0.5}
        digits={1}
        unit="mm"
        marks={[15]}
        onChange={set("diameter_m")}
      />
      <MotorSlider
        name="thickness"
        value={motor.thickness_m}
        scale={1000}
        step={0.5}
        digits={1}
        unit="mm"
        marks={[6]}
        onChange={set("thickness_m")}
      />
      <MotorSlider
        name="ring"
        value={motor.ring_m}
        scale={1000}
        step={0.1}
        digits={1}
        unit="mm"
        marks={[1, 5]}
        onChange={set("ring_m")}
      />
      <MotorSlider
        name="press"
        value={motor.press_n}
        scale={1000}
        step={0.5}
        digits={1}
        unit="mN"
        marks={[5]}
        onChange={set("press_n")}
      />
      <MotorSlider
        name="cell"
        value={motor.cell_ohm}
        scale={1}
        step={0.01}
        digits={2}
        unit="Ω"
        marks={[CELL_OHM]}
        onChange={set("cell_ohm")}
      />
      <StatusLine room={ROOM}>
        {statusOf((key, o) => t(`experiments.homopolar.play.status.${key}`, o), shown, omega, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "current", label: p("current_tile"), value: shown.start_current_a, digits: 2, unit: "A" },
          { key: "push", label: p("push_tile"), value: shown.start_push_n_m * 1e6, digits: 1, unit: "µN·m" },
          { key: "friction", label: p("friction_tile"), value: shown.friction_n_m * 1e6, digits: 1, unit: "µN·m" },
          {
            key: "steady",
            label: p("steady_tile"),
            value: perMinute(shown.steady_rad_s),
            digits: 0,
            unit: p("per_minute"),
          },
          { key: "rise", label: p("rise_tile"), value: shown.rise_s, digits: 2, unit: "s" },
          { key: "emf", label: p("emf_tile"), value: shown.back_emf_v * 1000, digits: 2, unit: "mV" },
          { key: "cell", label: p("cell_tile"), value: shown.cell_w, digits: 2, unit: "W" },
          { key: "work", label: p("work_tile"), value: shown.push_w * 1000, digits: 1, unit: "mW" },
        ]}
      />
    </>
  );
}

function HomopolarPlay({
  motor,
  onMotor,
  preview = false,
  paused = false,
}: { motor: Motor; onMotor?: (next: Motor) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // The seconds since the circuit closed: the wire starts from rest at naught.
  const [time, setTime] = useState(0);
  const shown = useMemo(() => figures(motor), [motor]);

  useFrameLoop(running, (dt) => setTime((s) => (preview ? (s + dt) % PREVIEW_LOOP_S : s + dt)));

  // Any change starts the wire again from rest: the closed form is from rest.
  const change = (next: Motor) => {
    onMotor?.(next);
    setTime(0);
  };

  // A check case's "Set it up": its motor, spinning up from rest.
  useCheckSetting("homopolar", (setting) => {
    if (preview || !onMotor) return false;
    change(setupFrom(motor, setting));
    setRunning(true);
    return true;
  });

  const angle = turnedRad(motor, time) % (2 * Math.PI);
  const scene = <SceneView motor={motor} shown={shown} t={time} angle={angle} />;
  if (preview || !onMotor) return scene;

  const p = (key: string) => t(`experiments.homopolar.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={time !== 0} />
          <RestartButton onClick={() => setTime(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HomopolarControls motor={motor} onMotor={change} shown={shown} omega={speedRadS(motor, time)} />
        </div>
      </div>
    </WidgetCard>
  );
}
