import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShuntingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shunting";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ShuntingComputed, ShuntingModel, ShuntingTrick } from "./shunting-sections";
import { RunChart, YardView } from "./shunting-views";
import { at, BRAKE_END_M, figures, SURE_KJ, TARGET_M_S, type Setup } from "./simulate/shunting";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's pace against the yard's. */
type Lapse = 5 | 10;
const LAPSES: readonly Lapse[] = [5, 10];
/** The preview starts so many seconds of the yard's before the touch: the standing wagon comes into sight, then the touch. */
const PREVIEW_BEFORE_S = 20;

const MASS_T = { min: 22, max: 90, step: 1, digits: 0 } as const;
const SLIDERS = {
  release_m_s: { min: 1, max: 5.5, step: 0.05, digits: 2, unit: "m/s" },
  distance_m: { min: 50, max: 400, step: 10, digits: 0, unit: "m" },
  resistance_permille: { min: 0.5, max: 3.5, step: 0.1, digits: 1, unit: "‰" },
  wagon_t: { ...MASS_T, unit: "t" },
  standing_t: { ...MASS_T, unit: "t" },
} as const;
const KEYS = Object.keys(SLIDERS) as (keyof Setup)[];
/** The two buttons that load the rolling wagon, t. */
const LOADS = [
  ["empty", 22],
  ["full", 80],
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The same yard with the brake letting go at the speed that ends in a touch at walking pace. */
const wellBraked = (setup: Setup): Setup => ({ ...setup, release_m_s: figures(setup).right_m_s });

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    wagon_t: n("wagon_t"),
    standing_t: n("standing_t"),
    release_m_s: n("release_m_s"),
    distance_m: n("distance_m"),
    resistance_permille: n("resistance_permille"),
  };
}

/** What is happening: at the top, on each piece of the way, and how the two have met or not. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.shunting.play.status.${key}`, values);
  if (clock === null || clock === 0) return say("ready");
  const now = at(setup, clock);
  const f = figures(setup);
  const target = n(TARGET_M_S, 2);
  if (now.part === "short") {
    // Never "0.0 m": it does stand short.
    return say("short", { gap: n(Math.max(0.1, setup.distance_m - f.rolls_m), 1) });
  }
  if (now.part !== "together") {
    const gap = n(BRAKE_END_M + setup.distance_m - now.way_m, 0);
    return say(now.part, { speed: n(now.speed_m_s, 2), gap });
  }
  const values = { touch: n(f.touch_m_s, 2), together: n(f.together_m_s, 2), target, sure: n(SURE_KJ, 0) };
  const kj = n(f.buffers_kj, f.buffers_kj < 9.95 ? 1 : 0);
  // Judged as the numbers are written, so that the sentence never compares two that read the same.
  if (Math.round(100 * f.touch_m_s) <= 100 * TARGET_M_S) return say("soft", { ...values, kj });
  return say(Math.round(f.buffers_kj) > SURE_KJ ? "over" : "hard", { ...values, kj });
}

/** The widest numbers of the sentences that run with the clock. */
function roomOf(setup: Setup, locale: string): Room {
  const speed = formatNumber(figures(setup).entry_m_s, 2, locale);
  const gap = formatNumber(setup.distance_m, 0, locale);
  return {
    at: "experiments.shunting.play.status",
    widest: { slope: { speed }, level: { speed }, brake: { speed }, track: { speed, gap } },
  };
}

/**
 * The wagon on the hump (`experiments.shunting`): a goods wagon rolls down, is braked and touches a standing one, from the browser port
 * (`simulate/shunting.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ShuntingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shunting as ShuntingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="shunting"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shunting.at.hump")}</p>
          <p>{t("experiments.shunting.at.brake")}</p>
        </>
      }
      whatHappens={<ShuntingModel setup={setup} />}
      computed={<ShuntingComputed />}
      sweetSpot={<ShuntingTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShuntingPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The last seconds before a touch at walking pace and the two rolling on, again and again, for the overview. */
export function ShuntingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shunting as ShuntingRequest | undefined;
  return start ? <ShuntingPlay setup={wellBraked(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The five sliders: the brake's speed, the way, the rolling resistance and the two masses. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {KEYS.map((key) => (
        <SliderField
          key={key}
          {...SLIDERS[key]}
          label={t(`experiments.shunting.play.${key}`)}
          hint={t(`experiments.shunting.play.${key}_hint`)}
          value={setup[key]}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, SLIDERS[key].min, SLIDERS[key].max) })}
        />
      ))}
    </>
  );
}

/** The figures of this run. */
function RunFigures({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const f = figures(setup);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.shunting.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("entry", f.entry_m_s, 2, "m/s"),
        tile("right", f.right_m_s, 2, "m/s"),
        tile("touch", f.touch_m_s, 2, "m/s"),
        tile("together", f.together_m_s, 2, "m/s"),
        tile("buffers", f.buffers_kj, 0, "kJ"),
        tile("most", f.most_m_s, 2, "m/s"),
      ]}
    />
  );
}

function ShuntingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { end_s: end, touch_s: touch } = figures(setup);
  const first = preview ? touch - PREVIEW_BEFORE_S : 0;
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? first : null);
  const [lapse, setLapse] = useState<Lapse>(10);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * lapse;
    if (next < end) return setClock(next);
    if (!preview) setRunning(false);
    setClock(preview ? first : end);
  });

  /** The wagon goes over the top; for a reader who asked for reduced motion, straight to the end. */
  const roll = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) roll();
    else setRunning(next);
  };
  /** Any change: the wagon stands on the top again. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its wagons, its way and its brake.
  useCheckSetting("shunting", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <YardView setup={setup} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.shunting.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={roll}>
            {p("roll")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle
            speeds={LAPSES}
            value={lapse}
            onChange={setLapse}
            label={p("lapse")}
            labelOf={(times) => t("experiments.shunting.play.lapse_of", { times: formatNumber(times, 0, locale) })}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => change(wellBraked(setup))}>
              {p("brake_right")}
            </Button>
            {LOADS.map(([key, wagon_t]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...setup, wagon_t })}>
                {p(key)}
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
            <RunChart setup={setup} clock={clock ?? 0} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shunting.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={change} />
          {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
          <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={roomOf(setup, locale)}>
            {statusOf(t, setup, clock, locale)}
          </StatusLine>
          <RunFigures setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
