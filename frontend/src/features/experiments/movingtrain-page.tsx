import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MovingtrainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/movingtrain";
import { ExhibitFrame } from "./exhibit-frame";
import { MovingtrainComputed, MovingtrainModel, MovingtrainTrick } from "./movingtrain-sections";
import { AT_FOOT_M, CarView, PlatformView } from "./movingtrain-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, moment, RIDES, type DropFigures, type Ride, type Setup } from "./simulate/movingtrain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders, in the order they stand in: the change of speed counts only where the train changes it. */
const SLIDERS = [
  { key: "speed_km_h", unit: "km/h", min: 0, max: 300, step: 5, digits: 0 },
  { key: "change_m_s2", unit: "m/s²", min: 0.2, max: 3, step: 0.05, digits: 2 },
  { key: "height_m", unit: "m", min: 0.5, max: 2, step: 0.05, digits: 2 },
] as const;

/** Half a second is too short to look at: the page's clock runs so many times slower. */
const SLOWER = 8;
/** The preview rests at the landing before the next ball falls, s of its own time. */
const PREVIEW_REST_S = 1.5;

/** The widest numbers of the sentences that run with the fall. */
const ROOM: Room = {
  at: "experiments.movingtrain.play.status",
  widest: { below: { time: "0.00" }, ahead: { time: "0.00", way: "00.0" }, behind: { time: "0.00", way: "00.0" } },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The train a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: "speed_km_h" | "change_m_s2" | "height_m") => settingNumber(setting, key, s[key]);
  return {
    speed_km_h: n("speed_km_h"),
    ride: RIDES.find((ride) => ride === setting.ride) ?? s.ride,
    change_m_s2: n("change_m_s2"),
    height_m: n("height_m"),
  };
}

/** Which sentence says where the ball is, seen from inside. */
function stateOf(ahead_m: number, t: number, fall_s: number) {
  if (t === 0) return "ready";
  const where = Math.abs(ahead_m) < AT_FOOT_M ? "below" : ahead_m > 0 ? "ahead" : "behind";
  return t < fall_s ? where : `landed_${where}`;
}

/**
 * The ball in the moving train (`experiments.movingtrain`): a ball let go in a car, seen from inside and from the platform, from the browser port
 * (`simulate/movingtrain.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MovingtrainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.movingtrain as MovingtrainRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="movingtrain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.movingtrain.at.car")}</p>
          <p>{t("experiments.movingtrain.at.watch")}</p>
        </>
      }
      whatHappens={<MovingtrainModel />}
      computed={<MovingtrainComputed />}
      sweetSpot={<MovingtrainTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MovingtrainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Ball after ball, seen from the platform, for the overview. */
export function MovingtrainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.movingtrain as MovingtrainRequest | undefined;
  return start ? <MovingtrainLoop start={start} paused={paused} /> : <PreviewPending />;
}

function MovingtrainLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  const end = figures(start).fall_s + PREVIEW_REST_S / SLOWER;
  useFrameLoop(running, (dt) => setTime((was) => (was >= end ? 0 : was + dt / SLOWER)));
  return <PlatformView setup={start} t={time} />;
}

/** What the train does, and the sliders. */
function TrainControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.movingtrain.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("ride")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.ride}
        onChange={(ride: Ride) => onSetup({ ...setup, ride })}
        options={RIDES.map((ride) => ({ value: ride, label: p(`rides.${ride}`) }))}
      />
      {SLIDERS.map(({ key, unit, min, max, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          value={setup[key]}
          min={min}
          max={max}
          step={step}
          digits={digits}
          disabled={key === "change_m_s2" && setup.ride === "steady"}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, min, max) })}
        />
      ))}
    </>
  );
}

/** The whole fall's numbers. */
function TrainTiles({ shown }: { shown: DropFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.movingtrain.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("fall", shown.fall_s, 2, "s"),
        tile("train", shown.train_m, 2, "m"),
        tile("ball", shown.ball_m, 2, "m"),
        tile("ahead", 100 * shown.ahead_m, 1, "cm"),
        tile("end", shown.end_km_h, 1, "km/h"),
      ]}
    />
  );
}

function MovingtrainPlay({ start }: { start: MovingtrainRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The gripper waits for the reader: where the ball will land is the question.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const shown = figures(setup);
  const end = shown.fall_s;
  // A lower gripper may end the fall earlier than where the clock stands.
  const time = Math.min(clock, end);
  const now = moment(setup, time);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, time + dt / SLOWER);
    setClock(next);
    if (next >= end) setRunning(false);
  });

  /** On from here, or from the gripper again once the ball is down. */
  const run = (next: boolean) => {
    if (next && time >= end) setClock(0);
    setRunning(next);
  };

  // A check case's "Set it up": its train, the ball let go anew.
  useCheckSetting("movingtrain", (setting) => {
    setSetup(setupFrom(setup, setting));
    setClock(0);
    setRunning(true);
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.movingtrain.play.${key}`, o);
  const status = p(`status.${stateOf(now.ahead_m, time, end)}`, {
    time: formatNumber(time, 2, locale),
    way: formatNumber(100 * Math.abs(now.ahead_m), 1, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={time > 0 && time < end} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CarView setup={setup} t={time} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slower: String(SLOWER) })}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <PlatformView setup={setup} t={time} />
            <figcaption className="text-center text-caption text-muted">{p("caption_platform")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <TrainControls setup={setup} onSetup={setSetup} />
          <TrainTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
