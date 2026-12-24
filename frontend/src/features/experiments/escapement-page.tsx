import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EscapementRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EscapementComputed, EscapementModel, EscapementTrick } from "./escapement-sections";
import { SceneView, SwingChart, type Turn } from "./escapement-views";
import { CHECKS } from "./checks/escapement";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_PLACE_DEG,
  QUALITY,
  START_DEG,
  START_WEIGHT_KG,
  STEP_S,
  WEIGHT_KG,
  advance,
  figures,
  settleS,
  start,
  type Clock,
  type EscapementFigures,
  type State,
} from "./simulate/escapement";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the twin's clock runs: real time, a minute a second, ten minutes a second. */
const SPEEDS = [1, 60, 600] as const;
type Speed = (typeof SPEEDS)[number];
/** A frame's longest time; the turns the chart keeps at most; the shortest window it shows, s. */
const LONGEST_FRAME_S = 0.1;
const KEPT_TURNS = 600;
const LEAST_WINDOW_S = 600;
/** The Shortt clock's Q and Hoyng's working point's, marks on the Q's slider. */
const Q_MARKS = [2000, 10_000, 110_000];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** The clock a check case asks for, over the reader's. */
function clockFrom(current: Clock, setting: CheckSetting): Clock {
  const n = (key: "weight_kg" | "place_deg" | "q") => settingNumber(setting, key, current[key]);
  const kind = setting.kind === "anchor" || setting.kind === "deadbeat" ? setting.kind : current.kind;
  const hooked = setting.hooked === "on" ? true : setting.hooked === "off" ? false : current.hooked;
  return { weight_kg: n("weight_kg"), kind, place_deg: n("place_deg"), q: n("q"), hooked };
}

/** The pendulum as it is stepped: the state, the steps owed, the turns the chart keeps, the last swing, the last change. */
interface Sim {
  s: State;
  owed: number;
  turns: Turn[];
  last: number | null;
  from: Turn;
}

/** What a frame shows of it. */
type Frame = Omit<Sim, "owed">;

function fresh(): Sim {
  return { s: start(), owed: 0, turns: [[0, START_DEG]], last: null, from: [0, START_DEG] };
}

const frameOf = (m: Sim): Frame => ({ s: m.s, turns: [...m.turns], last: m.last, from: m.from });

/** Steps `m` on by `dt` seconds of the page at `speed`, keeping every turn, thinned to the chart's share. */
function stepSim(clock: Clock, m: Sim, dt: number, speed: number): void {
  m.owed += (Math.min(dt, LONGEST_FRAME_S) * speed) / STEP_S;
  const steps = Math.floor(m.owed);
  m.owed -= steps;
  for (let k = 0; k < steps; k++) {
    const [next, events] = advance(clock, m.s);
    m.s = next;
    for (const [time, kind, angle] of events) {
      if (kind !== "turn") continue;
      m.last = angle;
      m.turns.push([time, angle]);
    }
  }
  if (m.turns.length > KEPT_TURNS) m.turns = m.turns.filter((_, i) => i % 2 === 0 || i === m.turns.length - 1);
}

/**
 * The clock's escapement (`experiments.escapement`): a seconds pendulum kept
 * swinging by a falling weight through a deadbeat or an anchor, its swing
 * settling and its rate, from the browser port (`simulate/escapement.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function EscapementPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.escapement as EscapementRequest | undefined) ?? null;
  const [chosen, setClock] = useState<Clock | null>(null);
  const clock = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="escapement"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.escapement.at.movement")}</p>
          <p>{t("experiments.escapement.at.push")}</p>
          <p>{t("experiments.escapement.at.question")}</p>
        </>
      }
      whatHappens={<EscapementModel />}
      computed={<EscapementComputed />}
      sweetSpot={<EscapementTrick clock={clock} />}
    >
      {defaults.isPending || !clock ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EscapementPlay clock={clock} onClock={setClock} />
      )}
    </ExhibitFrame>
  );
}

/** The page's clock swinging and ticking in real time, for the overview. */
export function EscapementPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.escapement as EscapementRequest | undefined;
  return start ? <EscapementPlay clock={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: stopping, unhooked, settling or steady, and how the clock goes. */
function statusOf(s: Say, clock: Clock, frame: Frame, shown: EscapementFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (!clock.hooked) return s("free", { h: n(shown.decay_s / 3600, 2) });
  if (shown.stops || shown.amplitude_deg === null || shown.gain_s_day === null) {
    return s(clock.kind === "anchor" ? "stops_anchor" : "stops", { deg: n(shown.averaged_deg, 2) });
  }
  const now = frame.last ?? START_DEG;
  if (Math.abs(now - shown.amplitude_deg) > 0.01 * shown.amplitude_deg) {
    return s("settling", { now: n(now, 2), steady: n(shown.amplitude_deg, 2) });
  }
  const gain = shown.gain_s_day;
  return s(gain >= 0 ? "steady_gains" : "steady_loses", { deg: n(shown.amplitude_deg, 2), s: n(Math.abs(gain), 2) });
}

/** The escapement, the weight on or off and the speed, above the views. */
function EscapementChoices({
  clock,
  onClock,
  speed,
  onSpeed,
}: {
  clock: Clock;
  onClock: (next: Clock) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.escapement.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={clock.kind}
        onChange={(v: Clock["kind"]) => onClock({ ...clock, kind: v })}
        options={[
          { value: "deadbeat", label: p("kind_deadbeat") },
          { value: "anchor", label: p("kind_anchor") },
        ]}
      />
      <ToggleGroup
        label={p("hook")}
        labelPlacement="above"
        size="sm"
        value={clock.hooked ? "on" : "off"}
        onChange={(v: "on" | "off") => onClock({ ...clock, hooked: v === "on" })}
        options={[
          { value: "on", label: p("hooked") },
          { value: "off", label: p("unhooked") },
        ]}
      />
      <SpeedToggle
        speeds={SPEEDS}
        value={speed}
        onChange={onSpeed}
        labelOf={(v) => t(`experiments.escapement.play.speeds.${v}`)}
      />
    </div>
  );
}

/** The sliders, the status and the figures, in the column beside the views. */
function EscapementControls({
  clock,
  onClock,
  frame,
  shown,
}: {
  clock: Clock;
  onClock: (next: Clock) => void;
  frame: Frame;
  shown: EscapementFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.escapement.play.${key}`, o);
  const set = (next: Partial<Clock>) => onClock({ ...clock, ...next });
  const averaged = shown.averaged_escapement_s_day;
  return (
    <>
      <SliderField
        label={p("weight")}
        unit="kg"
        value={clock.weight_kg}
        min={WEIGHT_KG[0]}
        max={WEIGHT_KG[1]}
        step={0.01}
        digits={2}
        log
        marks={[START_WEIGHT_KG]}
        hint={p("weight_hint")}
        onChange={(v) => set({ weight_kg: clamp(v, WEIGHT_KG[0], WEIGHT_KG[1]) })}
      />
      <SliderField
        label={p("place")}
        unit="°"
        value={clock.place_deg}
        min={-MOST_PLACE_DEG}
        max={MOST_PLACE_DEG}
        step={0.1}
        digits={1}
        marks={[0]}
        disabled={clock.kind !== "deadbeat"}
        hint={p("place_hint")}
        onChange={(v) => set({ place_deg: clamp(v, -MOST_PLACE_DEG, MOST_PLACE_DEG) })}
      />
      <SliderField
        label={p("q")}
        unit=""
        value={clock.q}
        min={QUALITY[0]}
        max={QUALITY[1]}
        step={1}
        digits={0}
        log
        marks={Q_MARKS}
        hint={p("q_hint")}
        onChange={(v) => set({ q: clamp(v, QUALITY[0], QUALITY[1]) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), clock, frame, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "amplitude", label: p("amplitude_tile"), value: shown.amplitude_deg, digits: 2, unit: "°" },
          { key: "gain", label: p("gain_tile"), value: shown.gain_s_day, digits: 2, unit: "s", note: p("gain_note") },
          { key: "circular", label: p("circular_tile"), value: shown.circular_s_day, digits: 2, unit: "s" },
          {
            key: "escapement",
            label: p("escapement_tile"),
            value: shown.escapement_s_day,
            digits: 2,
            unit: "s",
            note: averaged === null ? undefined : p("escapement_note", { s: formatNumber(averaged, 2, locale) }),
          },
          { key: "heavier", label: p("heavier_tile"), value: shown.heavier_s_day, digits: 2, unit: "s" },
          { key: "power", label: p("power_tile"), value: shown.power_w * 1e6, digits: 1, unit: "µW" },
          { key: "beat", label: p("beat_tile"), value: shown.beat_j * 1e6, digits: 1, unit: "µJ" },
          {
            key: "decay",
            label: p("decay_tile"),
            value: shown.decay_s / 3600,
            digits: 2,
            unit: "h",
            note: p("decay_note", { n: formatNumber(shown.decay_swings, 0, locale) }),
          },
          {
            key: "settle",
            label: p("settle_tile"),
            value: shown.settle_s === null ? null : shown.settle_s / 3600,
            digits: 1,
            unit: "h",
          },
        ]}
      />
    </>
  );
}

function EscapementPlay({
  clock,
  onClock,
  preview = false,
  paused = false,
}: { clock: Clock; onClock?: (next: Clock) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const sim = useRef<Sim>(fresh());
  const [frame, setFrame] = useState<Frame>(() => frameOf(fresh()));
  // Two steady swings, stepped beat by beat: once per clock, not per frame.
  const { weight_kg, kind, place_deg, q, hooked } = clock;
  const shown = useMemo(
    () => figures({ weight_kg, kind, place_deg, q, hooked }),
    [weight_kg, kind, place_deg, q, hooked],
  );

  useFrameLoop(running, (dt) => {
    stepSim(clock, sim.current, dt, preview ? 1 : speed);
    setFrame(frameOf(sim.current));
  });

  /** Back to the hand's start: 5° out, at rest. */
  const restart = () => {
    sim.current = fresh();
    setFrame(frameOf(sim.current));
  };
  /** A change goes on from the swing as it is: the averaged line starts again there. */
  const change = (next: Clock) => {
    const m = sim.current;
    m.from = [m.s.t_s, m.last ?? toDeg(Math.abs(m.s.theta_rad))];
    setFrame(frameOf(m));
    onClock?.(next);
  };

  // A check case's "Set it up": its clock, started again by hand.
  useCheckSetting("escapement", (setting) => {
    if (preview || !onClock) return false;
    onClock(clockFrom(clock, setting));
    restart();
    setRunning(true);
    return true;
  });

  const scene = <SceneView clock={clock} s={frame.s} swingDeg={frame.last} />;
  if (preview || !onClock) return scene;

  const p = (key: string) => t(`experiments.escapement.play.${key}`);
  const settle = clock.hooked ? settleS(clock, (frame.from[1] * Math.PI) / 180) : null;
  const horizon = Math.max(LEAST_WINDOW_S, settle !== null ? 1.3 * settle : 2 * shown.decay_s);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <EscapementChoices clock={clock} onClock={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The movement sticks on a phone, the chart docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {scene}
              <SwingChart
                clock={clock}
                turns={frame.turns}
                from={frame.from}
                now={frame.s.t_s}
                horizonS={horizon}
                steadyDeg={clock.hooked ? shown.amplitude_deg : null}
              />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EscapementControls clock={clock} onClock={change} frame={frame} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
