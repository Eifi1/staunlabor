import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LeaningcoinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/leaningcoin";
import { ExhibitFrame } from "./exhibit-frame";
import { LeaningcoinComputed, LeaningcoinModel, LeaningcoinTrick } from "./leaningcoin-sections";
import { LeanChart, SceneView } from "./leaningcoin-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FLAT_DEG, RUN_S, figures, roll, type CoinFigures, type Moment, type Setup } from "./simulate/leaningcoin";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A quarter of real time shows the first swings of the lean, which take a seventh of a second. */
type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
const PREVIEW_SPEED = 0.5;
/** The sliders' ends. */
const SPEED_M_S = { lowest: 0.05, highest: 1 } as const;
const LEAN_DEG = { lowest: 0.5, highest: 30 } as const;
const SLOWING = { lowest: 0, highest: 1 } as const;
const DIAMETER_MM = { lowest: 15, highest: 60 } as const;
/** From this radius on, m, the bend is called almost straight. */
const STRAIGHT_M = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The run's moment `t` seconds in, between its two nearest samples. */
function momentAt(run: readonly Moment[], t: number): Moment {
  const next = run.findIndex((m) => m.t_s >= t);
  if (next === 0) return run[0];
  if (next < 0) return run[run.length - 1];
  const [from, to] = [run[next - 1], run[next]];
  const part = (t - from.t_s) / (to.t_s - from.t_s);
  const between = (key: keyof Moment) => from[key] + part * (to[key] - from[key]);
  return {
    t_s: t,
    lean_deg: between("lean_deg"),
    turn_rad_s: between("turn_rad_s"),
    speed_m_s: between("speed_m_s"),
    trace_m_s: between("trace_m_s"),
    heading_rad: between("heading_rad"),
    x_m: between("x_m"),
    y_m: between("y_m"),
    grip: between("grip"),
  };
}

/** The bend's radius just now, m, or null while the coin runs almost straight. */
function bendOf(now: Moment): number | null {
  const straight = now.turn_rad_s <= 0 || now.trace_m_s / now.turn_rad_s > STRAIGHT_M;
  return straight ? null : now.trace_m_s / now.turn_rad_s;
}

/** The coin a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    diameter_mm: n("diameter_mm"),
    speed_m_s: n("speed_m_s"),
    lean_deg: n("lean_deg"),
    slowing_1_s: n("slowing_1_s"),
  };
}

/** Centimetres: one decimal for a tight bend. */
const cm = (metres: number, locale: string) => formatNumber(100 * metres, metres < 0.0995 ? 1 : 0, locale);

/** What is happening: held ready, rolling almost straight or in a bend, the run over, or the coin down. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  still: CoinFigures,
  now: Moment | null,
  over: boolean,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.leaningcoin.play.status.${key}`, values);
  if (!now) {
    const speed = n(setup.speed_m_s, 2);
    const values = { lean: n(setup.lean_deg, 1), speed, upright: n(still.upright_m_s, 2) };
    return say(setup.speed_m_s < still.upright_m_s ? "ready_slow" : "ready", values);
  }
  const turns = n(now.heading_rad / (2 * Math.PI), 1);
  const lean = n(now.lean_deg, 1);
  if (over) return say(now.lean_deg >= FLAT_DEG - 1e-6 ? "down" : "over", { time: n(now.t_s, 1), lean, turns });
  const bend = bendOf(now);
  return bend === null ? say("straight", { lean }) : say("bend", { lean, radius: cm(bend, locale), turns });
}

/** The widest numbers of the sentences that run with the clock. */
function roomOf(run: readonly Moment[], locale: string): Room {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const lean = n(Math.max(10, ...run.map((m) => m.lean_deg)), 1);
  const turns = n(run[run.length - 1].heading_rad / (2 * Math.PI), 1);
  return {
    at: "experiments.leaningcoin.play.status",
    widest: { straight: { lean }, bend: { lean, turns, radius: n(100 * STRAIGHT_M, 0) } },
  };
}

/**
 * The leaning coin (`experiments.leaningcoin`): let go tilted and straight ahead, it runs into a bend, from the browser port
 * (`simulate/leaningcoin.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LeaningcoinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.leaningcoin as LeaningcoinRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="leaningcoin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.leaningcoin.at.coin")}</p>
          <p>{t("experiments.leaningcoin.at.bend")}</p>
        </>
      }
      whatHappens={<LeaningcoinModel />}
      computed={<LeaningcoinComputed />}
      sweetSpot={<LeaningcoinTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeaningcoinPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The coin rolling off and curling up, again and again, at half its pace, for the overview. */
export function LeaningcoinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leaningcoin as LeaningcoinRequest | undefined;
  return start ? <LeaningcoinPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The coin's sliders, the time, what is happening and the figures, in the column beside the views. */
function LeaningcoinControls({
  setup,
  onSetup,
  run,
  now,
  over,
  onTime,
  onHold,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  run: readonly Moment[];
  now: Moment | null;
  over: boolean;
  onTime: (t: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const still = useMemo(() => figures(setup), [setup]);
  const p = (key: string) => t(`experiments.leaningcoin.play.${key}`);
  const slider = (key: keyof Setup, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: setup[key],
    onChange: (v: number) => onSetup({ ...setup, [key]: clamp(v, range.lowest, range.highest) }),
  });
  const shown = now ?? run[0];
  const bend = bendOf(shown);
  return (
    <>
      <SliderField {...slider("speed_m_s", "m/s", SPEED_M_S)} step={0.01} digits={2} marks={[0.5]} />
      <SliderField {...slider("lean_deg", "°", LEAN_DEG)} step={0.5} digits={1} marks={[5]} />
      <SliderField {...slider("slowing_1_s", "1/s", SLOWING)} step={0.05} digits={2} marks={[0.3]} />
      <SliderField {...slider("diameter_mm", "mm", DIAMETER_MM)} step={0.05} digits={2} marks={[31.45]} />
      {/* Whoever is in this field stops the clock, or the next frame would write over what he types. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("time")}
          hint={p("time_hint")}
          unit="s"
          min={0}
          max={RUN_S}
          step={0.05}
          digits={2}
          value={shown.t_s}
          onChange={(v) => onTime(clamp(v, 0, run[run.length - 1].t_s))}
        />
      </div>
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={roomOf(run, locale)}>
        {statusOf(t, setup, still, now, over, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "bend", label: p("bend"), value: bend === null ? null : 100 * bend, digits: 1, unit: "cm" },
          { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 2, unit: "m/s" },
          { key: "grip", label: p("grip"), value: shown.grip, digits: 2, unit: "" },
          {
            key: "circle",
            label: p("circle"),
            value: still.circle.holds ? 100 * still.circle.radius_m : null,
            digits: 1,
            unit: "cm",
          },
          { key: "upright", label: p("upright"), value: still.upright_m_s, digits: 2, unit: "m/s" },
          { key: "rail", label: p("rail"), value: still.rail_s, digits: 2, unit: "s" },
        ]}
      />
    </>
  );
}

function LeaningcoinPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const run = useMemo(() => roll(setup), [setup]);
  const rail = useMemo(() => roll(setup, true), [setup]);
  const end = run[run.length - 1].t_s;
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.25);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? PREVIEW_SPEED : speed);
    if (preview) {
      setClock(next >= end ? 0 : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** Let go: from the start; for a reader who asked for reduced motion, straight to the end of the run. */
  const letGo = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) letGo();
    else setRunning(next);
  };
  const hold = () => {
    setRunning(false);
    setClock(null);
  };
  /** Any change to the coin: held ready again. */
  const change = (next: Setup) => {
    hold();
    onSetup?.(next);
  };

  // A check case's "Set it up": its coin, held ready.
  useCheckSetting("leaningcoin", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const now = momentAt(run, clock ?? 0);
  const scene = <SceneView setup={setup} run={run} now={now} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.leaningcoin.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={letGo}>
            {p("roll")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
          <RestartButton onClick={hold} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LeanChart run={run} rail={rail} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leaningcoin.lean.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LeaningcoinControls
            setup={setup}
            onSetup={change}
            run={run}
            now={clock === null ? null : now}
            over={clock !== null && clock >= end}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
            onHold={() => setRunning(false)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
