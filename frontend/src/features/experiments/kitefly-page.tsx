import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KiteflyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kitefly";
import { ExhibitFrame } from "./exhibit-frame";
import { KiteflyComputed, KiteflyModel, KiteflyTrick } from "./kitefly-sections";
import { AngleChart, ForcesView, SkyView, type Spot } from "./kitefly-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  atRest,
  figures,
  letGo,
  LINE_M,
  MASS_KG,
  moment,
  REEL_M_S,
  STEP_S,
  TILT_DEG,
  WIND_M_S,
  type KiteflyFigures,
  type Moment,
  type Setup,
  type State,
} from "./simulate/kitefly";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The line the page opens with, and how steep it stands when the kite is let go. */
const LINE_START_M = 30;
const LET_GO_DEG = 15;
/** No frame moves the kite on by more than this, however long the last one took. */
const FRAME_S = 0.1;
/** The way it came: a point every so many metres, so many of them. */
const TRAIL = { apart_m: 0.6, most: 90 } as const;
/** Slower than this, in m/s, the kite counts as keeping its height. */
const STILL_M_S = 0.05;
/** This close to its angle at rest, in degrees, a kite that does not move is said to stay: one just let go hangs still too. */
const REST_DEG = 1;
/** The preview's round, in seconds: in, held, out, held. */
const ROUND = { reel_s: 5, held_s: 5 } as const;

type Reel = "in" | "hold" | "out";

/** A flight: where the kite is, the time not yet stepped, and the way it came, in metres from the hand. */
interface Flight {
  state: State;
  rest_s: number;
  clock_s: number;
  trail: Spot[];
}

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
const flightFrom = (state: State): Flight => ({ state, rest_s: 0, clock_s: 0, trail: [[state.x_m, state.y_m]] });

/** The flight `dt` seconds on. */
function flown(flight: Flight, setup: Setup, pace: number, dt: number): Flight {
  const due = flight.rest_s + Math.min(FRAME_S, dt);
  const steps = Math.floor(due / STEP_S);
  const state = advance(setup, flight.state, pace, steps);
  const [x, y] = flight.trail[flight.trail.length - 1];
  const moved = Math.hypot(state.x_m - x, state.y_m - y) >= TRAIL.apart_m;
  const trail = moved ? [...flight.trail, [state.x_m, state.y_m] as const].slice(-TRAIL.most) : flight.trail;
  return { state, rest_s: due - steps * STEP_S, clock_s: flight.clock_s + dt, trail };
}

/** What the hand does, and how fast the line grows: a full or an empty reel stops. */
function paceOf(reel: Reel, setup: Setup, state: State): number {
  if (reel === "in" && state.line_m > LINE_M[0]) return -setup.reel_m_s;
  if (reel === "out" && state.line_m < LINE_M[1]) return setup.reel_m_s;
  return 0;
}

/** The hand in the preview, by its clock. */
function previewReel(clock: number): Reel {
  const { reel_s, held_s } = ROUND;
  const t = clock % (2 * (reel_s + held_s));
  if (t < reel_s) return "in";
  return t >= reel_s + held_s && t < 2 * reel_s + held_s ? "out" : "hold";
}

/**
 * A kite on its line (`experiments.kitefly`): the reader pulls the line in or lets it out and changes wind, tilt and weight while the
 * kite flies, from the browser port (`simulate/kitefly.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function KiteflyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kitefly as KiteflyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="kitefly"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kitefly.at.meadow")}</p>
          <p>{t("experiments.kitefly.at.you")}</p>
        </>
      }
      whatHappens={<KiteflyModel />}
      computed={<KiteflyComputed />}
      sweetSpot={<KiteflyTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KiteflyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The line pulled in and let out again and again, for the overview. */
export function KiteflyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kitefly as KiteflyRequest | undefined;
  return start ? <KiteflyPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/**
 * Which of the status lines holds: from how the kite moves, what the hand does and how much more wind the kite feels than blows. The
 * lines that name the felt wind as the cause stand only while it is so: a kite that falls in a weak wind feels more of it, not less.
 */
function statusKey(shown: KiteflyFigures, state: State, now: Moment, pace: number, wind: number): string {
  const extra = now.felt_m_s - wind;
  const hand = pace < 0 ? "_in" : pace > 0 ? "_out" : "";
  if (state.vy_m_s > STILL_M_S) return pace < 0 && extra < STILL_M_S ? "rises" : `rises${hand}`;
  if (state.y_m <= 0) return shown.flies ? "lifts" : "lies";
  if (state.vy_m_s < -STILL_M_S) return pace > 0 && extra > -STILL_M_S ? "sinks" : `sinks${hand}`;
  const still = Math.abs(state.vx_m_s) < STILL_M_S && Math.abs(now.angle_deg - shown.angle_deg) < REST_DEG;
  return pace === 0 && shown.flies && still ? "rests" : "level";
}

/** The kite's numbers now, and the two that hold for this kite in any wind. */
function KiteflyTiles({ shown, state, now }: { shown: KiteflyFigures; state: State; now: Moment }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kitefly.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "angle", label: p("angle_tile"), value: now.angle_deg, digits: 0, unit: "°" },
        { key: "height", label: p("height_tile"), value: state.y_m, digits: 1, unit: "m" },
        { key: "line", label: p("line_tile"), value: state.line_m, digits: 1, unit: "m" },
        { key: "felt", label: p("felt_tile"), value: now.felt_m_s, digits: 1, unit: "m/s" },
        { key: "least", label: p("least_tile"), value: shown.least_wind_m_s, digits: 1, unit: "m/s" },
        { key: "limit", label: p("limit_tile"), value: shown.limit_deg, digits: 0, unit: "°" },
      ]}
    />
  );
}

/** The wind, the kite and the hand's pace. */
function KiteflyControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kitefly.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={setup.wind_m_s}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.1}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onSetup({ ...setup, wind_m_s: clamp(v, WIND_M_S) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onSetup({ ...setup, tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={1000 * setup.mass_kg}
        min={1000 * MASS_KG[0]}
        max={1000 * MASS_KG[1]}
        step={10}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onSetup({ ...setup, mass_kg: clamp(v / 1000, MASS_KG) })}
      />
      <SliderField
        label={p("pace")}
        unit="m/s"
        value={setup.reel_m_s}
        min={REEL_M_S[0]}
        max={REEL_M_S[1]}
        step={0.1}
        digits={1}
        hint={p("pace_hint")}
        onChange={(v) => onSetup({ ...setup, reel_m_s: clamp(v, REEL_M_S) })}
      />
    </>
  );
}

/** What the hand does with the line. */
function ReelChoice({ reel, onReel }: { reel: Reel; onReel: (next: Reel) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kitefly.play.${key}`);
  return (
    <ToggleGroup
      label={p("reel")}
      labelPlacement="above"
      size="sm"
      value={reel}
      onChange={onReel}
      options={[
        { value: "in", label: p("reel_in") },
        { value: "hold", label: p("reel_hold") },
        { value: "out", label: p("reel_out") },
      ]}
    />
  );
}

function KiteflyPlay({ start, preview = false, paused = false }: { start: KiteflyRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [hand, setHand] = useState<Reel>("hold");
  const [flight, setFlight] = useState<Flight>(() =>
    // Without motion the page opens on the kite where it stays.
    flightFrom(preview || !startsRunning() ? atRest(start, LINE_START_M) : letGo(LINE_START_M, LET_GO_DEG)),
  );
  const { state } = flight;
  const reel = preview ? previewReel(flight.clock_s) : hand;
  const pace = paceOf(reel, setup, state);
  const shown = useMemo(() => figures(setup), [setup]);
  const now = moment(setup, state, pace);

  useFrameLoop(running, (dt) => {
    const next = flown(flight, setup, pace, dt);
    setFlight(next);
    // The reel's end: the hand holds on.
    if (!preview && hand !== "hold" && paceOf(hand, setup, next.state) === 0) setHand("hold");
  });

  /** Another wind or kite: in flight it goes on from where it is, paused it stands where it would come to rest. */
  const change = (next: Setup) => {
    setSetup(next);
    if (!running) setFlight(flightFrom(atRest(next, state.line_m)));
  };
  const pull = (next: Reel) => {
    setHand(next);
    if (next !== "hold") setRunning(true);
  };
  const again = () => {
    setHand("hold");
    setFlight(flightFrom(letGo(LINE_START_M, LET_GO_DEG)));
  };

  useCheckSetting("kitefly", (setting) => {
    if (preview) return false;
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    const next = {
      wind_m_s: n("wind_m_s"),
      tilt_deg: n("tilt_deg"),
      mass_kg: n("mass_kg"),
      reel_m_s: n("reel_m_s"),
    };
    setSetup(next);
    setHand("hold");
    setFlight(flightFrom(atRest(next, LINE_START_M)));
    return true;
  });

  const scene = <SkyView setup={setup} state={state} now={now} trail={flight.trail} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.kitefly.${key}`, values);
  const values = {
    angle: formatNumber(now.angle_deg, 0, locale),
    height: formatNumber(state.y_m, 0, locale),
    pull: formatNumber(now.pull_n, 1, locale),
    least: formatNumber(shown.least_wind_m_s, 1, locale),
  };
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started onRunningChange={setRunning} />
          <RestartButton labels={{ restart: p("play.again") }} onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ReelChoice reel={hand} onReel={pull} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForcesView now={now} weight={shown.weight_n} />
            <figcaption className="text-center text-caption text-muted">{p("forces.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <AngleChart name={p("view_chart")} kites={[{ setup }]} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`play.status.${statusKey(shown, state, now, pace, setup.wind_m_s)}`, values)}
          </p>
          <KiteflyControls setup={setup} onSetup={change} />
          <KiteflyTiles shown={shown} state={state} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
