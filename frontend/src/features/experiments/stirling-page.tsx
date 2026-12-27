import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Hand, RotateCcw, RotateCw } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stirling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AT_REST,
  HAND_C,
  HOT_WATER_C,
  ICE_C,
  PLATE_MAX_C,
  PLATE_MIN_C,
  PUSH_RAD_S,
  REST_RAD,
  STEP_S,
  cycle,
  steadySpeedRadS,
  step,
  type Flywheel,
  type StirlingEngine,
} from "./simulate/stirling";
import { SIDE } from "./stage";
import { StirlingBuild, StirlingComputed, StirlingModel, StirlingTrick, clamp, rpm } from "./stirling-sections";
import { EngineView, LoopView, PLATE_HIGH_C, PLATE_LOW_C } from "./stirling-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and a quarter of it to follow the displacer and the piston. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The case's engine: the exhibit's own build with the case's plate. */
function engineOf(exhibit: StirlingEngine, setting: CheckSetting): StirlingEngine {
  return { ...exhibit, plate_c: settingNumber(setting, "plate_c", exhibit.plate_c) };
}

/** How the case's flywheel starts: at rest, or pushed forwards. */
function startOf(setting: CheckSetting): Flywheel {
  return setting.start === "forward" ? { angle_rad: REST_RAD, speed_rad_s: PUSH_RAD_S } : AT_REST;
}

/**
 * The Stirling engine (`experiments.stirling`): Schmidt's isothermal loop and
 * the flywheel stepped against it, all from the browser port
 * (`simulate/stirling.ts`, held to the engine by `simulate.test.ts`). No
 * route: the engine comes with the defaults.
 */
export function StirlingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const exhibit = defaults.data?.stirling ?? null;
  const [build, setBuild] = useState<StirlingEngine | null>(null);
  const engine = build ?? exhibit;
  // A check case's "Set it up": the exhibit's own engine on the case's plate;
  // the play, once its engine is that, starts the flywheel as the case says.
  useTakeCheckRequest("stirling", engine, (setting, current) => {
    const next = engineOf(exhibit ?? current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="stirling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stirling.at.engine")}</p>
          <p>{t("experiments.stirling.at.inside")}</p>
          <p>{t("experiments.stirling.at.ice")}</p>
        </>
      }
      whatHappens={<StirlingModel />}
      computed={<StirlingComputed />}
      sweetSpot={engine ? <StirlingTrick engine={engine} /> : null}
    >
      {defaults.isPending || !engine || !exhibit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <StirlingPlay engine={engine} exhibit={exhibit} onChange={setBuild} />
          <StirlingBuild engine={engine} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Set on hot water, it starts by itself and runs up to its speed. */
export function StirlingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const engine = defaults.data?.stirling;
  return engine ? (
    <StirlingPlay engine={engine} exhibit={engine} onChange={() => {}} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function StirlingPlay({
  engine,
  exhibit,
  onChange,
  preview = false,
  paused = false,
}: {
  engine: StirlingEngine;
  exhibit: StirlingEngine;
  onChange: (next: StirlingEngine) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const fly = useRef<Flywheel>(AT_REST);
  // Time not yet stepped: the flywheel moves in whole steps of the engine's.
  const owed = useRef(0);
  const [shown, setShown] = useState<Flywheel>(AT_REST);
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;

  useFrameLoop(running, (dt) => {
    owed.current += dt * speed;
    let s = fly.current;
    while (owed.current >= STEP_S) {
      s = step(engine, s);
      owed.current -= STEP_S;
    }
    fly.current = s;
    setShown(s);
  });

  const restart = (s: Flywheel) => {
    fly.current = s;
    owed.current = 0;
    setShown(s);
    setRunning(true);
  };
  // The case's run, once the play's engine is the case's.
  useCheckSetting("stirling", (setting) => {
    if (preview || !sameBuild(engineOf(exhibit, setting), engine)) return false;
    restart(startOf(setting));
    return true;
  });

  const view = <EngineView engine={engine} angle={shown.angle_rad} />;
  if (preview) return view;

  const push = (sense: 1 | -1) =>
    restart({ angle_rad: fly.current.angle_rad, speed_rad_s: fly.current.speed_rad_s + sense * PUSH_RAD_S });
  const hold = () => restart({ angle_rad: fly.current.angle_rad, speed_rad_s: 0 });
  const c = cycle(engine);
  const steady = steadySpeedRadS(engine);
  const motion = shown.speed_rad_s > 0 ? "clockwise" : shown.speed_rad_s < 0 ? "anticlockwise" : "still";
  const plate = engine.plate_c > engine.room_c ? "warmer" : engine.plate_c < engine.room_c ? "colder" : "same";
  return (
    <WidgetCard
      title={t("experiments.stirling.play.title")}
      hint={t("experiments.stirling.play.hint")}
      actions={
        <>
          <IconAction
            icon={RotateCw}
            label={t("experiments.stirling.play.push_clockwise")}
            variant="secondary"
            onClick={() => push(1)}
          />
          <IconAction
            icon={RotateCcw}
            label={t("experiments.stirling.play.push_anticlockwise")}
            variant="secondary"
            onClick={() => push(-1)}
          />
          <Button variant="secondary" size="sm" onClick={hold}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.stirling.play.hold")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            <div className="view-group grid grid-cols-1 gap-2 sm:grid-cols-2">
              {view}
              <LoopView engine={engine} angle={shown.angle_rad} speed={shown.speed_rad_s} />
            </div>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stirling.play.caption", { room: formatNumber(engine.room_c, 0, locale) })}
            </figcaption>
          </figure>
          <StatusLine>
            {t(`experiments.stirling.play.${motion}`, {
              rpm: formatNumber(Math.abs(rpm(shown.speed_rad_s)), 0, locale),
            })}{" "}
            {t(`experiments.stirling.play.${plate}`)}
          </StatusLine>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.stirling.play.plate")}
            unit="°C"
            value={engine.plate_c}
            min={PLATE_LOW_C}
            max={PLATE_HIGH_C}
            step={1}
            digits={0}
            hint={t("experiments.stirling.play.plate_hint")}
            marks={[
              { value: ICE_C, label: t("experiments.stirling.play.marks.ice") },
              { value: HAND_C, label: t("experiments.stirling.play.marks.hand") },
              { value: HOT_WATER_C, label: t("experiments.stirling.play.marks.water") },
            ]}
            onChange={(v) => onChange({ ...engine, plate_c: clamp(v, PLATE_MIN_C, PLATE_MAX_C) })}
          />
          <Figures
            tiles={[
              {
                key: "speed",
                label: t("experiments.stirling.figures.speed"),
                value: Math.abs(rpm(shown.speed_rad_s)),
                digits: 0,
                unit: t("experiments.stirling.figures.rpm"),
              },
              {
                key: "work",
                label: t("experiments.stirling.figures.work"),
                value: Math.abs(c.work_j) * 1000,
                digits: 1,
                unit: "mJ",
              },
              {
                key: "steady",
                label: t("experiments.stirling.figures.steady"),
                value: Math.abs(rpm(steady)),
                digits: 0,
                unit: t("experiments.stirling.figures.rpm"),
              },
              {
                key: "carnot",
                label: t("experiments.stirling.figures.carnot"),
                value: c.carnot * 100,
                digits: 1,
                unit: "%",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
