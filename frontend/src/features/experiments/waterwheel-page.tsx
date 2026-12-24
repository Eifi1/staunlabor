import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/waterwheel";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import {
  STEP_TAU,
  behaviour,
  hopfRho,
  run,
  startWheel,
  stepWheel,
  type Behaviour,
  type WaterWheel,
} from "./simulate/waterwheel";
import { STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WaterwheelComputed, WaterwheelModel, WaterwheelTrick } from "./waterwheel-sections";
import { ButterflyView, RPM, WheelView } from "./waterwheel-views";

const SPEEDS = [1, 4] as const;
/** The run the page reads what the wheel does from, and charts, seconds. */
const SHOWN_S = 200;
type Speed = (typeof SPEEDS)[number];
/** The butterfly's trail: this many seconds of the wheel's state. */
const TRAIL_S = 60;

/**
 * The chaotic waterwheel (`experiments.waterwheel`): Lorenz's equations with
 * b = 1 stepped by the browser port (`simulate/waterwheel.ts`, held to the
 * engine by `simulate.test.ts`) and turned back into the wheel — its turn and
 * how full each cup is — and into Lorenz's butterfly beside it. No route.
 */
export function WaterwheelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<WaterWheel | null>(null);
  // On by default: the axes are what explains the butterfly (Marcel, 2026-12-01).
  const [axes, setAxes] = useState(true);
  const w = build ?? defaults.data?.waterwheel ?? null;
  // A check case's "Set it up": the tap and the brake here; the play, built
  // anew for them or already on them, starts the wheel from rest.
  useTakeCheckRequest("waterwheel", w, (setting, current) => {
    const next = {
      ...current,
      sigma: settingNumber(setting, "sigma", current.sigma),
      rho: settingNumber(setting, "rho", current.rho),
    };
    if (next.sigma !== current.sigma || next.rho !== current.rho) setBuild(next);
  });
  // One run from rest for the play card's line and the chart: what the page
  // says the wheel does is what it does here, not what ρ_H alone suggests.
  const shown = useMemo(() => (w ? run(w, SHOWN_S) : null), [w]);
  const kind = w && shown ? behaviour(w, shown) : null;
  return (
    <ExhibitFrame
      exhibit="waterwheel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.waterwheel.at.wheel")}</p>
          <p>{t("experiments.waterwheel.at.never")}</p>
        </>
      }
      whatHappens={<WaterwheelModel />}
      computed={<WaterwheelComputed />}
      sweetSpot={<WaterwheelTrick w={w} shown={shown} kind={kind} />}
    >
      {defaults.isPending || !w ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WaterwheelPlay key={JSON.stringify(w)} w={w} kind={kind} onChange={setBuild} axes={axes} onAxes={setAxes} />
      )}
    </ExhibitFrame>
  );
}

/** The default tap, four times real time, for the overview. */
export function WaterwheelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const w = defaults.data?.waterwheel;
  return w ? <WaterwheelPlay w={w} preview paused={paused} /> : <PreviewPending />;
}

function WaterwheelPlay({
  w,
  kind = null,
  onChange,
  preview = false,
  axes = true,
  onAxes,
  paused = false,
}: {
  w: WaterWheel;
  kind?: Behaviour | null;
  onChange?: (next: WaterWheel) => void;
  /** The butterfly's axes, kept by the page: the view starts again with every
   *  new setting, the reader's choice of axes should not. */
  axes?: boolean;
  onAxes?: (next: boolean) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const sim = useRef({ state: startWheel(), owed: 0, trail: [] as Array<[number, number]> });
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const [frame, setFrame] = useState(() => ({ y: [1e-3, 0, 0], angle: 0, trail: [] as Array<[number, number]> }));
  const speed = preview ? 4 : speedHere;

  useFrameLoop(running, (dt) => {
    const keep = Math.round((TRAIL_S * w.leak_per_s) / (STEP_TAU * 2));
    const s = sim.current;
    s.owed += (dt * speed * w.leak_per_s) / STEP_TAU;
    const steps = Math.floor(s.owed);
    s.owed -= steps;
    for (let k = 0; k < steps; k++) {
      stepWheel(w, s.state);
      if (s.state.i % 2 === 0) {
        s.trail.push([s.state.y[0], s.state.y[2]]);
        if (s.trail.length > keep) s.trail.shift();
      }
    }
    setFrame({ y: s.state.y, angle: s.state.angle, trail: [...s.trail] });
  });

  const restart = () => {
    sim.current = { state: startWheel(), owed: 0, trail: [] };
    setFrame({ y: [1e-3, 0, 0], angle: 0, trail: [] });
  };
  // A case whose tap and brake are already the page's builds no new play: this
  // one starts the wheel from rest for it, and from rest is what the cases read.
  useCheckSetting("waterwheel", (setting) => {
    if (preview) return false;
    if (settingNumber(setting, "sigma", w.sigma) !== w.sigma || settingNumber(setting, "rho", w.rho) !== w.rho) {
      return false;
    }
    restart();
    setRunning(true);
    return true;
  });
  // The tap and brake as the reader turns them, before they are let go.
  const [draft, setDraft] = useState<{ rho: number; sigma: number } | null>(null);
  const shownW = draft ? { ...w, ...draft } : w;
  const wheel = preview ? (
    <WheelView w={w} angle={frame.angle} y={frame.y[1]} z={frame.y[2]} />
  ) : (
    <WheelView
      w={shownW}
      angle={frame.angle}
      y={frame.y[1]}
      z={frame.y[2]}
      onDraft={setDraft}
      onCommit={(next) => {
        setDraft(null);
        onChange?.({ ...w, ...next });
      }}
    />
  );
  if (preview) return wheel;
  const rate = frame.y[0] * w.leak_per_s * RPM;
  return (
    <WidgetCard
      title={t("experiments.waterwheel.play.title")}
      hint={t("experiments.waterwheel.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={restart} />
        </>
      }
    >
      <div className={`view-group grid grid-cols-1 gap-4 sm:grid-cols-2 ${STAGE.two}`}>
        <figure className="space-y-1">
          {wheel}
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.waterwheel.views.wheel_caption")}
          </figcaption>
          <p className="text-sm text-secondary">{t("experiments.waterwheel.play.turn_hint")}</p>
        </figure>
        <figure className="space-y-1">
          <ButterflyView trail={frame.trail} w={w} axes={axes} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.waterwheel.views.butterfly_caption")}
          </figcaption>
          {onAxes && <Switch label={t("experiments.waterwheel.views.axes")} checked={axes} onCheckedChange={onAxes} />}
        </figure>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.waterwheel.play.tap")}
          unit="ρ"
          value={shownW.rho}
          min={0}
          max={40}
          step={0.5}
          digits={1}
          hint={t("experiments.waterwheel.play.tap_hint")}
          onChange={(v) => onChange?.({ ...w, rho: v })}
        />
        <SliderField
          label={t("experiments.waterwheel.play.brake")}
          unit="σ"
          value={shownW.sigma}
          min={4}
          max={20}
          step={0.5}
          digits={1}
          hint={t("experiments.waterwheel.play.brake_hint")}
          onChange={(v) => onChange?.({ ...w, sigma: v })}
        />
      </div>
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
      {kind && <p className="text-sm font-medium text-primary">{t(`experiments.waterwheel.play.regime_${kind}`)}</p>}
      <Figures
        tiles={[
          {
            key: "rate",
            label: t("experiments.waterwheel.play.rate"),
            value: rate,
            digits: 1,
            unit: t("experiments.waterwheel.play.rpm"),
          },
          {
            key: "hopf",
            label: t("experiments.waterwheel.play.hopf"),
            value: hopfRho(w),
            digits: 1,
            unit: "ρ",
          },
        ]}
      />
    </WidgetCard>
  );
}
