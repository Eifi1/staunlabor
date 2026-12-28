import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpacegyrosRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spacegyros";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  HOLD_S,
  moment,
  QUICKEST_MIN,
  SLOWEST_MIN,
  type Course,
  type Moment,
  type Turn,
} from "./simulate/spacegyros";
import { SpacegyrosComputed, SpacegyrosModel, SpacegyrosTrick } from "./spacegyros-sections";
import { HeldChart, StationView } from "./spacegyros-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Ten minutes of the station's time pass in a second. */
const PACE = 600;
const ANGLE_DEG = { lowest: 10, highest: 180 } as const;
const GYROS = [2, 3, 4] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** When the run ends, s: once the gyros are full, or half an hour after the turn. */
const endOf = (turn: Turn, plan: Course) => Math.min(plan.full_s ?? Infinity, 60 * turn.minutes + HOLD_S);

/** The turn a check case asks for, over the reader's. */
function setupFrom(current: Turn, setting: CheckSetting): Turn {
  return {
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
    minutes: settingNumber(setting, "minutes", current.minutes),
    gyros: settingNumber(setting, "gyros", current.gyros),
    pull: setting.pull === "off" ? "off" : "on",
  };
}

type Say = (key: string, values?: Record<string, string>) => string;

/** What is happening: lying flat, turning, turned and held, or stopped with the gyros full, and by what. */
function statusOf(say: Say, turn: Turn, plan: Course, now: Moment, clock: number | null, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (clock === null) return say("ready");
  const angle = n(now.angle_deg, 0);
  const min = n(clock / 60, 0);
  const over = clock >= 60 * turn.minutes;
  if (plan.full_s !== null && clock >= plan.full_s) {
    if (over) return say("full_holding", { min, angle });
    if (now.held_nms > 0) return say("full_pull", { min, angle });
    // Filled the other way: by the turning itself or, late in a long turn past upright, by gravity that pulls back.
    return say(-now.given_nms > now.turning_nms ? "full_back" : "full_turning", { min, angle });
  }
  if (!over) {
    const share = n((100 * Math.abs(now.held_nms)) / plan.capacity_nms, 0);
    return say("turning", { min, angle, tilt: n(Math.abs(now.tilt_deg), 0), share });
  }
  if (plan.full_s === null) return say("done", { min: n(turn.minutes, 0), angle });
  return say("holding", { angle, torque: n(Math.abs(plan.hold_nm), 0), min: n(plan.full_s / 60, 0) });
}

/** The widest numbers of the sentence that runs with the clock. */
function roomOf(turn: Turn, locale: string): Room {
  const n = (v: number) => formatNumber(v, 0, locale);
  return {
    at: "experiments.spacegyros.play.status",
    widest: { turning: { min: n(turn.minutes), angle: n(turn.angle_deg), tilt: n(90), share: n(100) } },
  };
}

/**
 * Four gyros turn a space station (`experiments.spacegyros`): a turn without thrusters and what its gyros hold meanwhile, from the browser
 * port (`simulate/spacegyros.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpacegyrosPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spacegyros as SpacegyrosRequest | undefined) ?? null;
  const [chosen, setTurn] = useState<Turn | null>(null);
  const turn = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="spacegyros"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spacegyros.at.station")}</p>
          <p>{t("experiments.spacegyros.at.task")}</p>
        </>
      }
      whatHappens={<SpacegyrosModel />}
      computed={<SpacegyrosComputed />}
      sweetSpot={<SpacegyrosTrick turn={start} />}
    >
      {defaults.isPending || !turn ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpacegyrosPlay turn={turn} onTurn={setTurn} />
      )}
    </ExhibitFrame>
  );
}

/** The page's turn, again and again, for the overview. */
export function SpacegyrosPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spacegyros as SpacegyrosRequest | undefined;
  return start ? <SpacegyrosPlay turn={start} preview paused={paused} /> : <PreviewPending />;
}

/** The turn's settings, what is happening and the figures, in the column beside the views. */
function SpacegyrosControls({
  turn,
  onTurn,
  plan,
  status,
}: {
  turn: Turn;
  onTurn: (next: Turn) => void;
  plan: Course;
  status: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spacegyros.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  // Fastest half-way through the turn.
  const fastest = moment(turn, 30 * turn.minutes).rate_deg_min;
  return (
    <>
      <SliderField
        label={p("minutes")}
        hint={p("minutes_hint")}
        unit="min"
        min={QUICKEST_MIN}
        max={SLOWEST_MIN}
        step={1}
        digits={0}
        value={turn.minutes}
        onChange={(v) => onTurn({ ...turn, minutes: Math.round(clamp(v, QUICKEST_MIN, SLOWEST_MIN)) })}
      />
      <SliderField
        label={p("angle_deg")}
        hint={p("angle_deg_hint")}
        unit="°"
        min={ANGLE_DEG.lowest}
        max={ANGLE_DEG.highest}
        step={5}
        digits={0}
        marks={[90]}
        value={turn.angle_deg}
        onChange={(v) => onTurn({ ...turn, angle_deg: Math.round(clamp(v, ANGLE_DEG.lowest, ANGLE_DEG.highest)) })}
      />
      <ToggleGroup
        label={p("gyros")}
        labelPlacement="above"
        size="sm"
        value={String(turn.gyros)}
        onChange={(v: string) => onTurn({ ...turn, gyros: Number(v) })}
        options={GYROS.map((count) => ({ value: String(count), label: String(count) }))}
      />
      <Switch
        label={p("pull")}
        description={p("pull_hint")}
        checked={turn.pull === "on"}
        onCheckedChange={(on: boolean) => onTurn({ ...turn, pull: on ? "on" : "off" })}
      />
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={roomOf(turn, locale)}>
        {status}
      </StatusLine>
      <Figures
        tiles={[
          tile("most", plan.most_nms, 0, "N·m·s"),
          tile("capacity", plan.capacity_nms, 0, "N·m·s"),
          tile("fastest", fastest, 1, p("deg_min")),
          tile("hold", plan.hold_nm, 1, "N·m"),
        ]}
      />
    </>
  );
}

function SpacegyrosPlay({
  turn,
  onTurn,
  preview = false,
  paused = false,
}: { turn: Turn; onTurn?: (next: Turn) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const plan = useMemo(() => course(turn), [turn]);
  const end = endOf(turn, plan);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * PACE;
    if (preview) {
      setClock(next >= end ? 0 : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** The turn from its start; for a reader who asked for reduced motion, straight to its end. */
  const begin = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) begin();
    else setRunning(next);
  };
  /** Any change to the turn: lying flat again. */
  const change = (next: Turn) => {
    setRunning(false);
    setClock(null);
    onTurn?.(next);
  };

  // A check case's "Set it up": its turn.
  useCheckSetting("spacegyros", (setting) => {
    if (preview || !onTurn) return false;
    change(setupFrom(turn, setting));
    return true;
  });

  const now = moment(turn, Math.min(clock ?? 0, end));
  const scene = <StationView turn={turn} now={now} capacity={plan.capacity_nms} />;
  if (preview || !onTurn) return scene;

  const p = (key: string) => t(`experiments.spacegyros.play.${key}`);
  const say: Say = (key, values) => t(`experiments.spacegyros.play.status.${key}`, values);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
          <RestartButton onClick={begin} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HeldChart turn={turn} plan={plan} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spacegyros.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpacegyrosControls
            turn={turn}
            onTurn={change}
            plan={plan}
            status={statusOf(say, turn, plan, now, clock, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
