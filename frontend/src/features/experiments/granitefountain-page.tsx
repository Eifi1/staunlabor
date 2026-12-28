import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GranitefountainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/granitefountain";
import { ExhibitFrame } from "./exhibit-frame";
import { GranitefountainComputed, GranitefountainModel, GranitefountainTrick } from "./granitefountain-sections";
import { BallView, FilmChart, rpm } from "./granitefountain-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  DIAMETER_M,
  figures,
  FLOW_L_MIN,
  PUSH_N,
  PUSH_S,
  WATCH_S,
  type Axis,
  type Fountain,
  type FountainFigures,
} from "./simulate/granitefountain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The pump's slider begins at a trickle: "Pump off" is a button. */
const FLOW = [5, FLOW_L_MIN[1]] as const;
/** How fast the clock runs once the hand has let go: real time, ten times and a minute a second. The push itself is in real time. */
const SPEEDS = [1, 10, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The drawn ball turns by this at most, rad a second on the screen: a faster one would only flicker. */
const DRAWN_TURN = Math.PI;
/** A hand no longer follows a surface that runs faster than this, m/s. */
const HAND_M_S = 2;
/** The preview: its clock, times real time, and after how long it begins again, s. */
const PREVIEW = { speed: 4, loop_s: 40 } as const;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.granitefountain.play.status",
  widest: { pushing: { rpm: "00.00" }, running: { min: "00.0", rpm: "00.00" } },
};

/** The ball's turning on the page's clock: how fast, how far the drawn one has come, what is left of the push, how long ago it ended. */
interface Course {
  omega: number;
  angle: number;
  push: number;
  free: number;
}
const AT_REST: Course = { omega: 0, angle: 0, push: 0, free: 0 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The course `dt` seconds of the screen on, at `speed` once the hand has let go. */
function advanced(ball: Fountain, now: Course, dt: number, speed: number): Course {
  const rate = now.push > 0 ? 1 : speed;
  const omega = course(ball, now.omega, now.push, dt * rate);
  return {
    omega,
    angle: now.angle + Math.min(omega * rate, DRAWN_TURN) * dt,
    push: Math.max(0, now.push - dt * rate),
    free: now.push > 0 ? 0 : Math.min(WATCH_S, now.free + dt * rate),
  };
}

/** The fountain a check case asks for, over the reader's. */
function setupFrom(current: Fountain, setting: CheckSetting): Fountain {
  const n = (key: "diameter_m" | "flow_l_min" | "push_n") => settingNumber(setting, key, current[key]);
  return {
    diameter_m: n("diameter_m"),
    flow_l_min: n("flow_l_min"),
    push_n: n("push_n"),
    axis: setting.axis === "upright" ? "upright" : "level",
  };
}

/**
 * A ton of stone on water (`experiments.granitefountain`): a granite ball on a film of water, the pump that keeps it up and the hand that
 * turns it, from the browser port (`simulate/granitefountain.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function GranitefountainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.granitefountain as GranitefountainRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="granitefountain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.granitefountain.at.ball")}</p>
          <p>{t("experiments.granitefountain.at.page")}</p>
        </>
      }
      whatHappens={<GranitefountainModel />}
      computed={<GranitefountainComputed />}
      sweetSpot={<GranitefountainTrick ball={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GranitefountainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ball pushed and turning on, again and again, for the overview. */
export function GranitefountainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.granitefountain as GranitefountainRequest | undefined;
  return start ? <GranitefountainPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits the ball just now. */
function phaseOf(ball: Fountain, shown: FountainFigures, now: Course): string {
  if (shown.film_m === null) return "dry";
  if (now.push > 0) return "pushing";
  if (now.omega > 0) return "running";
  return ball.flow_l_min > shown.most_flow_l_min ? "flooded" : "floating";
}

function useStatus(ball: Fountain, shown: FountainFigures, now: Course): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const words: Record<string, string> = {
    push: n(ball.push_n, 0),
    friction: n(shown.friction_n / 1000, 1),
    film: n((shown.film_m ?? 0) * 1000, 2),
    estimate: n((shown.estimate_m ?? 0) * 1000, 2),
    most: n(shown.most_flow_l_min, 0),
    bar: n(shown.mean_pa / 1e5, 2),
    rpm: n(rpm(now.omega), 2),
    min: n(now.free / 60, 1),
  };
  return t(`experiments.granitefountain.play.status.${phaseOf(ball, shown, now)}`, words);
}

/** The ball, the pump and the hand, a slider each. */
const SLIDERS = [
  { key: "diameter_m", unit: "m", range: DIAMETER_M, step: 0.05, digits: 2, mark: 1 },
  { key: "flow_l_min", unit: "L/min", range: FLOW, step: 5, digits: 0, mark: 90 },
  { key: "push_n", unit: "N", range: PUSH_N, step: 5, digits: 0, mark: 50 },
] as const;

function Controls({ ball, onChange }: { ball: Fountain; onChange: (next: Partial<Fountain>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.granitefountain.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("axis")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={ball.axis}
        onChange={(v: string) => onChange({ axis: v as Axis })}
        options={(["level", "upright"] as const).map((axis) => ({ value: axis, label: p(`axis_${axis}`) }))}
      />
      {SLIDERS.map(({ key, unit, range, step, digits, mark }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          value={ball[key]}
          min={range[0]}
          max={range[1]}
          step={step}
          digits={digits}
          marks={[mark]}
          onChange={(v) => onChange({ [key]: clamp(v, range) })}
        />
      ))}
    </>
  );
}

function BallTiles({ shown }: { shown: FountainFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.granitefountain.play.${key}`);
  const wet = shown.film_m !== null;
  const tile = (key: string, value: number | null, digits: number, unit: string): Tile => ({
    key,
    label: w(`tiles.${key}`),
    value,
    digits,
    ...(value === null ? { note: w("pump_stopped") } : { unit }),
  });
  /** What only the pump's water gives. */
  const by = (value: number | null) => (wet ? value : null);
  return (
    <Figures
      tiles={[
        tile("mass", shown.mass_kg / 1000, 2, "t"),
        tile("buoyancy", 100 * shown.buoyancy_share, 1, "%"),
        tile("mean", by(shown.mean_pa / 1e5), 2, "bar"),
        tile("film", shown.film_m && shown.film_m * 1000, 2, "mm"),
        tile("estimate", shown.estimate_m && shown.estimate_m * 1000, 2, "mm"),
        tile("pushed", by(rpm(shown.pushed_rad_s)), 2, w("rpm_unit")),
        tile("hold", by(shown.hold_n), 2, "N"),
        tile("tau", shown.tau_s && shown.tau_s / 60, 1, "min"),
      ]}
    />
  );
}

function GranitefountainPlay({
  start,
  preview = false,
  paused = false,
}: { start: GranitefountainRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [ball, setBall] = useState<Fountain>(start);
  const [pump, setPump] = useState(true);
  const [speed, setSpeed] = useState<Speed>(10);
  const [now, setNow] = useState<Course>(preview ? { ...AT_REST, push: PUSH_S } : AT_REST);
  const acting = { ...ball, flow_l_min: pump ? ball.flow_l_min : 0 };
  const shown = figures(acting);
  const status = useStatus(acting, shown, now);

  useFrameLoop(running, (dt) => {
    const next = advanced(acting, now, dt, preview ? PREVIEW.speed : speed);
    if (preview) {
      setNow(next.free > PREVIEW.loop_s ? { ...AT_REST, angle: next.angle, push: PUSH_S } : next);
      return;
    }
    setNow(next);
    // Watched to the end; or on stone, where nothing moves once the hand is off.
    if (next.free >= WATCH_S || (!pump && next.push === 0)) setRunning(false);
  });

  const push = () => {
    setNow({ ...now, push: PUSH_S, free: 0 });
    setRunning(true);
  };
  /** At rest, and at the end, the run is a push. */
  const run = (on: boolean) => {
    if (on && now.push === 0 && (now.omega === 0 || now.free >= WATCH_S)) push();
    else setRunning(on);
  };
  /** Sets the ball down, or lifts it: either way it stands. */
  const switchPump = (on: boolean) => {
    setPump(on);
    setNow({ ...AT_REST, angle: now.angle });
    setRunning(false);
  };
  const change = (next: Partial<Fountain>) => {
    setBall({ ...ball, ...next });
    // Another axis is another turning: the ball stands until the next push. A pump that is set is a pump that runs.
    if (next.axis || (next.flow_l_min && !pump)) switchPump(next.axis ? pump : true);
  };

  // A check case's "Set it up": its ball at rest; the turning's is pushed by the reader.
  useCheckSetting("granitefountain", (setting) => {
    if (preview) return false;
    setBall(setupFrom(ball, setting));
    switchPump(true);
    return true;
  });

  const scene = <BallView ball={acting} shown={shown} motion={{ ...now, pushing: now.push > 0 }} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.granitefountain.play.${key}`);
  const tooFast = (now.omega * ball.diameter_m) / 2 > HAND_M_S;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={now.push > 0 || now.omega > 0} onRunningChange={run} />
          <RestartButton onClick={() => switchPump(true)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={push} disabled={now.push > 0 || tooFast}>
            {p("push")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => switchPump(!pump)}>
            {pump ? p("pump_off") : p("pump_on")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <FilmChart ball={acting} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls ball={ball} onChange={change} />
          <BallTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
