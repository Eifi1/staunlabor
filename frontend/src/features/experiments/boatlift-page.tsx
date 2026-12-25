import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BoatliftRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoatliftComputed, BoatliftModel, BoatliftTrick } from "./boatlift-sections";
import { EQUAL_T, PowerChart, SceneView } from "./boatlift-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/boatlift";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AREAS_M2,
  BOATS_T,
  EXTRAS_CM,
  HEIGHTS_M,
  figures,
  type Gates,
  type Lift,
  type LiftFigures,
} from "./simulate/boatlift";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a half-turn is drawn, s (the wheel's own takes four minutes), and the preview's round with its rest. */
const RUN_S = 8;
const PREVIEW_ROUND_S = 10;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

type Change = (next: Partial<Lift>) => void;

/** The lift a check case asks for, over the reader's. */
function liftFrom(current: Lift, setting: CheckSetting): Lift {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    rising_t: n("rising_t", current.rising_t),
    sinking_t: n("sinking_t", current.sinking_t),
    gates: setting.gates === "shut" ? "shut" : setting.gates === "open" ? "open" : current.gates,
    extra_cm: n("extra_cm", current.extra_cm),
    area_m2: n("area_m2", current.area_m2),
    height_m: n("height_m", current.height_m),
  };
}

/**
 * The boat that weighs nothing (`experiments.boatlift`): a wheel with a trough of water at each end of its arm, a boat
 * in one of them, and what the motors must bring, from the browser port (`simulate/boatlift.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BoatliftPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boatlift as BoatliftRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="boatlift"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.boatlift.at.wheel")}</p>
          <p>{t("experiments.boatlift.at.boat")}</p>
          <p>{t("experiments.boatlift.at.page")}</p>
        </>
      }
      whatHappens={<BoatliftModel />}
      computed={<BoatliftComputed />}
      sweetSpot={<BoatliftTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BoatliftPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel carrying its boat up, again and again, for the overview. */
export function BoatliftPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boatlift as BoatliftRequest | undefined;
  return start ? <BoatliftPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which trough is heavier, by how much, and what that asks of the motors. */
function useStatus(shown: LiftFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const more = Math.abs(shown.excess_t);
  const said = more < EQUAL_T ? "equal" : shown.excess_t < 0 ? "harder" : shown.motor_kwh >= 0 ? "helps" : "brakes";
  return t(`experiments.boatlift.play.status.${said}`, {
    load: formatNumber(shown.rising.load_t, 1, locale),
    more: formatNumber(more, 1, locale),
    kwh: formatNumber(Math.abs(shown.motor_kwh), 2, locale),
  });
}

/** How the boats get in, the boats, the water in the sinking trough, and the lift itself. */
function Controls({ lift, onChange }: { lift: Lift; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.boatlift.play.${key}`);
  const boat = (key: "rising_t" | "sinking_t") => (
    <SliderField
      label={p(key)}
      unit="t"
      value={lift[key]}
      min={BOATS_T[0]}
      max={BOATS_T[1]}
      step={1}
      digits={0}
      onChange={(v) => onChange({ [key]: clamp(v, BOATS_T) })}
    />
  );
  return (
    <>
      {boat("rising_t")}
      {boat("sinking_t")}
      <SliderField
        label={p("extra")}
        unit="cm"
        value={lift.extra_cm}
        min={EXTRAS_CM[0]}
        max={EXTRAS_CM[1]}
        step={0.1}
        digits={1}
        marks={[-3.7, 3.7]}
        hint={p("extra_hint")}
        onChange={(v) => onChange({ extra_cm: clamp(v, EXTRAS_CM) })}
      />
      <SliderField
        label={p("area")}
        unit="m²"
        value={lift.area_m2}
        min={AREAS_M2[0]}
        max={AREAS_M2[1]}
        step={1}
        digits={0}
        marks={[200]}
        hint={p("area_hint")}
        onChange={(v) => onChange({ area_m2: clamp(v, AREAS_M2) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={lift.height_m}
        min={HEIGHTS_M[0]}
        max={HEIGHTS_M[1]}
        step={0.1}
        digits={1}
        marks={[24]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHTS_M) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: LiftFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.boatlift.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "motor", label: p("motor"), value: shown.motor_kwh, digits: 2, unit: "kWh" },
        { key: "mean", label: p("mean"), value: shown.mean_kw, digits: 1, unit: "kW" },
        {
          key: "given",
          label: p("given"),
          value: Math.abs(shown.excess_t) < EQUAL_T ? 0 : shown.given_kwh,
          digits: 2,
          unit: "kWh",
        },
        { key: "lone", label: p("lone"), value: shown.lone_kwh, digits: 1, unit: "kWh" },
        { key: "boat", label: p("boat"), value: shown.boat_kwh, digits: 1, unit: "kWh" },
        { key: "free", label: p("free"), value: shown.free_cm, digits: 1, unit: "cm" },
      ]}
    />
  );
}

function BoatliftPlay({ start, preview = false, paused = false }: { start: BoatliftRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The wheel waits: first one looks at what the troughs weigh.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [lift, setLift] = useState<Lift>(start);
  const [turned, setTurned] = useState(0);
  const share = Math.min(1, (preview ? turned % PREVIEW_ROUND_S : turned) / RUN_S);
  const shown = figures(lift);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => {
    setTurned(turned + dt);
    if (!preview && turned + dt >= RUN_S) setRunning(false);
  });

  /** Starts or stops; after a whole half-turn it begins anew. */
  const run = (on: boolean) => {
    if (on && share >= 1) setTurned(0);
    setRunning(on);
  };

  // A check case's "Set it up": its boats and its water, the wheel at its start.
  useCheckSetting("boatlift", (setting) => {
    if (preview) return false;
    setRunning(false);
    setLift(liftFrom(lift, setting));
    setTurned(0);
    return true;
  });

  const scene = <SceneView lift={lift} shown={shown} share={share} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.boatlift.${key}`);
  const change: Change = (next) => setLift({ ...lift, ...next });
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={turned > 0} onRunningChange={run} />
          <RestartButton onClick={() => setTurned(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.gates")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={lift.gates}
            onChange={(gates: Gates) => change({ gates })}
            options={[
              { value: "open", label: p("play.gates_open") },
              { value: "shut", label: p("play.gates_shut") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PowerChart lift={lift} shown={shown} share={share} />
            <figcaption className="text-center text-caption text-muted">{p("power.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls lift={lift} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
