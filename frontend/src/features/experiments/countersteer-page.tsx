import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CountersteerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CountersteerComputed, CountersteerModel, CountersteerTrick } from "./countersteer-sections";
import { CHART_S, MOST_PUSH, RideChart, RideView } from "./countersteer-views";
import { CHECKS } from "./checks/countersteer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  forcedStart,
  LEAN_END_DEG,
  MACHINES,
  PUSH_S,
  sample,
  step,
  UPRIGHT,
  type MachineName,
  type Push,
  type Sample,
  type Setup,
  type State,
} from "./simulate/countersteer";
import { STEP_S } from "./simulate/numerics";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES: readonly MachineName[] = ["motorbike", "bicycle"];
/** Each machine as its source rides it: the speed and the push the toggle goes back to. */
const AS_READ: Record<MachineName, Omit<Setup, "machine">> = {
  motorbike: { speed_m_s: 20, push_n_m: 12.7 },
  bicycle: { speed_m_s: 7, push_n_m: 0.44 },
};
const LEAST_PUSH: Record<MachineName, number> = { motorbike: 1, bicycle: 0.05 };

/** Real time and slower: the bars turn back within half a second. */
const SPEEDS = [1, 0.25, 0.1] as const;
type Speed = (typeof SPEEDS)[number];

/** A moment is kept for the chart every so many steps of a millisecond. */
const KEPT_EVERY = 20;
/** The preview: a push to the left, one to the right to stand up again, and from the start, s; it opens in the lean. */
const PREVIEW = { opens: 1.4, back: 3, again: 6 } as const;

/** Under this lean, in degrees, the machine is called upright; past this radius, m, the bars are called straight. */
const UPRIGHT_DEG = 0.5;
const STRAIGHT_M = 2000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The ride: how many steps it is old, its state, the hands' pushes, and the moments the chart shows. */
interface Ride {
  steps: number;
  owed: number;
  y: State;
  pushes: Push[];
  forced: boolean;
  trail: Sample[];
}

const started = (setup: Setup, y: State, pushes: Push[], forced: boolean): Ride => ({
  steps: 0,
  owed: 0,
  y,
  pushes,
  forced,
  trail: [sample(setup, pushes, 0, y)],
});
const upright = (setup: Setup) => started(setup, UPRIGHT, [], false);
const forcedRight = (setup: Setup) => started(setup, forcedStart(setup), [], true);
const nowOf = (r: Ride) => r.trail[r.trail.length - 1];
const ended = (r: Ride) => Math.abs(nowOf(r).lean_deg) >= LEAN_END_DEG;

/** The ride `steps` steps on, or to its end at 30 degrees; the trail's last moment is always the ride's own. */
function ridden(setup: Setup, r: Ride, steps: number): Ride {
  let { y, steps: at } = r;
  let last = nowOf(r);
  // The last moment stays only if it is one of those kept.
  const trail = at % KEPT_EVERY === 0 ? [...r.trail] : r.trail.slice(0, -1);
  for (let i = 0; i < steps && Math.abs(last.lean_deg) < LEAN_END_DEG; i++) {
    y = step(setup, r.pushes, r.forced, at * STEP_S, y);
    at += 1;
    last = sample(setup, r.pushes, at * STEP_S, y);
    if (at % KEPT_EVERY === 0) trail.push(last);
  }
  if (trail[trail.length - 1] !== last) trail.push(last);
  const from = last.t_s - CHART_S;
  return {
    ...r,
    steps: at,
    y,
    pushes: r.pushes.filter(([since]) => last.t_s - since < PUSH_S),
    trail: trail.filter((s) => s.t_s >= from),
  };
}

/** A push on the bars, to the right if positive; a ride that is over, or whose bars were forced, starts anew. */
function pushedRide(setup: Setup, r: Ride, push: number): Ride {
  if (ended(r) || r.forced) return started(setup, UPRIGHT, [[0, push]], false);
  return { ...r, pushes: [...r.pushes, [r.steps * STEP_S, push]] };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const machine = setting.machine === "bicycle" ? "bicycle" : "motorbike";
  return {
    machine,
    speed_m_s: settingNumber(setting, "speed_m_s", current.speed_m_s),
    push_n_m: settingNumber(setting, "push_n_m", current.push_n_m),
  };
}

/**
 * Countersteering (`experiments.countersteer`): a motorbike or a bicycle rolling straight ahead, its bars pushed to
 * one side by the reader and the lean and the bend that follow to the other, stepped frame by frame by the browser
 * port (`simulate/countersteer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CountersteerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.countersteer as CountersteerRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="countersteer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.countersteer.at.ride")}</p>
          <p>{t("experiments.countersteer.at.play")}</p>
        </>
      }
      whatHappens={<CountersteerModel />}
      computed={<CountersteerComputed />}
      sweetSpot={<CountersteerTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CountersteerPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The motorbike pushed to the left, leaning right, and set up again, for the overview. */
export function CountersteerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.countersteer as CountersteerRequest | undefined;
  return start ? <CountersteerPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The ride and its clock, stepped by the frame loop; the preview pushes by itself. */
function useRide(setup: Setup, running: boolean, clock: number, preview: boolean) {
  const [first] = useState(() =>
    preview
      ? ridden(setup, pushedRide(setup, upright(setup), -setup.push_n_m), PREVIEW.opens / STEP_S)
      : upright(setup),
  );
  const ride = useRef<Ride>(first);
  const [shown, setShown] = useState<Ride>(first);
  const set = (next: Ride) => {
    ride.current = next;
    setShown(next);
  };
  useFrameLoop(running, (dt) => {
    let r = ride.current;
    if (ended(r)) return;
    const owed = r.owed + (dt * clock) / STEP_S;
    const steps = Math.floor(owed);
    const before = r.steps * STEP_S;
    r = { ...ridden(setup, r, steps), owed: owed - steps };
    const now = r.steps * STEP_S;
    if (preview && before < PREVIEW.back && now >= PREVIEW.back) r = pushedRide(setup, r, setup.push_n_m);
    if (preview && now >= PREVIEW.again) r = pushedRide(setup, upright(setup), -setup.push_n_m);
    set(r);
  });
  return { shown, set, latest: () => ride.current };
}

/** What the reader is told: which way the bars stand and which way the machine leans. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, setup: Setup, r: Ride, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.countersteer.play.status.${key}`, o);
  const now = nowOf(r);
  const side = now.lean_deg > 0 ? "right" : "left";
  if (r.forced) {
    return ended(r) ? s("fallen", { s: formatNumber(now.t_s, 2, locale) }) : s("falling");
  }
  if (ended(r)) return s("limit");
  if (Math.abs(now.lean_deg) < UPRIGHT_DEG) {
    if (now.torque_n_m === 0) return s("ready");
    return s(now.torque_n_m > 0 ? "pushed_right" : "pushed_left");
  }
  const turn = Math.tan((now.steer_deg * Math.PI) / 180);
  const radius = Math.abs(MACHINES[setup.machine].wheelbase_m / turn);
  if (now.lean_deg * now.steer_deg <= 0 || radius > STRAIGHT_M) return s(`leans_${side}`);
  return s(`bend_${side}`, {
    m: formatNumber(radius < 100 ? Math.round(radius) : 10 * Math.round(radius / 10), 0, locale),
  });
}

/** The machine, and the button that forces its bars, above the views. */
function CountersteerChoices({
  setup,
  onMachine,
  onForce,
}: {
  setup: Setup;
  onMachine: (machine: MachineName) => void;
  onForce: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.countersteer.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("machine")}
        labelPlacement="above"
        size="sm"
        value={setup.machine}
        onChange={(v: string) => onMachine(v === "bicycle" ? "bicycle" : "motorbike")}
        options={NAMES.map((name) => ({ value: name, label: p(`machines.${name}`) }))}
      />
      <Button variant="secondary" size="sm" onClick={onForce}>
        {p("force")}
      </Button>
    </div>
  );
}

/** The sliders and the clock's speed, beside the views. */
function CountersteerSliders({
  setup,
  onSetup,
  clock,
  onClock,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  clock: Speed;
  onClock: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.countersteer.play.${key}`, o);
  const { machine } = setup;
  const { slowest_m_s: slowest, fastest_m_s: fastest } = MACHINES[machine];
  const fine = machine === "bicycle";
  return (
    <>
      <SliderField
        label={p("push")}
        unit="N·m"
        value={setup.push_n_m}
        min={LEAST_PUSH[machine]}
        max={MOST_PUSH[machine]}
        step={fine ? 0.01 : 0.1}
        digits={fine ? 2 : 1}
        marks={[AS_READ[machine].push_n_m]}
        hint={p("push_hint")}
        onChange={(v) => onSetup({ ...setup, push_n_m: clamp(v, LEAST_PUSH[machine], MOST_PUSH[machine]) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={slowest}
        max={fastest}
        step={0.1}
        digits={1}
        marks={[AS_READ[machine].speed_m_s]}
        hint={p("speed_hint", { kmh: formatNumber(setup.speed_m_s * 3.6, 0, locale) })}
        onChange={(v) => onSetup({ ...setup, speed_m_s: clamp(v, slowest, fastest) })}
      />
      <SpeedToggle speeds={SPEEDS} value={clock} onChange={onClock} />
    </>
  );
}

/** What the page's bend asks for, what one push does, and how fast the forced bars end. */
function CountersteerTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(setup), [setup]);
  const f = (key: string, o?: Record<string, string>) => t(`experiments.countersteer.figures.${key}`, o);
  const fine = setup.machine === "bicycle";
  const bend = { m: formatNumber(shown.bend_m, 0, locale) };
  return (
    <Figures
      tiles={[
        { key: "first", label: f("first"), value: shown.first_steer_deg, digits: 2, unit: "°" },
        { key: "back", label: f("back"), value: shown.back_s, digits: 2, unit: "s" },
        { key: "aside", label: f("aside"), value: shown.aside_cm, digits: 1, unit: "cm" },
        {
          key: "most",
          label: f("most"),
          value: shown.most_lean_deg >= LEAN_END_DEG ? null : shown.most_lean_deg,
          digits: 1,
          unit: "°",
          note: shown.most_lean_deg >= LEAN_END_DEG ? f("past") : undefined,
        },
        { key: "bend_lean", label: f("bend_lean", bend), value: shown.bend_lean_deg, digits: 1, unit: "°" },
        { key: "bend_bars", label: f("bend_bars", bend), value: shown.bend_steer_deg, digits: 2, unit: "°" },
        { key: "hold", label: f("hold", bend), value: shown.hold_n_m, digits: fine ? 3 : 2, unit: "N·m" },
        { key: "fall", label: f("fall"), value: shown.fall_s, digits: 2, unit: "s" },
        { key: "spin", label: f("spin"), value: 100 * shown.spin_share, digits: 1, unit: "%" },
      ]}
    />
  );
}

function CountersteerPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Nothing happens before the first push, which starts the clock.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<Speed>(1);
  const ride = useRide(setup, running, preview ? 1 : clock, preview);

  /** Puts a ride on and lets it run. */
  const go = (next: Ride) => {
    ride.set(next);
    setRunning(true);
  };

  // A check case's "Set it up": its machine, speed and push, and the hands doing what the case has them do.
  useCheckSetting("countersteer", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    onSetup(next);
    go(setting.hands === "force" ? forcedRight(next) : pushedRide(next, upright(next), -next.push_n_m));
    return true;
  });

  const view = <RideView machine={setup.machine} now={nowOf(ride.shown)} />;
  if (preview || !onSetup) return view;

  const p = (key: string) => t(`experiments.countersteer.play.${key}`);
  const push = (torque: number) => go(pushedRide(setup, ride.latest(), torque));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => push(-setup.push_n_m)}>
            {p("push_left")}
          </Button>
          <Button size="sm" onClick={() => push(setup.push_n_m)}>
            {p("push_right")}
          </Button>
          <RestartButton labels={{ restart: p("upright") }} onClick={() => ride.set(upright(setup))} />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <CountersteerChoices
            setup={setup}
            onMachine={(machine) => {
              const next = { machine, ...AS_READ[machine] };
              onSetup(next);
              ride.set(upright(next));
            }}
            onForce={() => go(forcedRight(setup))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RideChart machine={setup.machine} trail={ride.shown.trail} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.countersteer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CountersteerSliders setup={setup} onSetup={onSetup} clock={clock} onClock={setClock} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, ride.shown, locale)}
          </p>
          <CountersteerTiles setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
