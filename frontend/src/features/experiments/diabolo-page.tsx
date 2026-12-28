import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DiaboloRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/diabolo";
import { DiaboloComputed, DiaboloModel, DiaboloTrick } from "./diabolo-sections";
import { SceneView, TopView } from "./diabolo-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, SPOOLS, start, step, type Motion, type Play, type Size } from "./simulate/diabolo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SIZES: readonly Size[] = ["big", "middle", "small"];
const isSize = (name: unknown): name is Size => typeof name === "string" && Object.hasOwn(SPOOLS, name);

/** The sliders, in the order they stand in, each to as far either way as the engine takes; `live` ones answer while the spool moves,
 *  the others begin the play anew. */
const SLIDERS = [
  { key: "back_cm", unit: "cm", most: 30, step: 1, digits: 0, live: true },
  { key: "off_mm", unit: "mm", most: 5, step: 0.1, digits: 1, live: true },
  { key: "spin_rpm", unit: "", most: 3000, step: 10, digits: 0, live: true },
  { key: "tilt_deg", unit: "°", most: 30, step: 1, digits: 0, live: false },
] as const;
/** The buttons: what each sets, over the size as it is. */
const EXAMPLES = [
  ["still", { spin_rpm: 0, off_mm: 2, back_cm: 0, tilt_deg: 0 }],
  ["beside", { spin_rpm: 400, off_mm: 2, back_cm: 0, tilt_deg: 0 }],
  ["stick", { spin_rpm: 400, off_mm: 0, back_cm: 20, tilt_deg: 0 }],
  ["level", { spin_rpm: 400, off_mm: 0, back_cm: 0, tilt_deg: 12 }],
] as const;
/** The play stands after this long, s; the preview begins again after its own time. */
const END_S = 30;
const PREVIEW_END_S = 14;
/** For a reader who asked for reduced motion each press of Run goes this much on at once, s. */
const JUMP_S = 2;
/** The longest a frame may last, s: a page that slept goes on where it was. */
const FRAME_S = 0.1;
/** The painted stripes go round this much slower than the spool, or they would flicker: at 3000 turns a minute 1.7 a second. */
const SLOWER = 30;
/** Below this the sentence calls the axle level and straight, degrees. */
const SEEN_DEG = 1;

const DEG = 180 / Math.PI;
const clamp = (v: number, most: number) => Math.min(most, Math.max(-most, v));

/** The play a check case asks for, over the reader's. */
function setupFrom(play: Play, setting: CheckSetting): Play {
  const n = (key: "spin_rpm" | "off_mm" | "back_cm" | "tilt_deg") => settingNumber(setting, key, play[key]);
  return {
    size: isSize(setting.size) ? setting.size : play.size,
    spin_rpm: n("spin_rpm"),
    off_mm: n("off_mm"),
    back_cm: n("back_cm"),
    tilt_deg: n("tilt_deg"),
  };
}

/** What the spool does: before the play, on the way its height and its swing, and how the play ended. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  play: Play,
  motion: Motion,
  least: number,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.diabolo.play.status.${key}`, values);
  if (motion.t_s === 0) {
    const rpm = n(Math.abs(play.spin_rpm), 0);
    if (play.spin_rpm === 0) return say("ready_still");
    return say(play.spin_rpm > 0 ? "ready_right" : "ready_left", { rpm });
  }
  const s = n(motion.t_s, 1);
  if (motion.end === "lost") return say("lost", { s });
  if (motion.end === "touches") return say(Math.abs(play.spin_rpm) > least ? "touches" : "fell", { s });
  const [tilt, turn] = [motion.tilt * DEG, motion.turn * DEG];
  const height =
    Math.abs(tilt) < SEEN_DEG ? say("level") : say(tilt > 0 ? "up" : "down", { tilt: n(Math.abs(tilt), 0) });
  const swing =
    Math.abs(turn) < SEEN_DEG ? say("straight") : say(turn > 0 ? "left" : "right", { turn: n(Math.abs(turn), 0) });
  return `${height} ${swing}`;
}

/** Room for the widest height and swing from the start: the sentences run with the clock. */
const ROOM: Room = {
  at: "experiments.diabolo.play.status",
  widest: { up: { tilt: "50" }, down: { tilt: "50" }, left: { turn: "300" }, right: { turn: "300" } },
};

/**
 * The diabolo on its string (`experiments.diabolo`): a spool that is pushed off its balance by the string beside its middle or by a
 * stick drawn back, still or spinning, from the browser port (`simulate/diabolo.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function DiaboloPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = (defaults.data?.diabolo as DiaboloRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="diabolo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.diabolo.at.spool")}</p>
          <p>{t("experiments.diabolo.at.sticks")}</p>
        </>
      }
      whatHappens={<DiaboloModel />}
      computed={<DiaboloComputed />}
      sweetSpot={<DiaboloTrick play={first} />}
    >
      {defaults.isPending || !first ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DiaboloPlay first={first} />
      )}
    </ExhibitFrame>
  );
}

/** The spinning spool with the string beside its middle, swinging round, again and again, for the overview. */
export function DiaboloPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.diabolo as DiaboloRequest | undefined;
  return first ? <DiaboloPlay first={first} preview paused={paused} /> : <PreviewPending />;
}

/** The size, the sliders, what is happening and the figures, in the column beside the views. */
function DiaboloControls({
  play,
  motion,
  onLive,
  onAnew,
}: {
  play: Play;
  motion: Motion;
  onLive: (next: Play) => void;
  onAnew: (next: Play) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.diabolo.play.${key}`);
  const shown = figures(play);
  return (
    <>
      {/* Four lines kept free: the sentences differ in length, and the sliders below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={ROOM}>
        {statusOf(t, play, motion, shown.least_rpm, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, most, step: by, digits, live }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit || p("rpm")}
          min={-most}
          max={most}
          step={by}
          digits={digits}
          marks={[0]}
          value={play[key]}
          onChange={(v) => (live ? onLive : onAnew)({ ...play, [key]: clamp(v, most) })}
        />
      ))}
      <ToggleGroup
        label={p("size")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={play.size}
        onChange={(size: string) => isSize(size) && onAnew({ ...play, size })}
        options={SIZES.map((size) => ({ value: size, label: p(`sizes.${size}`) }))}
      />
      <Figures
        tiles={[
          { key: "turn", label: p("turn"), value: shown.turn_deg_s, digits: 1, unit: "°/s" },
          { key: "lift", label: p("lift"), value: shown.lift_deg_s, digits: 1, unit: "°/s" },
          { key: "least", label: p("least"), value: shown.least_rpm, digits: 0, unit: p("rpm") },
          { key: "touch", label: p("touch"), value: shown.touch_deg, digits: 0, unit: "°" },
        ]}
      />
    </>
  );
}

/** The spool at one moment, and how far its stripes have gone round on the drawing, rad. */
interface Now {
  motion: Motion;
  phase: number;
}

/** `now` after `dt` more seconds. */
function later(play: Play, now: Now, dt: number): Now {
  const motion = step(play, now.motion, dt);
  const gone = motion.t_s - now.motion.t_s;
  return { motion, phase: (now.phase + (play.spin_rpm * 2 * Math.PI * gone) / 60 / SLOWER) % (2 * Math.PI) };
}

const over = ({ motion }: Now) => motion.end !== "" || motion.t_s >= END_S;

function DiaboloPlay({ first, preview = false, paused = false }: { first: Play } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [play, setPlay] = useState<Play>(first);
  const [now, setNow] = useState<Now>(() => ({ motion: start(first), phase: 0 }));

  useFrameLoop(running, (dt) => {
    if (preview && now.motion.t_s >= PREVIEW_END_S) {
      setNow({ motion: start(play), phase: now.phase });
      return;
    }
    const next = later(play, now, Math.min(dt, FRAME_S));
    setNow(next);
    if (!preview && over(next)) setRunning(false);
  });

  /** From the start under `next`, moving at once or waiting. */
  const begin = (next: Play, go: boolean) => {
    const from = { motion: start(next), phase: 0 };
    setPlay(next);
    // Reduced motion: a step on at once instead of a run.
    setNow(go && !startsRunning() ? later(next, from, JUMP_S) : from);
    setRunning(go && startsRunning());
  };
  const run = (go: boolean) => {
    if (!go) setRunning(false);
    else if (over(now)) begin(play, true);
    else if (startsRunning()) setRunning(true);
    else setNow(later(play, now, JUMP_S));
  };
  /** The string, the stick or the spin while the spool moves; before the play and after its end it waits at the start. */
  const change = (next: Play) => {
    if (now.motion.t_s === 0 || over(now)) begin(next, false);
    else setPlay(next);
  };

  // A check case's "Set it up": its play, at the start.
  useCheckSetting("diabolo", (setting) => {
    if (preview) return false;
    begin(setupFrom(play, setting), false);
    return true;
  });

  const scene = <SceneView play={play} motion={now.motion} phase={now.phase} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.diabolo.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={now.motion.t_s > 0 && !over(now)} />
          <RestartButton onClick={() => begin(play, true)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {EXAMPLES.map(([key, example]) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              onClick={() => begin({ size: play.size, ...example }, true)}
            >
              {p(`examples.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <TopView play={play} motion={now.motion} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.diabolo.top.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DiaboloControls play={play} motion={now.motion} onLive={change} onAnew={(next) => begin(next, false)} />
        </div>
      </div>
    </WidgetCard>
  );
}
