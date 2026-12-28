import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MotojumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/motojump";
import { ExhibitFrame } from "./exhibit-frame";
import { MotojumpComputed, MotojumpModel, MotojumpTrick } from "./motojump-sections";
import { CloseView, SceneView } from "./motojump-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ACTIONS, figures, moment, type Action, type Jump, type JumpFigures } from "./simulate/motojump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.1 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.1, 0.25, 1];

/** The sliders in the order they stand in, in the unit shown: by how many of it the engine's unit has. */
const SLIDERS = [
  { key: "at_s", unit: "s", lowest: 0, highest: 2.5, by: 1, step: 0.05, digits: 2 },
  { key: "speed_m_s", unit: "km/h", lowest: 18, highest: 72, by: 3.6, step: 1, digits: 0 },
  { key: "ramp_deg", unit: "°", lowest: 5, highest: 40, by: 1, step: 1, digits: 0 },
  { key: "rate_deg_s", unit: "°/s", lowest: -90, highest: 90, by: 1, step: 5, digits: 0 },
  { key: "slope_deg", unit: "°", lowest: 0, highest: 40, by: 1, step: 1, digits: 0 },
  { key: "top_m_s", unit: "km/h", lowest: 36, highest: 144, by: 3.6, step: 1, digits: 0 },
  { key: "torque_nm", unit: "N·m", lowest: 50, highest: 600, by: 1, step: 10, digits: 0 },
  { key: "wheel_kg_m2", unit: "kg·m²", lowest: 0.2, highest: 1.5, by: 1, step: 0.01, digits: 2 },
  { key: "body_kg_m2", unit: "kg·m²", lowest: 30, highest: 120, by: 1, step: 1, digits: 0 },
] as const;

/** Nearer to the slope than this the machine comes down along it, degrees; past a quarter turn it does not come down on its wheels. */
const ALONG_DEG = 3;
const OVER_DEG = 90;
/** The preview: the page's jump with the throttle at a quarter of real time, then the landing stands for this long, s of the jump's time. */
const PREVIEW = { speed: 0.25, rest: 0.25, at_s: 0.4 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The jump a check case asks for, over the reader's. */
function setupFrom(j: Jump, setting: CheckSetting): Jump {
  const n = (key: Exclude<keyof Jump, "action">) => settingNumber(setting, key, j[key]);
  return {
    speed_m_s: n("speed_m_s"),
    ramp_deg: n("ramp_deg"),
    rate_deg_s: n("rate_deg_s"),
    action: ACTIONS.find((action) => action === setting.action) ?? "none",
    at_s: n("at_s"),
    top_m_s: n("top_m_s"),
    torque_nm: n("torque_nm"),
    wheel_kg_m2: n("wheel_kg_m2"),
    body_kg_m2: n("body_kg_m2"),
    slope_deg: n("slope_deg"),
  };
}

/** Whether what the rider means to do has begun by `clock`. */
const begun = (j: Jump, clock: number) => j.action !== "none" && clock >= j.at_s;

/** The sentence's key before the jump. */
function readyKey(j: Jump, shown: JumpFigures): string {
  if (j.action === "none") return "ready_none";
  return j.at_s >= shown.flight_s ? "ready_late" : `ready_${j.action}`;
}

/** The sentence's key in the air: the wheel free, driven or braked, at the gear's end, still, or already too fast for the gear. */
function airKey(j: Jump, shown: JumpFigures, clock: number): string {
  if (!begun(j, clock)) return "free";
  if (shown.spin_s === 0) return "no_room";
  if (clock < j.at_s + shown.spin_s) return j.action;
  return j.action === "throttle" ? "at_top" : "locked";
}

/** The sentence's key at the landing: which wheel comes first. */
function landedKey(shown: JumpFigures): string {
  if (Math.abs(shown.off_deg) > OVER_DEG) return "over";
  if (Math.abs(shown.off_deg) < ALONG_DEG) return "along";
  return shown.off_deg < 0 ? "front" : "rear";
}

/** What is happening: before the jump, on the way and down again. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  j: Jump,
  shown: JumpFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.motojump.play.status.${key}`, values);
  if (clock === null) return say(readyKey(j, shown), { ramp: n(j.ramp_deg, 0), at: n(j.at_s, 2) });
  if (clock >= shown.flight_s) {
    const values = { t: n(shown.flight_s, 2), pitch: n(shown.land_deg, 1), off: n(Math.abs(shown.off_deg), 1) };
    return say(landedKey(shown), values);
  }
  const pitch = n(moment(j, clock).pitch_deg, 0);
  return say(airKey(j, shown, clock), { t: n(clock, 2), pitch });
}

/**
 * Throttle in the air (`experiments.motojump`): a motorbike jumps, and the reader opens the throttle or brakes in mid-flight, which turns
 * the machine about its centre of mass; from the browser port (`simulate/motojump.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function MotojumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.motojump as MotojumpRequest | undefined) ?? null;
  const [chosen, setJump] = useState<Jump | null>(null);
  const jump = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="motojump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.motojump.at.jump")}</p>
          <p>{t("experiments.motojump.at.act")}</p>
          <p>{t("experiments.motojump.at.riders")}</p>
        </>
      }
      whatHappens={<MotojumpModel />}
      computed={<MotojumpComputed />}
      sweetSpot={<MotojumpTrick jump={start} />}
    >
      {defaults.isPending || !jump ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MotojumpPlay jump={jump} onJump={setJump} />
      )}
    </ExhibitFrame>
  );
}

/** The jump with the throttle opened on the way, again and again, in slow motion, for the overview. */
export function MotojumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.motojump as MotojumpRequest | undefined;
  if (!start) return <PreviewPending />;
  return <MotojumpPlay jump={{ ...start, action: "throttle", at_s: PREVIEW.at_s }} preview paused={paused} />;
}

/** What is seen, the sliders and the figures, in the column beside the views. */
function MotojumpControls({
  jump,
  onJump,
  shown,
  clock,
}: {
  jump: Jump;
  onJump: (next: Jump) => void;
  shown: JumpFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.motojump.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={[0, 0.9999].map((share) => statusOf(t, jump, shown, share * shown.flight_s, locale))}
      >
        {statusOf(t, jump, shown, clock, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, lowest, highest, by, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          value={by * jump[key]}
          onChange={(v) => onJump({ ...jump, [key]: clamp(v, lowest, highest) / by })}
        />
      ))}
      <Figures
        tiles={[
          tile("flight", shown.flight_s, 2, "s"),
          tile("land", shown.land_deg, 1, "°"),
          tile("untouched", shown.untouched_deg, 1, "°"),
          tile("gain", shown.gain_deg_s, 1, "°/s"),
          tile("spin", shown.spin_s, 2, "s"),
          tile("total", shown.total_nms, 1, "kg·m²/s"),
        ]}
      />
    </>
  );
}

function MotojumpPlay({
  jump,
  onJump,
  preview = false,
  paused = false,
}: { jump: Jump; onJump?: (next: Jump) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const shown = figures(jump);
  const end = shown.flight_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (end + PREVIEW.rest));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From the lip; for a reader who asked for reduced motion, straight to the landing. */
  const leap = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) leap();
    else setRunning(next);
  };
  /** Another jump: not begun yet. */
  const change = (next: Jump) => {
    setRunning(false);
    setClock(null);
    onJump?.(next);
  };
  /** In the air, as long as nothing has been done: now. Before a jump, after it or after an action: for the next one, at the set moment. */
  const act = (action: Action) => {
    if (clock !== null && clock < end && !begun(jump, clock)) onJump?.({ ...jump, action, at_s: clock });
    else change({ ...jump, action });
  };

  // A check case's "Set it up": its jump.
  useCheckSetting("motojump", (setting) => {
    if (preview || !onJump) return false;
    change(setupFrom(jump, setting));
    return true;
  });

  const now = Math.min(clock ?? 0, end);
  const scene = <SceneView jump={jump} shown={shown} clock={now} />;
  if (preview || !onJump) return scene;

  const p = (key: string) => t(`experiments.motojump.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={leap}>
            {p("leap")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("act")}>
            {ACTIONS.map((action) => (
              <Button
                key={action}
                size="sm"
                variant={jump.action === action ? "default" : "secondary"}
                aria-pressed={jump.action === action}
                onClick={() => act(action)}
              >
                {p(`actions.${action}`)}
              </Button>
            ))}
          </div>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <CloseView jump={jump} shown={shown} clock={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.motojump.close.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MotojumpControls jump={jump} onJump={change} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
