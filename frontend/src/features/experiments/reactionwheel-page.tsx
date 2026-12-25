import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ReactionwheelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/reactionwheel";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ReactionwheelComputed, ReactionwheelModel, ReactionwheelTrick } from "./reactionwheel-sections";
import { CourseChart, SceneView } from "./reactionwheel-views";
import {
  ANGLE_DEG,
  CRAFT_KG_M2,
  LOAD_NM,
  MOST_RPM,
  TORQUE_NM,
  WHEEL_KG_M2,
  figures,
  lastsS,
  moment,
  type Moment,
  type Scene,
  type Setup,
  type WheelFigures,
} from "./simulate/reactionwheel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page shows time this many times faster, and a long wait faster still, so that nothing lasts longer than this. */
const LAPSE = 100;
const LONGEST_S = 20;
/** The wheel is drawn this many times slower than it turns, or it would be a blur: at its limit one turn a second. */
const SLOWED = 50;
/** The preview begins this many seconds into its turn, and rests this long at its end, both in the telescope's time. */
const PREVIEW_FROM_S = 250;
const PREVIEW_REST_S = 200;

const SPEED_RPM = [-MOST_RPM, MOST_RPM] as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

const lapseOf = (total: number) => Math.max(LAPSE, Math.ceil(total / LONGEST_S));

/** Seconds since the start, in the telescope's time, and how far the drawn wheel has turned, rad. */
interface Clock {
  t: number;
  turned: number;
}

/** `dt` seconds of the page on, no further than `end`. */
function onward(setup: Setup, clock: Clock, dt: number, end: number): Clock {
  const spin = (moment(setup, clock.t).wheel_rpm * 2 * Math.PI) / 60 / SLOWED;
  return {
    t: Math.min(end, clock.t + dt * lapseOf(lastsS(setup))),
    turned: (clock.turned + spin * dt) % (2 * Math.PI),
  };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "scene" | "rods">) => settingNumber(setting, key, current[key]);
  return {
    scene: setting.scene === "hold" ? "hold" : "turn",
    angle_deg: n("angle_deg"),
    torque_nm: n("torque_nm"),
    start_rpm: n("start_rpm"),
    load_nm: n("load_nm"),
    rods: setting.rods === "on",
    wheel_kg_m2: n("wheel_kg_m2"),
    craft_kg_m2: n("craft_kg_m2"),
  };
}

/**
 * The telescope that turns by turning a wheel (`experiments.reactionwheel`): a turn from star to star, and a star held
 * against a torque from outside, from the browser port (`simulate/reactionwheel.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ReactionwheelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.reactionwheel as ReactionwheelRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="reactionwheel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.reactionwheel.at.space")}</p>
          <p>{t("experiments.reactionwheel.at.wheel")}</p>
          <p>{t("experiments.reactionwheel.at.you")}</p>
        </>
      }
      whatHappens={<ReactionwheelModel />}
      computed={<ReactionwheelComputed />}
      sweetSpot={<ReactionwheelTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ReactionwheelPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The telescope turning a quarter, again and again, for the overview. */
export function ReactionwheelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.reactionwheel as ReactionwheelRequest | undefined;
  return start ? <ReactionwheelPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where telescope and wheel are now, and at a turn's end what it cost. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: WheelFigures,
  now: Moment,
  seconds: number,
  locale: string,
) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const phase = now.phase === "done" && setup.start_rpm !== 0 ? "done_spinning" : now.phase;
  const minutes = phase === "lost" ? (seconds - (shown.full_s ?? 0)) / 60 : seconds / 60;
  return t(`experiments.reactionwheel.play.status.${phase}`, {
    minutes: n(minutes, 1),
    angle: n((now.angle_rad * 180) / Math.PI, 1),
    rpm: n(Math.round(now.wheel_rpm) || 0),
    turns: n(shown.wheel_turns),
    most: n(MOST_RPM),
  });
}

/** What the scene asks for: the turn's angle and torque, or the push from outside and the rods; the wheel's start. */
function SceneSliders({
  setup,
  onSetup,
  onRods,
}: {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
  onRods: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reactionwheel.play.${key}`);
  return (
    <>
      {setup.scene === "turn" ? (
        <>
          <SliderField
            label={p("angle")}
            unit="°"
            value={setup.angle_deg}
            min={ANGLE_DEG[0]}
            max={ANGLE_DEG[1]}
            step={5}
            digits={0}
            marks={[-90, 0, 90]}
            hint={p("angle_hint")}
            onChange={(v) => onSetup({ angle_deg: clamp(v, ANGLE_DEG) })}
          />
          <SliderField
            label={p("torque")}
            unit="N·m"
            value={setup.torque_nm}
            min={TORQUE_NM[0]}
            max={TORQUE_NM[1]}
            step={0.05}
            digits={2}
            marks={[0.8]}
            hint={p("torque_hint")}
            onChange={(v) => onSetup({ torque_nm: clamp(v, TORQUE_NM) })}
          />
        </>
      ) : (
        <>
          <Switch
            label={p("rods")}
            description={p("rods_hint")}
            checked={setup.rods}
            onCheckedChange={(on: boolean) => onRods(on)}
          />
          <SliderField
            label={p("load")}
            unit="N·m"
            value={setup.load_nm}
            min={LOAD_NM[0]}
            max={LOAD_NM[1]}
            step={0.01}
            digits={2}
            marks={[0.25]}
            hint={p("load_hint")}
            onChange={(v) => onSetup({ load_nm: clamp(v, LOAD_NM) })}
          />
        </>
      )}
      <SliderField
        label={p("start")}
        unit={p("rpm_unit")}
        value={setup.start_rpm}
        min={-MOST_RPM}
        max={MOST_RPM}
        step={100}
        digits={0}
        marks={[0]}
        hint={p("start_hint")}
        onChange={(v) => onSetup({ start_rpm: clamp(v, SPEED_RPM) })}
      />
    </>
  );
}

/** The two moments of inertia. */
function BuildSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reactionwheel.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wheel")}
        unit="kg·m²"
        value={setup.wheel_kg_m2}
        min={WHEEL_KG_M2[0]}
        max={WHEEL_KG_M2[1]}
        step={0.01}
        digits={2}
        marks={[0.84]}
        hint={p("wheel_hint")}
        onChange={(v) => onSetup({ wheel_kg_m2: clamp(v, WHEEL_KG_M2) })}
      />
      <SliderField
        label={p("craft")}
        unit="kg·m²"
        value={setup.craft_kg_m2}
        min={CRAFT_KG_M2[0]}
        max={CRAFT_KG_M2[1]}
        step={1}
        digits={0}
        marks={[86_868]}
        hint={p("craft_hint")}
        onChange={(v) => onSetup({ craft_kg_m2: clamp(v, CRAFT_KG_M2) })}
      />
    </>
  );
}

/** The numbers of the scene chosen: what a turn costs, or how long a star can be held. */
function Tiles({ setup, shown }: { setup: Setup; shown: WheelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reactionwheel.play.${key}`);
  const minutes = (seconds: number | null) => ({
    value: seconds === null ? null : seconds / 60,
    digits: 1,
    unit: "min",
    note: seconds === null ? p("never") : undefined,
  });
  const ratio = { key: "ratio", label: p("ratio"), value: shown.turns_per_turn, digits: 0 };
  return (
    <Figures
      tiles={
        setup.scene === "turn"
          ? [
              { key: "turns", label: p("turns_tile"), value: shown.wheel_turns, digits: 0 },
              { key: "lasts", label: p("lasts_tile"), ...minutes(shown.turn_s) },
              { key: "peak", label: p("peak_tile"), value: shown.peak_deg_min, digits: 1, unit: p("per_minute") },
              { key: "extreme", label: p("extreme_tile"), value: shown.peak_rpm, digits: 0, unit: p("rpm_unit") },
              ratio,
            ]
          : [
              { key: "full", label: p("full_tile"), ...minutes(shown.full_s) },
              { key: "empty", label: p("empty_tile"), ...minutes(shown.empty_s) },
              { key: "most", label: p("most_tile"), value: shown.most_nms, digits: 0, unit: "N·m·s" },
              ratio,
            ]
      }
    />
  );
}

function ReactionwheelPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState<Clock>({ t: preview ? PREVIEW_FROM_S : 0, turned: 0 });
  const total = lastsS(setup);
  const end = preview ? total + PREVIEW_REST_S : total;
  const over = clock.t >= end;
  const now = moment(setup, clock.t);
  const shown = figures(setup);

  useFrameLoop(running && (preview || !over), (dt) =>
    setClock((from) => (preview && from.t >= end ? { ...from, t: 0 } : onward(setup, from, dt, end))),
  );

  /** Another setting begins again at the start. */
  const take = (next: Setup) => {
    setClock((from) => ({ ...from, t: 0 }));
    onSetup?.(next);
  };
  const change = (next: Partial<Setup>) => take({ ...setup, ...next });

  // A check case's "Set it up": its telescope, from the start.
  useCheckSetting("reactionwheel", (setting) => {
    if (preview || !onSetup) return false;
    take(setupFrom(setup, setting));
    return true;
  });

  const lapse = lapseOf(total);
  const scene = <SceneView setup={setup} now={now} t={Math.min(clock.t, total)} turned={clock.turned} lapse={lapse} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.reactionwheel.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={clock.t > 0}
            disabled={over}
          />
          <RestartButton onClick={() => setClock((from) => ({ ...from, t: 0 }))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => setClock((from) => ({ ...from, t: total }))}
          >
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("scene")}
            labelPlacement="above"
            size="sm"
            value={setup.scene}
            onChange={(v: Scene) => change({ scene: v })}
            options={[
              { value: "turn", label: p("scene_turn") },
              { value: "hold", label: p("scene_hold") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.scene}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CourseChart setup={setup} t={clock.t} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.reactionwheel.chart.course_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SceneSliders
            setup={setup}
            onSetup={change}
            // The rods act on the wheel as it is now, not as it was at the start.
            onRods={(rods) => change({ rods, start_rpm: clamp(now.wheel_rpm, SPEED_RPM) })}
          />
          <BuildSliders setup={setup} onSetup={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, shown, now, clock.t, locale)}
          </p>
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
