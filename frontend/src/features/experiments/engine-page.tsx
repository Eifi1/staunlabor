import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EngineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { EngineComputed, EngineModel, EngineTrick } from "./engine-sections";
import { SceneView, TorqueChart } from "./engine-views";
import { CHECKS } from "./checks/engine";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CYCLE_DEG,
  CYLINDERS_MOST,
  figures,
  RATIO_LEAST,
  RATIO_MOST,
  SPEED_RPM,
  speedsRpm,
  STEP_DEG,
  USUAL_RATIO,
  WHEEL_LEAST_KG,
  WHEEL_MOST_KG,
  ZERO_K,
  type EngineFigures,
  type Motor,
} from "./simulate/engine";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Degrees a second the crank turns as drawn, where the engine's would be at its mean speed. */
const DRAWN_DEG_S = 90;
/** Where the preview begins: half way through the squeezing. */
const PREVIEW_START_DEG = 270;
/** A frame's turn is taken in steps no longer than this, so that a light flywheel's swing is not jumped over. */
const LONGEST_DEG = 2;

const CYLINDERS = Array.from({ length: CYLINDERS_MOST }, (_, k) => k + 1);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The crank `seconds` on: slower and faster as the flywheel lets it; of an engine that stops, on to where
 *  its flywheel is empty and no further. */
function onward(from: number, seconds: number, speeds: readonly number[], shown: EngineFigures): number {
  const least = seconds * DRAWN_DEG_S;
  if (speeds.length === 0) {
    const apart = shown.interval_deg;
    const left = (((shown.emptiest_deg - from) % apart) + apart) % apart;
    // Rounding may leave it a hair past the place, a whole interval from the next.
    if (apart - left < 1e-6) return from;
    return (from + Math.min(left, least)) % CYCLE_DEG;
  }
  let angle = from;
  const steps = Math.ceil(least / LONGEST_DEG);
  for (let i = 0; i < steps; i++) {
    const speed = speeds[Math.floor(angle / STEP_DEG) % speeds.length]!;
    angle = (angle + ((least / steps) * speed) / SPEED_RPM) % CYCLE_DEG;
  }
  return angle;
}

/**
 * The petrol engine (`experiments.engine`): four strokes on two turns of the
 * crank, of which one pushes, from the browser port (`simulate/engine.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function EnginePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.engine as EngineRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="engine"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.engine.at.cylinder")}</p>
          <p>{t("experiments.engine.at.strokes")}</p>
          <p>{t("experiments.engine.at.wheel")}</p>
        </>
      }
      whatHappens={<EngineModel />}
      computed={<EngineComputed />}
      sweetSpot={<EngineTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EnginePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One cylinder at work, for the overview. */
export function EnginePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.engine as EngineRequest | undefined;
  return start ? (
    <EnginePlay start={{ ...start, angle_deg: PREVIEW_START_DEG }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The squeezing, the flywheel, and the crank by hand. */
function EngineSliders({
  motor,
  angle,
  onMotor,
  onAngle,
}: {
  motor: Motor;
  angle: number;
  onMotor: (next: Motor) => void;
  onAngle: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.engine.play.${key}`);
  return (
    <>
      <SliderField
        label={p("crank")}
        unit="°"
        value={Math.round(angle)}
        min={0}
        max={CYCLE_DEG}
        step={1}
        digits={0}
        marks={[180, 360, 540]}
        hint={p("crank_hint")}
        onChange={(v) => onAngle(clamp(v, 0, CYCLE_DEG))}
      />
      <SliderField
        label={p("ratio")}
        unit="×"
        value={motor.ratio}
        min={RATIO_LEAST}
        max={RATIO_MOST}
        step={0.5}
        digits={1}
        marks={USUAL_RATIO}
        hint={p("ratio_hint")}
        onChange={(v) => onMotor({ ...motor, ratio: clamp(v, RATIO_LEAST, RATIO_MOST) })}
      />
      <SliderField
        label={p("wheel")}
        unit="kg"
        value={motor.wheel_kg}
        min={WHEEL_LEAST_KG}
        max={WHEEL_MOST_KG}
        step={1}
        digits={0}
        hint={p("wheel_hint")}
        onChange={(v) => onMotor({ ...motor, wheel_kg: clamp(v, WHEEL_LEAST_KG, WHEEL_MOST_KG) })}
      />
    </>
  );
}

function EngineTiles({ shown }: { shown: EngineFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.engine.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share_tile"), value: 100 * shown.efficiency, digits: 0, unit: "%" },
        { key: "spent", label: p("spent_tile"), value: shown.spent_k - ZERO_K, digits: 0, unit: "°C" },
        { key: "push", label: p("push_tile"), value: shown.pushed_j, digits: 0, unit: "J" },
        { key: "take", label: p("take_tile"), value: shown.taken_j, digits: 0, unit: "J" },
        { key: "mean", label: p("mean_tile"), value: shown.mean_nm, digits: 0, unit: "N·m" },
        { key: "most", label: p("most_tile"), value: shown.most_nm, digits: 0, unit: "N·m" },
        { key: "swing", label: p("swing_tile"), value: shown.swing_j, digits: 0, unit: "J" },
        { key: "stored", label: p("stored_tile"), value: shown.stored_j, digits: 0, unit: "J" },
      ]}
    />
  );
}

/** What the engine does with the heat, and how evenly it turns, or that it stops. */
function useStatus(shown: EngineFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const heat = t("experiments.engine.play.status.heat", {
    heat: n(shown.heat_j),
    work: n(shown.work_j),
    lost: n(shown.lost_j),
  });
  if (shown.slowest_rpm === null || shown.fastest_rpm === null) {
    return `${t("experiments.engine.play.status.stops")} ${heat}`;
  }
  const ends = { slowest: n(shown.slowest_rpm), fastest: n(shown.fastest_rpm) };
  return `${heat} ${t("experiments.engine.play.status.turns", ends)}`;
}

function EnginePlay({ start, preview = false, paused = false }: { start: EngineRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [motor, setMotor] = useState<Motor>(() => ({
    ratio: start.ratio,
    cylinders: start.cylinders,
    wheel_kg: start.wheel_kg,
  }));
  const [angle, setAngle] = useState(start.angle_deg);
  const shown = useMemo(() => figures(motor), [motor]);
  const speeds = useMemo(() => speedsRpm(motor), [motor]);
  const status = useStatus(shown);
  useFrameLoop(running, (dt) => setAngle((a) => onward(a, dt, speeds, shown)));

  /** The crank by hand: it stays where it is put. */
  const turnTo = (next: number) => {
    setRunning(false);
    setAngle(next);
  };

  // A check case's "Set it up": the engine, and where its crank stands.
  useCheckSetting("engine", (setting) => {
    if (preview) return false;
    setMotor({
      ratio: settingNumber(setting, "ratio", motor.ratio),
      cylinders: settingNumber(setting, "cylinders", motor.cylinders),
      wheel_kg: settingNumber(setting, "wheel_kg", motor.wheel_kg),
    });
    turnTo(settingNumber(setting, "angle_deg", angle));
    return true;
  });

  const scene = <SceneView motor={motor} shown={shown} angle={angle} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.engine.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={angle !== start.angle_deg} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("cylinders")}
            labelPlacement="above"
            size="sm"
            value={String(motor.cylinders)}
            onChange={(next: string) => setMotor({ ...motor, cylinders: Number(next) })}
            options={CYLINDERS.map((n) => ({ value: String(n), label: String(n) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TorqueChart motor={motor} shown={shown} angle={angle} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.engine.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EngineSliders motor={motor} angle={angle} onMotor={setMotor} onAngle={turnTo} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <EngineTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
