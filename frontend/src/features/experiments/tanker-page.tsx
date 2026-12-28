import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TankerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tanker";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { at, figures, rest, run, type Run, type Setup } from "./simulate/tanker";
import { SIDE } from "./stage";
import { TankerComputed, TankerModel, TankerTrick } from "./tanker-sections";
import { LorryView, MovedChart, PushChart } from "./tanker-views";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.5 | 1;
const SPEEDS: readonly Speed[] = [0.5, 1];
/** In per cent. Between the last two the milk has next to no room and the model says nothing: the slider goes in fives. */
const FILL = { lowest: 10, highest: 100, step: 5 } as const;
const BRAKE = { lowest: 1, highest: 6 } as const;
const SPEED = { lowest: 20, highest: 80 } as const;
const CHAMBERS = { lowest: 1, highest: 4 } as const;
/** The buttons over the sliders, in per cent of the tank. */
const WAYS = [
  ["low", 10],
  ["half", 50],
  ["high", 90],
  ["full", 100],
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const tenths = (v: number) => Math.round(10 * v) / 10;

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { fill: n("fill"), brake_m_s2: n("brake_m_s2"), speed_km_h: n("speed_km_h"), chambers: n("chambers") };
}

/** What is happening: at rest, braking or standing, and which way the milk pushes. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  done: Run,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number) => formatNumber(v, 0, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.tanker.play.status.${key}`, values);
  if (clock === null || clock === 0) return say("ready");
  const { solid_kn: solid, stop_s: stop } = figures(setup);
  const push = Math.round(at(done, clock).push_kn);
  // While the lorry brakes the milk never pushes it back, at no place of the sliders.
  if (clock < stop) return say("brake_front", { push: n(Math.max(0, push)), solid: n(solid) });
  if (setup.fill === 1) return say("stand_full");
  return say(push < 0 ? "stand_back" : "stand_front", { push: n(Math.abs(push)) });
}

/** The widest numbers of the sentences that run with the clock. */
function roomOf(done: Run, locale: string): Room {
  const push = formatNumber(done.peak_kn, 0, locale);
  const widest = { brake_front: { push }, stand_front: { push }, stand_back: { push } };
  return { at: "experiments.tanker.play.status", widest };
}

/**
 * The milk drives on (`experiments.tanker`): a tank lorry brakes and its milk sloshes, from the browser port (`simulate/tanker.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TankerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tanker as TankerRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tanker"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tanker.at.lorry")}</p>
          <p>{t("experiments.tanker.at.fill")}</p>
        </>
      }
      whatHappens={<TankerModel />}
      computed={<TankerComputed />}
      sweetSpot={<TankerTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TankerPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The half-full tank braked again and again, for the overview. */
export function TankerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tanker as TankerRequest | undefined;
  return start ? <TankerPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The four sliders: the filling, the chambers, the braking and the speed. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tanker.play.${key}`);
  const slider = (key: keyof Setup, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    min: range.lowest,
    max: range.highest,
    value: setup[key],
    onChange: (v: number) => onSetup({ ...setup, [key]: tenths(clamp(v, range.lowest, range.highest)) }),
  });
  const whole = (key: "chambers" | "speed_km_h", range: { lowest: number; highest: number }) => {
    const of = slider(key, range);
    return { ...of, digits: 0, onChange: (v: number) => of.onChange(Math.round(v)) };
  };
  const filled = (v: number) => FILL.step * Math.round(clamp(v, FILL.lowest, FILL.highest) / FILL.step);
  return (
    <>
      <SliderField
        label={p("fill")}
        hint={p("fill_hint")}
        unit="%"
        min={FILL.lowest}
        max={FILL.highest}
        step={FILL.step}
        digits={0}
        value={100 * setup.fill}
        onChange={(v) => onSetup({ ...setup, fill: filled(v) / 100 })}
      />
      <SliderField {...whole("chambers", CHAMBERS)} unit="" step={1} />
      <SliderField {...slider("brake_m_s2", BRAKE)} unit="m/s²" step={0.5} digits={1} />
      <SliderField {...whole("speed_km_h", SPEED)} unit="km/h" step={5} />
    </>
  );
}

/** The figures of this tank and this braking. */
function TankFigures({ setup, done }: { setup: Setup; done: Run }) {
  const { t } = useTranslation();
  const f = figures(setup);
  const settled = rest(setup);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.tanker.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("mass", f.mass_t, 1, "t"),
        tile("shift", settled.shift_m, 2, "m"),
        tile("moved", settled.moved_tm, 1, "t·m"),
        tile("solid", f.solid_kn, 0, "kN"),
        tile("peak", done.peak_kn, 0, "kN"),
        ...(f.period_s === null ? [] : [tile("period", f.period_s, 1, "s")]),
      ]}
    />
  );
}

function TankerPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { end_s: end } = figures(setup);
  const done = useMemo(() => run(setup), [setup]);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(1);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? 1 : speed);
    if (next < end) return setClock(next);
    if (!preview) setRunning(false);
    setClock(preview ? 0 : end);
  });

  /** The brake is touched; for a reader who asked for reduced motion, straight to the end. */
  const brake = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) brake();
    else setRunning(next);
  };
  /** Any change: the lorry drives evenly again, its milk level. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its filling, braking, speed and chambers.
  useCheckSetting("tanker", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <LorryView setup={setup} done={done} clock={clock ?? 0} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.tanker.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={brake}>
            {p("brake")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {WAYS.map(([key, fill]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...setup, fill: fill / 100 })}>
                {p(`ways.${key}`)}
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
            <MovedChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tanker.chart.moved_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PushChart setup={setup} done={done} clock={clock ?? 0} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tanker.chart.push_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders setup={setup} onSetup={change} />
          {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
          <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={roomOf(done, locale)}>
            {statusOf(t, setup, done, clock, locale)}
          </StatusLine>
          <TankFigures setup={setup} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
