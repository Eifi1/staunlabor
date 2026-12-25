import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MoonlandingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moonlanding";
import { ExhibitFrame } from "./exhibit-frame";
import { filmOf, flightAt } from "./moonlanding-film";
import { MoonlandingComputed, MoonlandingModel, MoonlandingTrick } from "./moonlanding-sections";
import { BrakeChart, DescentView } from "./moonlanding-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FASTEST_M_S,
  HIGHEST_M,
  LEAST_KG,
  LONGEST_STEP_S,
  LOWEST_M,
  MOON_G,
  MOST_KG,
  SLOWEST_M_S,
  STRONGEST_KN,
  WEAKEST_KN,
  begin,
  fly,
  gentlestM,
  hoverKgS,
  landing,
  laterM,
  latestM,
  moment,
  planned,
  step,
  type Engine,
  type Lander,
  type State,
} from "./simulate/moonlanding";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Pilot = "plan" | "hand";
type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader sets: the lander, where the plan lights the engine, and who flies. */
interface Setup {
  lander: Lander;
  ignition_m: number;
  pilot: Pilot;
}

/** The flight by hand: where it is, whether the engine is on, and the way so far, a point every tenth of a second. */
interface Hand {
  state: State;
  on: boolean;
  way: State[];
}

/** A moment of either flight, as the drawings and the words take it. */
interface Shown {
  now: State;
  engine: Engine;
  way: State[];
  rate: number;
  over: boolean;
}

/** The preview begins as the lander nears its engine's height, and rests on the ground, s. */
const PREVIEW_FROM_S = 8;
const PREVIEW_REST_S = 2;
/** How many points of the planned way the chart draws. */
const WAY_POINTS = 120;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Up to the slider's next tenth of a metre, never above the start. */
const tenthUp = (lander: Lander, m: number) => Math.min(lander.height_m, Math.ceil(m * 10) / 10);

function startOf(start: MoonlandingRequest): Setup {
  const { height_m, speed_m_s, thrust_kn, fuel_kg, ignition_m } = start;
  return { lander: { height_m, speed_m_s, thrust_kn, fuel_kg }, ignition_m, pilot: "plan" };
}

/** The setup a check case asks for, over the reader's: its lander and its plan. */
function setupFrom({ lander, ignition_m }: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Lander) => settingNumber(setting, key, lander[key]);
  return {
    lander: {
      height_m: n("height_m"),
      speed_m_s: n("speed_m_s"),
      thrust_kn: n("thrust_kn"),
      fuel_kg: n("fuel_kg"),
    },
    ignition_m: settingNumber(setting, "ignition_m", ignition_m),
    pilot: "plan",
  };
}

const handOf = (lander: Lander): Hand => {
  const state = begin(lander);
  return { state, on: false, way: [state] };
};

/** The flight by hand, a frame further; on the ground and with an empty tank the engine is off. */
function handAfter(lander: Lander, hand: Hand, dt: number): Hand {
  const state = step(lander, hand.state, hand.on, Math.min(dt, LONGEST_STEP_S));
  const down = state.height_m <= 0;
  const last = hand.way[hand.way.length - 1];
  const way = down || state.t_s - last.t_s >= 0.1 ? [...hand.way, state] : hand.way;
  return { state, on: hand.on && !down && state.fuel_kg > 0, way };
}

/**
 * Braking until the tank is empty (`experiments.moonlanding`): a lander over the Moon, flown by a plan (one height at which
 * the engine is lit) or by hand (the engine on or off), from the browser port (`simulate/moonlanding.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MoonlandingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.moonlanding as MoonlandingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="moonlanding"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moonlanding.at.moon")}</p>
          <p>{t("experiments.moonlanding.at.page")}</p>
        </>
      }
      whatHappens={<MoonlandingModel />}
      computed={<MoonlandingComputed />}
      sweetSpot={<MoonlandingTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoonlandingPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The landing at the last moment, again and again, for the overview. */
export function MoonlandingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonlanding as MoonlandingRequest | undefined;
  const setup = useMemo(() => {
    if (!start) return null;
    const page = startOf(start);
    return { ...page, ignition_m: tenthUp(page.lander, latestM(page.lander) ?? page.ignition_m) };
  }, [start]);
  return setup ? <MoonlandingPlay setup={setup} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told in the air. */
function flyingStatus(p: Say, setup: Setup, shown: Shown, n: (v: number, digits: number) => string): string {
  const { now, engine } = shown;
  if (now.fuel_kg <= 0) return p("status.dry");
  if (engine === "full") return p("status.full");
  if (engine === "hold") return p("status.hold", { kg: n(hoverKgS(setup.lander), 1) });
  if (setup.pilot === "hand") return p("status.off");
  return setup.ignition_m > 0 ? p("status.fall", { at: n(setup.ignition_m, 1) }) : p("status.never");
}

/** What the reader is told on the ground: how it ended, why, and what the sparing plan would have burnt. */
function landedStatus(
  p: Say,
  setup: Setup,
  shown: Shown,
  latest: number | null,
  n: (v: number, digits: number) => string,
): string {
  const { lander, ignition_m, pilot } = setup;
  const came = landing(lander, shown.now);
  const values = { v: n(came.touch_m_s, 1), t: n(came.flight_s, 1), kg: n(came.used_kg, 0) };
  if (came.soft) {
    const least = latest === null ? null : planned(lander, latest).used_kg;
    const landed = p("status.landed", values);
    if (least === null) return landed;
    return came.used_kg > 1.1 * least
      ? `${landed} ${p("status.spared", { kg: n(least, 0) })}`
      : `${landed} ${p("status.sparing")}`;
  }
  const parts = [];
  if (came.used_kg <= 0) parts.push(p("status.crash_unlit", values));
  else if (shown.now.fuel_kg <= 0) parts.push(p("status.crash_dry", values));
  else parts.push(p(pilot === "plan" ? "status.crash_late" : "status.crash_hand", values));
  if (latest === null) {
    // No brake gets down to 1 m/s from here, but the legs hold three.
    const at = tenthUp(lander, gentlestM(lander));
    const best = planned(lander, at);
    parts.push(best.soft ? p("status.gentlest", { at: n(at, 1), v: n(best.touch_m_s, 1) }) : p("status.hopeless"));
  }
  if (latest !== null && pilot === "plan" && ignition_m === 0) parts.push(p("status.try"));
  return parts.join(" ");
}

/** The lander's sliders; where the engine is lit only where a plan flies. */
function MoonlandingSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.moonlanding.play.${key}`);
  const { lander, ignition_m, pilot } = setup;
  const sliders = [
    { key: "height", of: "height_m", unit: "m", lo: LOWEST_M, hi: HIGHEST_M, step: 5, digits: 0 },
    { key: "start_speed", of: "speed_m_s", unit: "m/s", lo: SLOWEST_M_S, hi: FASTEST_M_S, step: 0.5, digits: 1 },
    { key: "thrust", of: "thrust_kn", unit: "kN", lo: WEAKEST_KN, hi: STRONGEST_KN, step: 0.2, digits: 1 },
    { key: "fuel", of: "fuel_kg", unit: "kg", lo: LEAST_KG, hi: MOST_KG, step: 10, digits: 0 },
  ] as const;
  return (
    <>
      {pilot === "plan" && (
        <SliderField
          label={p("ignition")}
          unit="m"
          value={ignition_m}
          min={0}
          max={lander.height_m}
          step={0.1}
          digits={1}
          hint={p("ignition_hint")}
          onChange={(v) => onSetup({ ...setup, ignition_m: clamp(v, 0, lander.height_m) })}
        />
      )}
      {sliders.map(({ key, of, unit, lo, hi, step: by, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={lander[of]}
          min={lo}
          max={hi}
          step={by}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => {
            const next = { ...lander, [of]: clamp(v, lo, hi) };
            onSetup({ ...setup, lander: next, ignition_m: Math.min(ignition_m, next.height_m) });
          }}
        />
      ))}
    </>
  );
}

/** Who flies, and for the plan the three flights worth seeing. */
function MoonlandingChoices({
  setup,
  latest,
  onSetup,
  onFly,
}: {
  setup: Setup;
  latest: number | null;
  onSetup: (next: Setup) => void;
  onFly: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.moonlanding.play.${key}`);
  const { lander, pilot } = setup;
  const lit = (ignition_m: number) => () => onFly({ ...setup, ignition_m });
  return (
    <>
      <ToggleGroup
        label={p("pilot")}
        labelPlacement="above"
        size="sm"
        value={pilot}
        onChange={(v: Pilot) => onSetup({ ...setup, pilot: v })}
        options={[
          { value: "plan", label: p("plan") },
          { value: "hand", label: p("hand") },
        ]}
      />
      {pilot === "plan" && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={lit(lander.height_m)}>
            {p("at_once")}
          </Button>
          <Button variant="secondary" size="sm" disabled={latest === null} onClick={lit(tenthUp(lander, latest ?? 0))}>
            {p("last_moment")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={latest === null}
            onClick={lit(laterM(lander, latest ?? 0, 1))}
          >
            {p("second_late")}
          </Button>
        </div>
      )}
    </>
  );
}

/** The figures of the moment, and what the sparing plan and a second in the air cost. */
function MoonlandingTiles({ lander, now, latest }: { lander: Lander; now: State; latest: number | null }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.moonlanding.play.${key}`);
  const came = landing(lander, now);
  return (
    <Figures
      tiles={[
        { key: "height", label: p("height_tile"), value: now.height_m, digits: 1, unit: "m" },
        { key: "speed", label: p("speed_tile"), value: now.speed_m_s, digits: 1, unit: "m/s" },
        { key: "time", label: p("time_tile"), value: now.t_s, digits: 1, unit: "s" },
        { key: "used", label: p("used_tile"), value: came.used_kg, digits: 0, unit: "kg" },
        { key: "paid", label: p("paid_tile"), value: came.paid_m_s, digits: 1, unit: "m/s" },
        { key: "second", label: p("second_tile"), value: hoverKgS(lander), digits: 1, unit: "kg" },
        {
          key: "least",
          label: p("least_tile"),
          value: latest === null ? null : planned(lander, latest).used_kg,
          digits: 0,
          unit: "kg",
        },
      ]}
    />
  );
}

/** The planned flight at `clock` on the screen. */
function usePlan({ lander, ignition_m }: Setup, clock: number): Shown & { length: number } {
  const { legs, film } = useMemo(() => {
    const flown = fly(lander, ignition_m);
    return { legs: flown, film: filmOf(flown) };
  }, [lander, ignition_m]);
  const { t_s, rate } = flightAt(film, clock);
  const { engine, state: now } = moment(lander, legs, t_s);
  const way = Array.from({ length: WAY_POINTS + 1 }, (_, k) => {
    const t = (k / WAY_POINTS) * now.t_s;
    return moment(lander, legs, t).state;
  });
  // The corners of the way are the legs' ends, which the even points miss.
  const corners = legs.map((leg) => leg.start).filter((s) => s.t_s <= now.t_s);
  const all = [...way, ...corners].sort((a, b) => a.t_s - b.t_s);
  return { now, engine, way: all, rate, over: clock >= film.length, length: film.length };
}

function MoonlandingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { lander, ignition_m, pilot } = setup;
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(preview ? PREVIEW_FROM_S : 0);
  const [hand, setHand] = useState(() => handOf(lander));
  const plan = usePlan(setup, clock);
  const latest = useMemo(() => latestM(lander), [lander]);
  const byHand: Shown = {
    now: hand.state,
    engine: hand.on ? "full" : "off",
    way: hand.way,
    rate: 1,
    over: hand.state.height_m <= 0,
  };
  const shown = pilot === "hand" ? byHand : plan;
  // The gauge and the chart reach past the speed of the fall with the engine off.
  const fastest = 5 * Math.ceil((1.05 * Math.sqrt(lander.speed_m_s ** 2 + 2 * MOON_G * lander.height_m)) / 5);

  useFrameLoop(running && (preview || !shown.over), (dt) => {
    if (pilot === "hand") setHand((h) => handAfter(lander, h, dt));
    else setClock((c) => (preview && c > plan.length + PREVIEW_REST_S ? PREVIEW_FROM_S : c + dt));
  });

  /** Back to the start of the flight. */
  const reset = (next: Lander) => {
    setClock(0);
    setHand(handOf(next));
  };
  /** Another setup, waiting at its start. */
  const change = (next: Setup) => {
    onSetup?.(next);
    reset(next.lander);
    setRunning(false);
  };
  /** Another plan, flown at once; for a reader who asked for reduced motion it is over at once. */
  const flyNow = (next: Setup) => {
    const plays = startsRunning();
    change(next);
    setClock(plays ? 0 : Number.POSITIVE_INFINITY);
    setRunning(plays);
  };

  // A check case's "Set it up": its lander and plan, already landed, for the case is about what the flight came to.
  useCheckSetting("moonlanding", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    setClock(Number.POSITIVE_INFINITY);
    return true;
  });

  const scene = (
    <DescentView
      lander={lander}
      now={shown.now}
      engine={shown.engine}
      ignition={pilot === "plan" && ignition_m > 0 ? ignition_m : null}
      rate={shown.rate}
      fastest={fastest}
    />
  );
  if (preview || !onSetup) return scene;

  const p: Say = (key, o) => t(`experiments.moonlanding.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const status = shown.over ? landedStatus(p, setup, shown, latest, n) : flyingStatus(p, setup, shown, n);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !shown.over}
            onRunningChange={(on) => {
              if (on && shown.over) reset(lander);
              setRunning(on);
            }}
            started={shown.now.t_s > 0 && !shown.over}
          />
          <RestartButton onClick={() => reset(lander)} onRunningChange={setRunning} />
          {pilot === "hand" && (
            <Button
              size="sm"
              disabled={shown.over || hand.state.fuel_kg <= 0}
              onClick={() => {
                setHand({ ...hand, on: !hand.on });
                setRunning(true);
              }}
            >
              {p(hand.on ? "engine_off" : "engine_on")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MoonlandingChoices setup={setup} latest={latest} onSetup={change} onFly={flyNow} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BrakeChart lander={lander} way={shown.way} now={shown.now} fastest={fastest} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moonlanding.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MoonlandingSliders setup={setup} onSetup={change} />
          <MoonlandingTiles lander={lander} now={shown.now} latest={latest} />
        </div>
      </div>
    </WidgetCard>
  );
}
