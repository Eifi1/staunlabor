import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TrebuchetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/trebuchet";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  airPath,
  figures,
  HOOK_STEP_DEG,
  run,
  swing,
  type Setup,
  type State,
  type ThrowFigures,
} from "./simulate/trebuchet";
import { SIDE } from "./stage";
import { TrebuchetComputed, TrebuchetModel, TrebuchetTrick } from "./trebuchet-sections";
import { EnergyChart, FlightChart, SceneView, type Shot } from "./trebuchet-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the weight, t, the ball, kg, the sling, m, the hook, degrees. */
const WEIGHT = { lowest: 3, highest: 10 } as const;
const BALL = { lowest: 10, highest: 100 } as const;
const SLING = { lowest: 3, highest: 6 } as const;
const HOOK = { lowest: 0, highest: 90 } as const;
/** Until the hook lets go the clock runs at a quarter of the real speed; the flight is in real time. */
const SLOW = 0.25;
/** The preview throws again this long after the ball has gone, s. */
const PREVIEW_AFTER_S = 1.5;
/** A throw within this share of the best one is called a good one. */
const GOOD = 0.9;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The live throw: its time in seconds and how the machine stands. */
interface Run {
  t: number;
  y: State;
}

const worked = (setup: Setup): Shot => {
  const moments = run(setup);
  return { setup, moments, shown: figures(setup, moments), flown: airPath(setup, moments[moments.length - 1].y) };
};
const loaded = ({ moments }: Shot): Run => moments[0];
const released = ({ moments }: Shot): Run => moments[moments.length - 1];
const landing = ({ shown }: Shot) => shown.release_s + shown.flight_s;

/** `dt` real seconds on: slowly along the worked-out throw, then the machine swinging on as the ball flies. */
function onward(shot: Shot, from: Run, dt: number): Run {
  const { release_s } = shot.shown;
  if (from.t < release_s) {
    const t = from.t + SLOW * dt;
    if (t >= release_s) return released(shot);
    const moment = shot.moments.filter((m) => m.t <= t).at(-1) ?? shot.moments[0];
    return { t, y: moment.y };
  }
  const t = Math.min(from.t + dt, Math.max(from.t, landing(shot)));
  return t > from.t ? { t, y: swing(shot.setup, from.y, t - from.t) } : from;
}

/**
 * The falling weight that throws (`experiments.trebuchet`): a trebuchet whose weight, ball, sling and
 * hook the reader sets, thrown in slow motion from the browser port (`simulate/trebuchet.ts`, held to
 * the engine by `simulate.test.ts`), with the flight and where the energy is. No route: the start
 * comes with the defaults.
 */
export function TrebuchetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.trebuchet as TrebuchetRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="trebuchet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.trebuchet.at.machine")}</p>
          <p>{t("experiments.trebuchet.at.puzzle")}</p>
          <p>{t("experiments.trebuchet.at.you")}</p>
        </>
      }
      whatHappens={<TrebuchetModel />}
      computed={<TrebuchetComputed />}
      sweetSpot={<TrebuchetTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrebuchetPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The machine throwing over and over, for the overview. */
export function TrebuchetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trebuchet as TrebuchetRequest | undefined;
  return start ? <TrebuchetPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far, or that the hook lets go too early or too late. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  { hook_deg }: Setup,
  shown: ThrowFigures,
  locale: string,
) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string) =>
    t(`experiments.trebuchet.play.status.${key}`, {
      range: n(Math.abs(shown.range_m)),
      best: n(shown.best_range_m),
      fell: n(shown.fell_m, 1),
    });
  if (shown.range_m < 0) return s("back");
  if (shown.range_m >= GOOD * shown.best_range_m) return s("good");
  return s(hook_deg < shown.best_hook_deg ? "early" : "late");
}

/** The weight, the ball, the sling and the hook. */
function TrebuchetSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trebuchet.play.${key}`);
  return (
    <>
      <SliderField
        label={p("hook")}
        unit="°"
        value={setup.hook_deg}
        min={HOOK.lowest}
        max={HOOK.highest}
        step={HOOK_STEP_DEG}
        digits={1}
        hint={p("hook_hint")}
        onChange={(v) => onSetup({ hook_deg: clamp(v, HOOK.lowest, HOOK.highest) })}
      />
      <SliderField
        label={p("ball")}
        unit="kg"
        value={setup.ball_kg}
        min={BALL.lowest}
        max={BALL.highest}
        step={1}
        digits={0}
        hint={p("ball_hint")}
        onChange={(v) => onSetup({ ball_kg: clamp(v, BALL.lowest, BALL.highest) })}
      />
      <SliderField
        label={p("weight")}
        unit="t"
        value={setup.weight_kg / 1000}
        min={WEIGHT.lowest}
        max={WEIGHT.highest}
        step={0.01}
        digits={2}
        hint={p("weight_hint")}
        onChange={(v) => onSetup({ weight_kg: Math.round(1000 * clamp(v, WEIGHT.lowest, WEIGHT.highest)) })}
      />
      <SliderField
        label={p("sling")}
        unit="m"
        value={setup.sling_m}
        min={SLING.lowest}
        max={SLING.highest}
        step={0.01}
        digits={2}
        hint={p("sling_hint")}
        onChange={(v) => onSetup({ sling_m: clamp(v, SLING.lowest, SLING.highest) })}
      />
    </>
  );
}

/** What the throw does, in a sentence and in numbers. */
function TrebuchetReadout({ setup, shown }: { setup: Setup; shown: ThrowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.trebuchet.play.${key}`);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "range", label: p("range"), value: shown.range_m, digits: 0, unit: "m" },
          { key: "air", label: p("air"), value: shown.air_range_m, digits: 0, unit: "m" },
          { key: "speed", label: p("speed"), value: shown.speed, digits: 1, unit: "m/s" },
          { key: "climb", label: p("climb"), value: shown.climb_deg, digits: 0, unit: "°" },
          { key: "share", label: p("share"), value: 100 * shown.efficiency, digits: 0, unit: "%" },
          { key: "pull", label: p("pull"), value: shown.pull, digits: 0, unit: "×", note: p("pull_note") },
          { key: "top", label: p("top"), value: shown.weight_top, digits: 1, unit: "m/s" },
          { key: "end", label: p("end"), value: shown.weight_speed, digits: 1, unit: "m/s" },
        ]}
      />
    </>
  );
}

function TrebuchetPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  // The machine stands loaded until the reader lets it go.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const shot = useMemo(() => worked(setup), [setup]);
  const [now, setNow] = useState<Run>(() => loaded(shot));
  const end = landing(shot);

  useFrameLoop(running, (dt) => {
    if (preview && now.t > shot.shown.release_s + PREVIEW_AFTER_S) {
      setNow(loaded(shot));
      return;
    }
    const next = onward(shot, now, dt);
    setNow(next);
    if (!preview && next.t >= end) setRunning(false);
  });

  /** Another machine: shown at the moment its hook lets go, the way of the ball drawn behind it. */
  const show = (wanted: Setup) => {
    setNow(released(worked(wanted)));
    setRunning(false);
    onSetup?.(wanted);
  };

  useCheckSetting("trebuchet", (setting) => {
    if (preview || !onSetup) return false;
    show({
      weight_kg: settingNumber(setting, "weight_kg", setup.weight_kg),
      ball_kg: settingNumber(setting, "ball_kg", setup.ball_kg),
      sling_m: settingNumber(setting, "sling_m", setup.sling_m),
      hook_deg: settingNumber(setting, "hook_deg", setup.hook_deg),
    });
    return true;
  });

  const scene = <SceneView shot={shot} t={now.t} y={now.y} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.trebuchet.play.${key}`);
  const throwIt = () => {
    setNow(loaded(shot));
    setRunning(true);
  };
  const bestHook = shot.shown.best_hook_deg;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={throwIt}>
            {p("throw")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.hook_deg === bestHook}
            onClick={() => show({ ...setup, hook_deg: bestHook })}
          >
            {p("best")}
          </Button>
          <RunPauseButton
            running={running}
            // Landed, the button throws again.
            onRunningChange={(on: boolean) => (on && now.t >= end ? throwIt() : setRunning(on))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FlightChart shot={shot} t={now.t} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.trebuchet.chart.flight_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyChart shot={shot} t={now.t} y={now.y} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.trebuchet.chart.energy_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TrebuchetSliders setup={setup} onSetup={(next) => show({ ...setup, ...next })} />
          <TrebuchetReadout setup={setup} shown={shot.shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
