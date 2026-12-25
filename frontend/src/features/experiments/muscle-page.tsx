import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MuscleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/muscle";
import { ExhibitFrame } from "./exhibit-frame";
import { MuscleComputed, MuscleModel, MuscleTrick } from "./muscle-sections";
import { CurvesChart, SceneView } from "./muscle-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { bestG, figures, HOLD_G, type MuscleFigures, type Setup } from "./simulate/muscle";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the weight, g, its way over the muscle's, and how curved the hyperbola is. */
const WEIGHT = { lowest: 1, highest: 150 } as const;
const GEAR = { lowest: 0.1, highest: 2 } as const;
const RATIOS = { lowest: 0.15, highest: 0.35 } as const;
/** How long the muscle strains at a weight it cannot move, s. */
const STRAIN_S = 1.5;
/** From this share of the greatest power on, the weight counts as the best. */
const TOP_SHARE = 0.99;
/** The preview's weights, the best one first, and how long each waits before and after its lift, s. */
const PREVIEW_G = [bestG(), 60, 5] as const;
const PREVIEW_WAIT = { before: 0.3, after: 1.2 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const within = (v: number, range: { lowest: number; highest: number }) => v >= range.lowest && v <= range.highest;

/**
 * Heavy goes slowly (`experiments.muscle`): one muscle lifts a weight over a wheel with two rims, from the
 * browser port (`simulate/muscle.ts`, held to the engine by `simulate.test.ts`), with Hill's curves of
 * speed and power. No route: the start comes with the defaults.
 */
export function MusclePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.muscle as MuscleRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="muscle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.muscle.at.muscle")}</p>
          <p>{t("experiments.muscle.at.puzzle")}</p>
          <p>{t("experiments.muscle.at.you")}</p>
        </>
      }
      whatHappens={<MuscleModel />}
      computed={<MuscleComputed />}
      sweetSpot={<MuscleTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MusclePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Three weights lifted one after the other, over and over, for the overview. */
export function MusclePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.muscle as MuscleRequest | undefined;
  return start ? <PreviewLifts start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The preview's clock: which weight's turn it is, and for how long; it opens with the first one halfway up. */
function PreviewLifts({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [{ turn, now }, setClock] = useState({ turn: 0, now: 0.5 });
  const setup: Setup = { ...start, weight_g: PREVIEW_G[turn], gear: 1 };
  const shown = figures(setup);
  useFrameLoop(running, (dt) => {
    const over = now + dt >= PREVIEW_WAIT.before + shown.lift_s + PREVIEW_WAIT.after;
    setClock(over ? { turn: (turn + 1) % PREVIEW_G.length, now: 0 } : { turn, now: now + dt });
  });
  return <SceneView setup={setup} shown={shown} t={Math.max(0, now - PREVIEW_WAIT.before)} />;
}

/** The weight, the wheel's rims and the muscle's curve. */
function MuscleSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.muscle.play.${key}`);
  return (
    <>
      <SliderField
        label={p("weight")}
        unit="g"
        value={setup.weight_g}
        min={WEIGHT.lowest}
        max={WEIGHT.highest}
        step={0.1}
        digits={1}
        hint={p("weight_hint")}
        onChange={(v) => onSetup({ weight_g: clamp(v, WEIGHT.lowest, WEIGHT.highest) })}
      />
      <SliderField
        label={p("gear")}
        unit=""
        value={setup.gear}
        min={GEAR.lowest}
        max={GEAR.highest}
        step={0.01}
        digits={2}
        marks={[1]}
        hint={p("gear_hint")}
        onChange={(v) => onSetup({ gear: clamp(v, GEAR.lowest, GEAR.highest) })}
      />
      <SliderField
        label={p("ratio")}
        unit=""
        value={setup.ratio}
        min={RATIOS.lowest}
        max={RATIOS.highest}
        step={0.01}
        digits={2}
        marks={[0.25]}
        hint={p("ratio_hint")}
        onChange={(v) => onSetup({ ratio: clamp(v, RATIOS.lowest, RATIOS.highest) })}
      />
    </>
  );
}

/** Which of the four sentences holds. */
function statusOf(shown: MuscleFigures): "stuck" | "best" | "light" | "heavy" {
  if (!shown.moves) return "stuck";
  if (shown.share >= TOP_SHARE) return "best";
  return shown.pull_g < shown.best_pull_g ? "light" : "heavy";
}

/** What the lift is like, in a sentence and in numbers. */
function MuscleReadout({ shown }: { shown: MuscleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.muscle.play.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const seconds = shown.lift_s < 1 ? 2 : 1;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.muscle.play.status.${statusOf(shown)}`, {
          pull: n(shown.pull_g, 1),
          hold: n(HOLD_G, 1),
          time: n(shown.lift_s, seconds),
          share: n(100 * shown.share, shown.share < 0.01 ? 1 : 0),
        })}
      </p>
      <Figures
        tiles={[
          { key: "power", label: p("power"), value: shown.power_mw, digits: 1, unit: "mW" },
          { key: "share", label: p("share"), value: 100 * shown.share, digits: 0, unit: "%", note: p("share_note") },
          {
            key: "time",
            label: p("time"),
            value: shown.moves ? shown.lift_s : null,
            digits: seconds,
            unit: "s",
            note: shown.moves ? undefined : p("never"),
          },
          { key: "rise", label: p("rise"), value: 10 * shown.rise_cm, digits: 1, unit: "mm" },
          { key: "work", label: p("work"), value: shown.work_mj, digits: 1, unit: "mJ" },
          { key: "best_weight", label: p("best_weight"), value: shown.best_weight_g, digits: 1, unit: "g" },
          { key: "best_gear", label: p("best_gear"), value: shown.best_gear, digits: 2 },
        ]}
      />
    </>
  );
}

/** The two buttons that go to the top: the best weight in this gear, the best gear for this weight. */
function MuscleChoices({ shown, onSetup }: { shown: MuscleFigures; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.muscle.play.${key}`);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={!within(shown.best_weight_g, WEIGHT)}
        onClick={() => onSetup({ weight_g: shown.best_weight_g })}
      >
        {p("take_weight")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={!within(shown.best_gear, GEAR)}
        onClick={() => onSetup({ gear: shown.best_gear })}
      >
        {p("take_gear")}
      </Button>
    </div>
  );
}

function MusclePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  // The weight stands on the floor until the reader lifts it.
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);
  const [now, setNow] = useState(0);
  const end = shown.moves ? shown.lift_s : STRAIN_S;

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, now + dt);
    setNow(next);
    if (next >= end) setRunning(false);
  });

  /** Another setup, the weight on the floor again. */
  const change = (next: Partial<Setup>) => {
    setNow(0);
    setRunning(false);
    onSetup({ ...setup, ...next });
  };
  const lift = () => {
    setNow(0);
    setRunning(true);
  };

  useCheckSetting("muscle", (setting) => {
    change({
      weight_g: settingNumber(setting, "weight_g", setup.weight_g),
      gear: settingNumber(setting, "gear", setup.gear),
      ratio: settingNumber(setting, "ratio", setup.ratio),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.muscle.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={lift}>
            {p("lift")}
          </Button>
          <RunPauseButton
            running={running}
            // At the top, the button lifts again.
            onRunningChange={(on: boolean) => (on && now >= end ? lift() : setRunning(on))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <MuscleChoices shown={shown} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} t={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurvesChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.muscle.chart.curves_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MuscleSliders setup={setup} onSetup={change} />
          <MuscleReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
