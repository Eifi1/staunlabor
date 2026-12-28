import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PolevaultRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/polevault";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PolevaultComputed, PolevaultModel, PolevaultTrick } from "./polevault-sections";
import { EnergyView, SceneView } from "./polevault-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  matchingPole,
  RUN_S,
  running as runningAt,
  STEP_S,
  trace as traceOf,
  type Moment,
  type Vault,
  type VaultFigures,
} from "./simulate/polevault";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 0.5 | 1;
const SPEEDS: readonly Speed[] = [0.25, 0.5, 1];

/** The sliders in the order they stand in. */
const SLIDERS = [
  { key: "run_m_s", unit: "m/s", min: 5, max: 10.5, step: 0.1, digits: 1 },
  { key: "grip_m", unit: "m", min: 3.2, max: 5.2, step: 0.05, digits: 2 },
  { key: "pole_pct", unit: "%", min: 80, max: 180, step: 1, digits: 0 },
  { key: "swing_m", unit: "m", min: 0, max: 1.8, step: 0.05, digits: 2 },
  { key: "swing_s", unit: "s", min: 0.6, max: 2, step: 0.05, digits: 2 },
  { key: "bar_m", unit: "m", min: 2, max: 6.5, step: 0.01, digits: 2 },
] as const;

/** The second vault to start from, beside the page's: the run-up given for the record's holder. */
const FAST: Vault = { run_m_s: 10.3, grip_m: 4.8, pole_pct: 140, swing_m: 1.3, swing_s: 1.2, bar_m: 6.2 };

/** Before the vault he stands so long before the take-off, s, and nowhere left of this, m: in the picture, clear of the heights at its edge. */
const READY_S = 0.15;
const READY_LEFT_M = -5.3;

/** The preview: at this share of real time, and the landing stands for this long, s of the vault's time. */
const PREVIEW = { speed: 0.5, rest: 0.4 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const same = (a: Vault, b: Vault) => SLIDERS.every(({ key }) => a[key] === b[key]);
/** A height in whole centimetres, rounded down: a bar has to stay up. */
const wholeCm = (m: number) => Math.floor(100 * m + 1e-9) / 100;

/** The vault a check case asks for, over the reader's. */
function setupFrom(v: Vault, setting: CheckSetting): Vault {
  const n = (key: keyof Vault) => settingNumber(setting, key, v[key]);
  return {
    run_m_s: n("run_m_s"),
    grip_m: n("grip_m"),
    pole_pct: n("pole_pct"),
    swing_m: n("swing_m"),
    swing_s: n("swing_s"),
    bar_m: n("bar_m"),
  };
}

/** The sentence's key once he is down: over the bar, against it, still on the bent pole there, or never that far. */
function endedKey(v: Vault, shown: VaultFigures): string {
  if (shown.clears_m === null) return "back";
  if (shown.clears_m >= v.bar_m) return "clears";
  return shown.on_pole ? "soft" : "knocks";
}

/** The sentence's key on the way: running, the pole taking, the pole giving back, free. */
function wayKey(moment: Moment, lowS: number): string {
  if (moment.t_s < 0) return "run";
  if (!moment.held) return "fly";
  return moment.t_s < lowS ? "bend" : "unbend";
}

interface Course {
  vault: Vault;
  trace: readonly Moment[];
  shown: VaultFigures;
  /** When the vault is over, and when the pole is bent the most, s after the take-off. */
  endS: number;
  lowS: number;
}

/** The whole vault, reckoned once for its settings. */
function courseOf(vault: Vault): Course {
  const trace = traceOf(vault);
  const low = trace.reduce((best, m) => (m.chord < best.chord ? m : best));
  return { vault, trace, shown: figures(vault, trace), endS: trace[trace.length - 1].t_s, lowS: low.t_s };
}

/** The jumper `clock` seconds after the take-off, before it in the run-up. */
function momentAt({ vault, trace }: Course, clock: number): Moment {
  if (clock < 0) return runningAt(vault, Math.max(clock, -RUN_S));
  return trace[Math.min(trace.length - 1, Math.round(clock / STEP_S))];
}

/** What is happening: before the run, on the way and down again. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  course: Course,
  clock: number | null,
  locale: string,
): string {
  const { vault, shown, endS, lowS } = course;
  const n = (v: number, digits = 2) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.polevault.play.status.${key}`, values);
  if (clock === null) return say("ready", { speed: n(vault.run_m_s, 1), run: n(shown.run_m), bare: n(shown.bare_m) });
  if (clock >= endS) {
    const clears = n(wholeCm(shown.clears_m ?? 0));
    return say(endedKey(vault, shown), { bar: n(vault.bar_m), clears, peak: n(shown.peak_m) });
  }
  const moment = momentAt(course, clock);
  return say(wayKey(moment, lowS), { run: n(shown.run_m), pole: n(moment.pole_m), y: n(moment.y_m) });
}

/**
 * The pole vault (`experiments.polevault`): a run, a pole that bends and straightens, and a jumper who swings himself up on it, with the account of
 * the energy beside it; from the browser port (`simulate/polevault.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function PolevaultPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.polevault as PolevaultRequest | undefined) ?? null;
  const [chosen, setVault] = useState<Vault | null>(null);
  const vault = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="polevault"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.polevault.at.vault")}</p>
          <p>{t("experiments.polevault.at.see")}</p>
          <p>{t("experiments.polevault.at.act")}</p>
        </>
      }
      whatHappens={<PolevaultModel />}
      computed={<PolevaultComputed />}
      sweetSpot={<PolevaultTrick />}
    >
      {defaults.isPending || !vault || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PolevaultPlay vault={vault} start={start} onVault={setVault} />
      )}
    </ExhibitFrame>
  );
}

/** The page's vault, again and again at half its pace, for the overview. */
export function PolevaultPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.polevault as PolevaultRequest | undefined;
  if (!start) return <PreviewPending />;
  return <PolevaultPlay vault={start} start={start} preview paused={paused} />;
}

/** What is happening, the sliders and the account, in the column beside the views. */
function PolevaultControls({
  course,
  clock,
  onVault,
}: {
  course: Course;
  clock: number | null;
  onVault: (next: Vault) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { vault, shown } = course;
  const p = (key: string) => t(`experiments.polevault.play.${key}`);
  const tile = (key: string, value: number) => ({ key, label: p(key), value, digits: 2, unit: "m" });
  return (
    <>
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary">
        {statusOf(t, course, clock, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, ...slider }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          {...slider}
          value={vault[key]}
          onChange={(v) => onVault({ ...vault, [key]: clamp(v, slider.min, slider.max) })}
        />
      ))}
      <Figures
        tiles={[
          tile("bare", shown.bare_m),
          tile("lost", shown.lost_m),
          tile("work", shown.work_m),
          tile("heat", shown.heat_m),
          tile("left", shown.left_m),
          tile("peak", shown.peak_m),
        ]}
      />
    </>
  );
}

function PolevaultPlay({
  vault,
  start,
  onVault,
  preview = false,
  paused = false,
}: { vault: Vault; start: Vault; onVault?: (next: Vault) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? -RUN_S : null);
  const [speed, setSpeed] = useState<Speed>(0.5);
  const course = useMemo(() => courseOf(vault), [vault]);
  const end = course.endS;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => {
        const next = (c ?? -RUN_S) + dt * PREVIEW.speed;
        return next > end + PREVIEW.rest ? -RUN_S : next;
      });
      return;
    }
    const next = (clock ?? -RUN_S) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From the run-up; for a reader who asked for reduced motion, straight to the end, with the pale places on the way. */
  const leap = () => {
    const moves = startsRunning();
    setClock(moves ? -RUN_S : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) leap();
    else setRunning(next);
  };
  /** Another vault: not begun yet. */
  const change = (next: Vault) => {
    setRunning(false);
    setClock(null);
    onVault?.(next);
  };

  // A check case's "Set it up": its vault.
  useCheckSetting("polevault", (setting) => {
    if (preview || !onVault) return false;
    change(setupFrom(vault, setting));
    return true;
  });

  const ready = Math.min(READY_S, (course.trace[0].x_m - READY_LEFT_M) / vault.run_m_s);
  const moment = momentAt(course, clock ?? -ready);
  const scene = <SceneView vault={vault} trace={course.trace} shown={course.shown} moment={moment} />;
  if (preview || !onVault) return scene;

  const p = (key: string) => t(`experiments.polevault.play.${key}`);
  const choices = [
    { key: "club", setup: start },
    { key: "fast", setup: FAST },
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={leap}>
            {p("leap")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("choices")}>
            {choices.map(({ key, setup }) => (
              <Button
                key={key}
                size="sm"
                variant={same(vault, setup) ? "default" : "secondary"}
                aria-pressed={same(vault, setup)}
                onClick={() => change(setup)}
              >
                {p(key)}
              </Button>
            ))}
          </div>
          <Button size="sm" variant="secondary" onClick={() => change({ ...vault, pole_pct: matchingPole(vault) })}>
            {p("match")}
          </Button>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1" data-no-dock>
            <EnergyView vault={vault} trace={course.trace} shown={course.shown} moment={moment} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.polevault.energy.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PolevaultControls course={course} clock={clock} onVault={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
