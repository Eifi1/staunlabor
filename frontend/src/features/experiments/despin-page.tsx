import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DespinRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/despin";
import { DespinComputed, DespinModel, DespinTrick } from "./despin-sections";
import { SceneView, SpinChart, tidy } from "./despin-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CORD_M,
  INERTIA_KG_M2,
  RADIUS_M,
  SPIN_RPM,
  WEIGHT_KG,
  figures,
  moment,
  type DespinFigures,
  type Moment,
  type Setup,
} from "./simulate/despin";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The satellite is shown turning about this often a minute, or slower; and the weights are off within so many seconds
 *  of the page unless they take longer in real time. */
const SHOWN_RPM = 15;
const LONGEST_S = 15;
/** Once the satellite stands still and the weights are gone, the clock stops, after this many of its first turns. */
const REST_TURNS = 1;
/** The preview begins this far into the satellite's own time. */
const PREVIEW_FROM_S = 0.5;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** How many times slower than it is the satellite is shown. */
const slowerOf = (setup: Setup, shown: DespinFigures) =>
  Math.max(1, Math.min(setup.spin_rpm / SHOWN_RPM, LONGEST_S / shown.release_s));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    spin_rpm: n("spin_rpm"),
    cord_m: n("cord_m"),
    weight_kg: n("weight_kg"),
    inertia_kg_m2: n("inertia_kg_m2"),
    radius_m: n("radius_m"),
  };
}

/**
 * Two weights stop the satellite (`experiments.despin`): two weights on cords unwind from a spinning satellite and fly
 * off, from the browser port (`simulate/despin.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function DespinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.despin as DespinRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="despin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.despin.at.spin")}</p>
          <p>{t("experiments.despin.at.weights")}</p>
          <p>{t("experiments.despin.at.you")}</p>
        </>
      }
      whatHappens={<DespinModel />}
      computed={<DespinComputed />}
      sweetSpot={<DespinTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DespinPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The satellite stopped, again and again, for the overview. */
export function DespinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.despin as DespinRequest | undefined;
  if (!start) return <PreviewPending />;
  return <DespinPlay setup={{ ...start, cord_m: figures(start).stop_cord_m }} preview paused={paused} />;
}

/** What the reader is told: how fast the satellite turns now, and what became of it once the weights are off. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: DespinFigures,
  now: Moment,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const key = now.phase === "released" ? shown.ends : now.phase;
  return t(`experiments.despin.play.status.${key}`, {
    now: n(tidy(now.spin_rpm), 1),
    free: n(now.free_m, 2),
    left: n(Math.abs(shown.left_rpm), 1),
  });
}

/** The spin and the cords, then the weights and the satellite itself. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.despin.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cord")}
        unit="m"
        value={setup.cord_m}
        min={CORD_M[0]}
        max={CORD_M[1]}
        step={0.05}
        digits={2}
        hint={p("cord_hint")}
        onChange={(v) => onSetup({ cord_m: clamp(v, CORD_M) })}
      />
      <SliderField
        label={p("spin")}
        unit={p("rpm_unit")}
        value={setup.spin_rpm}
        min={SPIN_RPM[0]}
        max={SPIN_RPM[1]}
        step={1}
        digits={0}
        log
        marks={[60]}
        hint={p("spin_hint")}
        onChange={(v) => onSetup({ spin_rpm: clamp(v, SPIN_RPM) })}
      />
      <SliderField
        label={p("weight")}
        unit="g"
        value={setup.weight_kg * 1000}
        min={WEIGHT_KG[0] * 1000}
        max={WEIGHT_KG[1] * 1000}
        step={1}
        digits={0}
        log
        marks={[500]}
        hint={p("weight_hint")}
        onChange={(v) => onSetup({ weight_kg: clamp(v / 1000, WEIGHT_KG) })}
      />
      <SliderField
        label={p("inertia")}
        unit="kg·m²"
        value={setup.inertia_kg_m2}
        min={INERTIA_KG_M2[0]}
        max={INERTIA_KG_M2[1]}
        step={0.1}
        digits={1}
        log
        marks={[20]}
        hint={p("inertia_hint")}
        onChange={(v) => onSetup({ inertia_kg_m2: clamp(v, INERTIA_KG_M2) })}
      />
      <SliderField
        label={p("radius")}
        unit="m"
        value={setup.radius_m}
        min={RADIUS_M[0]}
        max={RADIUS_M[1]}
        step={0.01}
        digits={2}
        marks={[0.5]}
        hint={p("radius_hint")}
        onChange={(v) => onSetup({ radius_m: clamp(v, RADIUS_M) })}
      />
    </>
  );
}

/** What the setting comes to: the stopping cord first, then this run's end. */
function Tiles({ shown }: { shown: DespinFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.despin.play.${key}`);
  const rpm = { digits: 1, unit: p("rpm_unit") };
  return (
    <Figures
      tiles={[
        { key: "stop", label: p("stop_tile"), value: shown.stop_cord_m, digits: 2, unit: "m" },
        { key: "left", label: p("left_tile"), value: tidy(shown.left_rpm), ...rpm },
        { key: "unwound", label: p("unwound_tile"), value: tidy(shown.unwound_rpm), ...rpm },
        { key: "release", label: p("release_tile"), value: shown.release_s, digits: 2, unit: "s" },
        { key: "speed", label: p("speed_tile"), value: shown.weight_m_s, digits: 1, unit: "m/s" },
        { key: "momentum", label: p("momentum_tile"), value: 100 * shown.momentum_share, digits: 1, unit: "%" },
        { key: "energy", label: p("energy_tile"), value: 100 * shown.energy_share, digits: 1, unit: "%" },
        { key: "windings", label: p("windings_tile"), value: shown.windings, digits: 1 },
      ]}
    />
  );
}

function DespinPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(preview ? PREVIEW_FROM_S : 0);
  const shown = figures(setup);
  const now = moment(setup, seconds);
  const slower = slowerOf(setup, shown);
  const end = shown.release_s + (REST_TURNS * 60) / setup.spin_rpm;
  // A satellite left turning turns on; one that stands still has nothing more to show.
  const over = shown.ends === "still" && seconds >= end;

  useFrameLoop(running && (preview || !over), (dt) =>
    setSeconds((from) => (preview && from >= end ? 0 : from + dt / slower)),
  );

  /** Another setting begins again with the cords wound. */
  const take = (next: Setup) => {
    setSeconds(0);
    onSetup?.(next);
  };
  const change = (next: Partial<Setup>) => take({ ...setup, ...next });

  // A check case's "Set it up": its satellite, from the start.
  useCheckSetting("despin", (setting) => {
    if (preview || !onSetup) return false;
    take(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} now={now} slower={slower} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.despin.play.${key}`);
  const stop = shown.stop_cord_m;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={seconds > 0}
            disabled={over}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={now.phase === "released"}
            onClick={() => setSeconds(shown.release_s)}
          >
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpinChart setup={setup} t={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.despin.chart.spin_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Button
            variant="secondary"
            size="sm"
            disabled={stop < CORD_M[0] || stop > CORD_M[1] || setup.cord_m === stop}
            onClick={() => change({ cord_m: stop })}
          >
            {p("set_stop")}
          </Button>
          <Sliders setup={setup} onSetup={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, now, locale)}
          </p>
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
