import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SwingingmassesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/swingingmasses";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { at, figures, run, type Run, type Setup } from "./simulate/swingingmasses";
import { SIDE } from "./stage";
import { SwingingmassesComputed, SwingingmassesModel, SwingingmassesTrick } from "./swingingmasses-sections";
import { HeightChart, PulleysView } from "./swingingmasses-views";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
const HEAVY_G = { lowest: 110, highest: 400 } as const;
const ANGLE_DEG = { lowest: 0, highest: 120 } as const;
const STRING_CM = { lowest: 30, highest: 70 } as const;
/** The buttons over the page's start: the light weight at the side, only hanging, on one path to and fro, twice as light, in loops. */
const STARTS = [
  ["side", {}],
  ["hanging", { angle_deg: 0 }],
  ["one_path", { heavy_g: 166.5 }],
  ["double", { heavy_g: 200 }],
  ["loops", { heavy_g: 239.4 }],
] as const;
/** The preview: half of real time. */
const PREVIEW_SPEED = 0.5;
/** Slower than this the heavy weight is said to turn round, m/s: as its speed is written. */
const TURNS_M_S = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const endOf = (shown: Run) => shown.moments[shown.moments.length - 1].t_s;

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { heavy_g: n("heavy_g"), angle_deg: n("angle_deg"), string_m: n("string_m") };
}

/** What is happening: still held, the heavy weight sinking, rising or turning round, and how the run ended. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: Run,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) =>
    t(`experiments.swingingmasses.play.status.${key}`, values);
  if (clock === null || clock === 0) return say("ready");
  const end = endOf(shown);
  if (clock >= end) return say(shown.ending, { time: n(end, shown.ending === "time" ? 0 : 1) });
  const now = at(shown, clock);
  const values = { speed: n(Math.abs(now.sink_m_s), 1), pull: n(now.pull, 1) };
  if (Math.abs(now.sink_m_s) < TURNS_M_S) return say("turns", { pull: values.pull });
  return say(now.sink_m_s > 0 ? "sinks" : "rises", values);
}

/** The widest numbers of the sentences that run with the clock. */
function roomOf(shown: Run, locale: string): Room {
  const most = (of: (m: Run["moments"][number]) => number) =>
    formatNumber(
      shown.moments.reduce((widest, m) => Math.max(widest, of(m)), 0),
      1,
      locale,
    );
  const running = { speed: most((m) => Math.abs(m.sink_m_s)), pull: most((m) => m.pull) };
  return {
    at: "experiments.swingingmasses.play.status",
    widest: { sinks: running, rises: running, turns: { pull: running.pull } },
  };
}

/**
 * The light weight holds up the heavy one (`experiments.swingingmasses`): two weights on one string over two pulleys, the light one
 * swinging, from the browser port (`simulate/swingingmasses.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function SwingingmassesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.swingingmasses as SwingingmassesRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="swingingmasses"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.swingingmasses.at.string")}</p>
          <p>{t("experiments.swingingmasses.at.release")}</p>
        </>
      }
      whatHappens={<SwingingmassesModel />}
      computed={<SwingingmassesComputed />}
      sweetSpot={<SwingingmassesTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SwingingmassesPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The light weight swinging and the heavy one bobbing, for the overview. */
export function SwingingmassesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swingingmasses as SwingingmassesRequest | undefined;
  return start ? <SwingingmassesPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The three sliders: the heavy weight, the angle of release and the string. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.swingingmasses.play.${key}`);
  /** One slider; `by` is the slider's unit in the setup's, as centimetres are hundredths of a metre. */
  const slider = (key: keyof Setup, unit: string, range: { lowest: number; highest: number }, by = 1) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    // Rounded: 0.57 m are 57 cm, not 56.99999.
    value: Math.round((1000 * setup[key]) / by) / 1000,
    onChange: (v: number) =>
      onSetup({ ...setup, [key]: Math.round(1e5 * by * clamp(v, range.lowest, range.highest)) / 1e5 }),
  });
  return (
    <>
      <SliderField {...slider("heavy_g", "g", HEAVY_G)} step={1} digits={1} />
      <SliderField {...slider("angle_deg", "°", ANGLE_DEG)} step={1} digits={1} marks={[90]} />
      <SliderField {...slider("string_m", "cm", STRING_CM, 0.01)} step={1} digits={0} />
    </>
  );
}

/** The whole run's figures. */
function RunFigures({ setup, shown }: { setup: Setup; shown: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = useMemo(() => figures(setup, shown), [setup, shown]);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.swingingmasses.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      title={t("experiments.swingingmasses.play.whole_run", { time: formatNumber(f.end_s, 1, locale) })}
      tiles={[
        tile("deepest", 100 * f.deepest_m, 0, "cm"),
        tile("highest", 100 * f.highest_m, 0, "cm"),
        tile("mean_pull", f.mean_pull, 2, ""),
        tile("most_pull", f.most_pull, 1, ""),
        tile("balance", f.balance_g, 0, "g"),
        tile("hanging", f.hanging_s, 2, "s"),
      ]}
    />
  );
}

function SwingingmassesPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => run(setup), [setup]);
  const room = useMemo(() => roomOf(shown, locale), [shown, locale]);
  const end = endOf(shown);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(1);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? PREVIEW_SPEED : speed);
    if (preview) {
      setClock(next >= end ? 0 : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** The light weight let go; for a reader who asked for reduced motion, straight to the end. */
  const release = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) release();
    else setRunning(next);
  };
  /** Any change: the light weight is held again. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its heavy weight, angle and string.
  useCheckSetting("swingingmasses", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <PulleysView setup={setup} shown={shown} clock={clock ?? 0} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.swingingmasses.play.${key}`);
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
              {t("experiments.swingingmasses.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={change} />
          {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
          <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={room}>
            {statusOf(t, shown, clock, locale)}
          </StatusLine>
          <RunFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
