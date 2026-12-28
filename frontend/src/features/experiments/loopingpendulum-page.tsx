import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LoopingpendulumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/loopingpendulum";
import { ExhibitFrame } from "./exhibit-frame";
import { LoopingpendulumComputed, LoopingpendulumModel, LoopingpendulumTrick } from "./loopingpendulum-sections";
import { HeightChart, PencilView } from "./loopingpendulum-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { at, figures, FLOOR_SHARE, run, type Run, type Setup } from "./simulate/loopingpendulum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Slow motion only: the mug is caught in a third of a second. */
type Speed = 0.05 | 0.1 | 0.25;
const SPEEDS: readonly Speed[] = [0.05, 0.1, 0.25];
const MUG_G = { lowest: 100, highest: 600 } as const;
const BELOW_DEG = { lowest: 0, highest: 90 } as const;
const STRING_CM = { lowest: 30, highest: 80 } as const;
const ROD_MM = { lowest: 4, highest: 20 } as const;
const MU = { lowest: 0, highest: 0.6 } as const;
/** The buttons over the page's start: the nut held out at the side, hanging straight down, and a string that does not rub. */
const STARTS = [
  ["side", {}],
  ["straight", { below_deg: 90 }],
  ["slippery", { mu: 0 }],
] as const;
/** The preview: a tenth of real time, and how long it rests at the end before it begins again, s of the run. */
const PREVIEW_SPEED = 0.1;
const PREVIEW_REST_S = 0.15;
/** Slower than this the mug is said to be at rest, m/s: as its speed is written. */
const RESTS_M_S = 0.005;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const endOf = (shown: Run) => shown.moments[shown.moments.length - 1].t_s;
const turnsOf = (angle: number) => angle / (2 * Math.PI);

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    mug_g: n("mug_g"),
    below_deg: n("below_deg"),
    string_m: n("string_m"),
    rod_mm: n("rod_mm"),
    mu: n("mu"),
  };
}

/** What is happening: still held, the mug sinking, at rest or pulled up again, and how the run ended. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: Run,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) =>
    t(`experiments.loopingpendulum.play.status.${key}`, values);
  const now = at(shown, clock ?? 0);
  const cm = Math.max(0, 100 * (FLOOR_SHARE * setup.string_m - now.drop_m));
  const above = n(cm, cm < 10 ? 1 : 0);
  const turns = n(turnsOf(now.angle_rad), 1);
  if (clock === null || clock === 0) return say("ready", { above });
  if (clock >= endOf(shown)) return say(shown.ending, { above, turns, time: n(endOf(shown), 2) });
  // As it sets off the mug is as slow as at a standstill: that comes only with the first stop.
  const stopped = shown.stop !== null && clock >= shown.moments[shown.stop].t_s;
  if (stopped && Math.abs(now.sink_m_s) < RESTS_M_S) return say("rests", { above, turns });
  return say(now.sink_m_s >= 0 ? "sinks" : "rises", { speed: n(Math.abs(now.sink_m_s), 1), turns });
}

/** The widest numbers of the sentences that run with the clock. */
function roomOf(shown: Run, locale: string): Room {
  const most = shown.moments.reduce((widest, m) => Math.max(widest, m.angle_rad), 0);
  const running = { speed: formatNumber(1, 1, locale), turns: formatNumber(turnsOf(most), 1, locale) };
  return {
    at: "experiments.loopingpendulum.play.status",
    widest: { sinks: running, rises: running, rests: { turns: running.turns } },
  };
}

/**
 * The mug catches itself (`experiments.loopingpendulum`): a mug and a nut on one string over a pencil, let go, from the browser port
 * (`simulate/loopingpendulum.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LoopingpendulumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.loopingpendulum as LoopingpendulumRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="loopingpendulum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.loopingpendulum.at.string")}</p>
          <p>{t("experiments.loopingpendulum.at.release")}</p>
        </>
      }
      whatHappens={<LoopingpendulumModel />}
      computed={<LoopingpendulumComputed />}
      sweetSpot={<LoopingpendulumTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LoopingpendulumPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The nut let go again and again, in slow motion, for the overview. */
export function LoopingpendulumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.loopingpendulum as LoopingpendulumRequest | undefined;
  return start ? <LoopingpendulumPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The five sliders: the mug, the nut's place, the string, the pencil and the friction. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.loopingpendulum.play.${key}`);
  /** One slider; `by` is the slider's unit in the setup's, as centimetres are hundredths of a metre. */
  const slider = (key: keyof Setup, unit: string, range: { lowest: number; highest: number }, by = 1) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    // Rounded: 0.585 m are 58.5 cm, not 58.49999.
    value: Math.round((1000 * setup[key]) / by) / 1000,
    onChange: (v: number) =>
      onSetup({ ...setup, [key]: Math.round(1e5 * by * clamp(v, range.lowest, range.highest)) / 1e5 }),
  });
  return (
    <>
      <SliderField {...slider("mug_g", "g", MUG_G)} step={10} digits={0} marks={[300]} />
      <SliderField {...slider("below_deg", "°", BELOW_DEG)} step={1} digits={1} />
      <SliderField {...slider("mu", "", MU)} step={0.01} digits={2} marks={[0.34]} />
      <SliderField {...slider("string_m", "cm", STRING_CM, 0.01)} step={1} digits={1} />
      <SliderField {...slider("rod_mm", "mm", ROD_MM)} step={0.5} digits={1} />
    </>
  );
}

/** The run's figures, those of the pull and the energy at the mug's first standstill. */
function RunFigures({ setup, shown }: { setup: Setup; shown: Run }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.loopingpendulum.play.${key}`);
  const f = figures(setup, shown);
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <Figures
        tiles={[
          tile("deepest", 100 * f.deepest_m, 1, "cm"),
          tile("stop", f.stop_s, 2, "s"),
          tile("alone", f.alone_turns, 1, ""),
        ]}
      />
      <Figures
        title={p(f.stop_s === null ? "at_end" : "at_stop")}
        tiles={[
          tile("stop_turns", f.stop_turns, 2, ""),
          tile("pull", f.pull_weights, 1, ""),
          tile("grip", f.grip, 1, ""),
          tile("nut_speed", f.nut_m_s, 1, "m/s"),
          tile("given", f.given_j, 2, "J"),
          tile("heat", f.heat_j, 2, "J"),
          tile("nut_energy", f.nut_j, 2, "J"),
          tile("mug_energy", f.mug_j, 2, "J"),
          tile("air", f.air_j, 2, "J"),
        ]}
      />
    </>
  );
}

function LoopingpendulumPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => run(setup), [setup]);
  const end = endOf(shown);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.1);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? PREVIEW_SPEED : speed);
    if (preview) {
      setClock(next >= end + PREVIEW_REST_S ? 0 : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** The nut let go; for a reader who asked for reduced motion, straight to the end. */
  const release = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) release();
    else setRunning(next);
  };
  /** Any change: the nut is held again. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its nut, mug, string and pencil.
  useCheckSetting("loopingpendulum", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <PencilView setup={setup} shown={shown} clock={clock ?? 0} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.loopingpendulum.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={release}>
            {p("release")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {STARTS.map(([key, over]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...start, ...over })}>
                {p(`starts.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HeightChart setup={setup} shown={shown} clock={clock ?? 0} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.loopingpendulum.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={change} />
          {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
          <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={roomOf(shown, locale)}>
            {statusOf(t, setup, shown, clock, locale)}
          </StatusLine>
          <RunFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
