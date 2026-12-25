import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlywheelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flywheel";
import { ExhibitFrame } from "./exhibit-frame";
import { FlywheelComputed, FlywheelModel, FlywheelTrick } from "./flywheel-sections";
import { LimitChart, SceneView } from "./flywheel-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BRAKE_M_S2,
  figures,
  isMaterial,
  MATERIALS,
  moment,
  rimSpeed,
  roundSeconds,
  STAND_S,
  type FlywheelFigures,
  type Material,
  type Setup,
} from "./simulate/flywheel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the ring in kg and cm, the tension in per cent, the train in t and km/h. */
const RING_KG = { lowest: 10, highest: 1000 } as const;
const RADIUS_CM = { lowest: 30, highest: 100 } as const;
const TENSION = { lowest: 10, highest: 100 } as const;
const TRAIN_T = { lowest: 20, highest: 400 } as const;
const SPEED = { lowest: 10, highest: 100 } as const;
/** The wheel is drawn this many times slower than it turns, or it would be a blur. */
const SLOWED = 200;
/** The preview begins this many seconds into the stop, the ring half full. */
const PREVIEW_FROM_S = 6;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The live run: seconds since the train began to brake, and how far the drawn wheel has turned, rad. */
interface Run {
  t: number;
  turned: number;
}

/** The moment a paused page shows: the train at the platform, the ring at its fullest. */
const atThePlatform = (s: Setup) => s.speed_kmh / 3.6 / BRAKE_M_S2 + STAND_S / 2;

/** `dt` on; after the last second the next train comes. */
function onward(s: Setup, { t, turned }: Run, dt: number): Run {
  const next = (t + dt) % roundSeconds(s);
  const omega = rimSpeed(moment(s, next).wheel_j, s.ring_kg) / s.radius_m;
  return { t: next, turned: (turned + (omega * dt) / SLOWED) % (2 * Math.PI) };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const asked = String(setting.material);
  return {
    material: isMaterial(asked) ? asked : current.material,
    ring_kg: settingNumber(setting, "ring_kg", current.ring_kg),
    radius_m: settingNumber(setting, "radius_m", current.radius_m),
    tension: settingNumber(setting, "tension", current.tension),
    train_t: settingNumber(setting, "train_t", current.train_t),
    speed_kmh: settingNumber(setting, "speed_kmh", current.speed_kmh),
  };
}

/**
 * Power kept in a wheel (`experiments.flywheel`): a train brakes into a spinning ring and leaves on
 * what the ring held; the reader chooses the ring and the train, from the browser port
 * (`simulate/flywheel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function FlywheelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flywheel as FlywheelRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="flywheel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flywheel.at.train")}</p>
          <p>{t("experiments.flywheel.at.wheel")}</p>
          <p>{t("experiments.flywheel.at.you")}</p>
        </>
      }
      whatHappens={<FlywheelModel />}
      computed={<FlywheelComputed />}
      sweetSpot={<FlywheelTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlywheelPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A train braking into a carbon ring, which takes the whole stop, for the overview. */
export function FlywheelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flywheel as FlywheelRequest | undefined;
  return start ? <FlywheelPlay setup={{ ...start, material: "carbon" }} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the ring takes the whole stop, and how fast the train is after it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: FlywheelFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.flywheel.play.status.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const back = n(shown.back_kmh, shown.back_kmh < 10 ? 1 : 0);
  // At the breaking point by the reader's own limit: said, since a full ring there has no margin left.
  const edge = setup.tension === 1 && shown.strain > 0.99 ? ` ${s("edge")}` : "";
  if (shown.taken >= 1) {
    return s("fits", { rpm: n(shown.rpm), strain: n(100 * shown.strain, shown.strain < 0.01 ? 2 : 0), back }) + edge;
  }
  const taken = Math.min(99, 100 * shown.taken);
  return s("full", { taken: n(taken, taken < 1 ? 2 : 0), back }) + edge;
}

/** The ring's mass, radius and allowed tension, the train's mass and speed. */
function FlywheelSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flywheel.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ring")}
        unit="kg"
        value={setup.ring_kg}
        min={RING_KG.lowest}
        max={RING_KG.highest}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("ring_hint")}
        onChange={(v) => onSetup({ ring_kg: clamp(v, RING_KG) })}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={setup.radius_m * 100}
        min={RADIUS_CM.lowest}
        max={RADIUS_CM.highest}
        step={1}
        digits={0}
        marks={[40]}
        hint={p("radius_hint")}
        onChange={(v) => onSetup({ radius_m: clamp(v, RADIUS_CM) / 100 })}
      />
      <SliderField
        label={p("tension")}
        unit="%"
        value={setup.tension * 100}
        min={TENSION.lowest}
        max={TENSION.highest}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("tension_hint")}
        onChange={(v) => onSetup({ tension: clamp(v, TENSION) / 100 })}
      />
      <SliderField
        label={p("train")}
        unit="t"
        value={setup.train_t}
        min={TRAIN_T.lowest}
        max={TRAIN_T.highest}
        step={5}
        digits={0}
        marks={[200]}
        hint={p("train_hint")}
        onChange={(v) => onSetup({ train_t: clamp(v, TRAIN_T) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={1}
        digits={0}
        marks={[38]}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ speed_kmh: clamp(v, SPEED) })}
      />
    </>
  );
}

/** What is seen in words, and the numbers of the setting. */
function FlywheelReadout({ setup, shown }: { setup: Setup; shown: FlywheelFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.flywheel.play.${key}`);
  const mj = (joules: number) => ({ value: joules / 1e6, digits: joules < 1e6 ? 3 : 1, unit: "MJ" });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "train_energy", label: p("train_energy"), ...mj(shown.train_j) },
          { key: "stored", label: p("stored"), ...mj(shown.stored_j) },
          { key: "rpm", label: p("rpm"), value: shown.rpm, digits: 0, unit: "1/min" },
          { key: "burst", label: p("burst"), value: shown.burst_rpm, digits: 0, unit: "1/min" },
          { key: "per_kg", label: p("per_kg"), value: shown.burst_j_kg / 1000, digits: 0, unit: "kJ/kg" },
          {
            key: "needed",
            label: p("needed"),
            value: shown.needed_kg,
            digits: shown.needed_kg < 10 ? 1 : 0,
            unit: "kg",
          },
          { key: "length", label: p("length"), value: shown.length_m, digits: 2, unit: "m", note: p("length_note") },
        ]}
      />
    </>
  );
}

function FlywheelPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [run, setRun] = useState<Run>(() => ({
    t: preview ? PREVIEW_FROM_S : running ? 0 : atThePlatform(setup),
    turned: 0,
  }));
  const shown = useMemo(() => figures(setup), [setup]);
  const now = moment(setup, run.t);

  useFrameLoop(running, (dt) => setRun((from) => onward(setup, from, dt)));

  /** Another ring or train: a running one goes on with it, a paused one is shown at the platform. */
  const take = (next: Setup) => {
    if (!running) setRun({ t: atThePlatform(next), turned: run.turned });
    onSetup?.(next);
  };
  const change = (next: Partial<Setup>) => take({ ...setup, ...next });

  // A check case's "Set it up": from the start of the stop, or at the platform while paused.
  useCheckSetting("flywheel", (setting) => {
    if (preview || !onSetup) return false;
    if (running) setRun({ t: 0, turned: run.turned });
    take(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} now={now} turned={run.turned} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.flywheel.play.${key}`);
  const fitting = Math.ceil(shown.needed_kg);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={shown.taken >= 1 || fitting > RING_KG.highest}
            onClick={() => change({ ring_kg: clamp(fitting, RING_KG) })}
          >
            {p("fit")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRun({ t: 0, turned: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Select
            label={p("material")}
            value={setup.material}
            onChange={(e) => {
              if (isMaterial(e.target.value)) change({ material: e.target.value });
            }}
          >
            {(Object.keys(MATERIALS) as Material[]).map((name) => (
              <option key={name} value={name}>
                {p(`materials.${name}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LimitChart setup={setup} wheel_j={now.wheel_j} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flywheel.chart.limit_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlywheelSliders setup={setup} onSetup={change} />
          <FlywheelReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
