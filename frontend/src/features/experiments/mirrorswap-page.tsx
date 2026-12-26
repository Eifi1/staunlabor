import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MirrorswapRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mirrorswap";
import { ExhibitFrame } from "./exhibit-frame";
import { MirrorswapComputed, MirrorswapModel, MirrorswapTrick } from "./mirrorswap-sections";
import { SceneView } from "./mirrorswap-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  figures,
  JOINT_DEG,
  MIRRORS,
  TURNS,
  type Mirror,
  type Pose,
  type PoseFigures,
  type Turn,
} from "./simulate/mirrorswap";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const HALF_TURN = ANGLE_DEG[1];
/** How fast you turn by yourself: half a turn in four seconds. */
const DEG_PER_S = 45;
/** The preview: a second still, half a turn, two seconds still; first round, then over. */
const STILL_S = 1;
const ROUND_S = STILL_S + HALF_TURN / DEG_PER_S + 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The pose a check case asks for, over the reader's. */
function poseFrom(current: Pose, setting: CheckSetting): Pose {
  return {
    mirror: MIRRORS.find((mirror) => mirror === setting.mirror) ?? current.mirror,
    turn: TURNS.find((turn) => turn === setting.turn) ?? current.turn,
    joint_deg: settingNumber(setting, "joint_deg", current.joint_deg),
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
  };
}

/**
 * What a mirror swaps (`experiments.mirrorswap`): you before a mirror, your image, and you again, turned until you stand like
 * the image, from the browser port (`simulate/mirrorswap.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function MirrorswapPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mirrorswap as MirrorswapRequest | undefined) ?? null;
  const [chosen, setPose] = useState<Pose | null>(null);
  const pose = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="mirrorswap"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mirrorswap.at.mirror")}</p>
          <p>{t("experiments.mirrorswap.at.turn")}</p>
          <p>{t("experiments.mirrorswap.at.look")}</p>
        </>
      }
      whatHappens={<MirrorswapModel />}
      computed={<MirrorswapComputed />}
      sweetSpot={<MirrorswapTrick />}
    >
      {defaults.isPending || !pose ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MirrorswapPlay pose={pose} onPose={setPose} />
      )}
    </ExhibitFrame>
  );
}

/** You going round and then over, before the wall mirror, for the overview. */
export function MirrorswapPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mirrorswap as MirrorswapRequest | undefined;
  return start ? <MovingPreview start={start} paused={paused} /> : <PreviewPending />;
}

function MovingPreview({ start, paused = false }: { start: Pose } & Pick<PreviewMode, "paused">) {
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(!paused, (dt) => setSeconds((seconds + dt) % (2 * ROUND_S)));
  const pose: Pose = {
    ...start,
    turn: seconds < ROUND_S ? "round" : "over",
    angle_deg: clamp(((seconds % ROUND_S) - STILL_S) * DEG_PER_S, ANGLE_DEG),
  };
  return <SceneView pose={pose} f={figures(pose)} />;
}

const SAME = 0.5;

/** What the reader is told: which of head, nose and hand still point the other way. */
function statusKey(f: PoseFigures): string {
  const parts = [
    ["head", f.head_deg],
    ["nose", f.nose_deg],
    ["hand", f.hand_deg],
  ] as const;
  const other = parts.filter(([, degrees]) => degrees > SAME);
  if (other.length === 0) return "all_same";
  if (f.determinant > 0) return "rotatable";
  if (f.swapped === null) return "all_opposite";
  return other.length === 1 ? `only_${other[0][0]}` : "between";
}

/** The mirror, and which way you turn to stand like the image. */
function MirrorswapChoices({ pose, onPose }: { pose: Pose; onPose: (next: Pose) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mirrorswap.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("mirror")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pose.mirror}
        onChange={(mirror: Mirror) => onPose({ ...pose, mirror })}
        options={MIRRORS.map((mirror) => ({ value: mirror, label: p(`mirrors.${mirror}`) }))}
      />
      <ToggleGroup
        label={p("turn")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pose.turn}
        onChange={(turn: Turn) => onPose({ ...pose, turn })}
        options={TURNS.map((turn) => ({ value: turn, label: p(`turns.${turn}`) }))}
      />
    </div>
  );
}

/** How far you have turned, the joint, what still differs, and the figures. */
function MirrorswapControls({ pose, onPose, f }: { pose: Pose; onPose: (next: Pose) => void; f: PoseFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mirrorswap.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={() => onPose(pose)}>
        <SliderField
          label={p("angle")}
          unit="°"
          value={pose.angle_deg}
          min={ANGLE_DEG[0]}
          max={ANGLE_DEG[1]}
          step={5}
          digits={0}
          hint={p("angle_hint")}
          onChange={(v) => onPose({ ...pose, angle_deg: clamp(v, ANGLE_DEG) })}
        />
      </div>
      {pose.mirror === "corner" && (
        <SliderField
          label={p("joint")}
          unit="°"
          value={pose.joint_deg}
          min={JOINT_DEG[0]}
          max={JOINT_DEG[1]}
          step={5}
          digits={0}
          hint={p("joint_hint")}
          onChange={(v) => onPose({ ...pose, joint_deg: clamp(v, JOINT_DEG) })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(f)}`)}
      </p>
      <Figures
        tiles={[
          { key: "head", label: p("head_tile"), value: f.head_deg, digits: 0, unit: "°" },
          { key: "nose", label: p("nose_tile"), value: f.nose_deg, digits: 0, unit: "°" },
          { key: "hand", label: p("hand_tile"), value: f.hand_deg, digits: 0, unit: "°" },
          {
            key: "hands",
            label: p("hands_tile"),
            value: f.determinant,
            digits: 0,
            note: p(f.determinant < 0 ? "becomes_left" : "stays_right"),
          },
          { key: "sight", label: p("sight_tile"), value: f.sight_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

function MirrorswapPlay({ pose, onPose }: { pose: Pose; onPose: (next: Pose) => void }) {
  const { t } = useTranslation();
  // It waits: the image before anyone has turned is the first thing to look at.
  const { running, setRunning } = useRunning({ initially: false });
  const f = useMemo(() => figures(pose), [pose]);

  useFrameLoop(running && pose.angle_deg < HALF_TURN, (dt) => {
    const next = Math.min(HALF_TURN, pose.angle_deg + dt * DEG_PER_S);
    onPose({ ...pose, angle_deg: next });
    if (next >= HALF_TURN) setRunning(false);
  });

  /** A hand on a slider or a choice takes over from the running turn. */
  const change = (next: Pose) => {
    setRunning(false);
    onPose(next);
  };

  // A check case's "Set it up".
  useCheckSetting("mirrorswap", (setting) => {
    change(poseFrom(pose, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.mirrorswap.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={pose.angle_deg > 0}
            disabled={pose.angle_deg >= HALF_TURN}
          />
          <RestartButton onClick={() => onPose({ ...pose, angle_deg: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <MirrorswapChoices pose={pose} onPose={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView pose={pose} f={f} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MirrorswapControls pose={pose} onPose={change} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
