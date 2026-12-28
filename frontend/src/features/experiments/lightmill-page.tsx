import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LightmillRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lightmill";
import { ExhibitFrame } from "./exhibit-frame";
import { LightmillComputed, LightmillModel, LightmillTrick } from "./lightmill-sections";
import { forceDigits, PushChart, SceneView } from "./lightmill-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FRICTION_NNM,
  GAP_K,
  LIGHT_W_M2,
  PRESSURE_PA,
  spin,
  VANE_MM,
  type MillFigures,
  type Setup,
} from "./simulate/lightmill";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The fastest the wheel is drawn, turns a minute: four vanes pass three times a second, no faster, so nothing flickers. */
const DRAWN_RPM = 45;
/** Where the drawing starts: a black side and a mirror both in sight. */
const START_ANGLE = 0.6;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The wheel: its speed, turns a minute, above naught the black sides fleeing, and how far round it is drawn, rad. */
interface Wheel {
  rpm: number;
  angle: number;
}

/**
 * The light mill (`experiments.lightmill`): a wheel of four vanes in thin air, black on one side and mirrors on the other, from the browser
 * port (`simulate/lightmill.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LightmillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightmill as LightmillRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lightmill"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lightmill.at.bulb")}</p>
          <p>{t("experiments.lightmill.at.page")}</p>
        </>
      }
      whatHappens={<LightmillModel />}
      computed={<LightmillComputed />}
      sweetSpot={<LightmillTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LightmillPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel turning at its end speed, for the overview. */
export function LightmillPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightmill as LightmillRequest | undefined;
  return start ? <LightmillPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What moves the mill as it is set, or what keeps it still: it speaks of the end speed, so it does not change while the wheel gathers it. */
function useStatus(setup: Setup, shown: MillFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.lightmill.play.status.${key}`, values);
  const rpm = Math.abs(shown.rpm);
  const end = formatNumber(rpm, rpm < 1 ? 2 : 1, locale);
  if (setup.light_w_m2 === 0) return say("dark");
  if (shown.rpm > 0) {
    const times = shown.gas_nn / shown.light_nn;
    return say("flees", { times: formatNumber(times, times < 1.1 ? 3 : times < 10 ? 1 : 0, locale), rpm: end });
  }
  if (shown.rpm < 0) return say("light_wins", { rpm: end });
  // At rest: would another pressure help, and which way?
  const best = figures({ ...setup, pressure_pa: clamp(shown.best_pa, PRESSURE_PA) });
  if (best.rpm <= 0) return say("too_weak");
  return say(setup.pressure_pa < shown.best_pa ? "too_thin" : "too_dense");
}

/** The gas, the light and the wheel. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightmill.play.${key}`);
  const pa = setup.pressure_pa;
  return (
    <>
      <SliderField
        label={p("pressure")}
        unit="Pa"
        value={pa}
        min={PRESSURE_PA[0]}
        max={PRESSURE_PA[1]}
        step={0.001}
        digits={pa < 1 ? 3 : pa < 100 ? 1 : 0}
        log
        marks={[0.01, 0.1, 1, 10, 100]}
        hint={p("pressure_hint")}
        onChange={(v) => onChange({ pressure_pa: clamp(v, PRESSURE_PA) })}
      />
      <SliderField
        label={p("light")}
        unit="W/m²"
        value={setup.light_w_m2}
        min={LIGHT_W_M2[0]}
        max={LIGHT_W_M2[1]}
        step={10}
        digits={0}
        readoutClassName="w-40"
        hint={p("light_hint")}
        onChange={(v) => onChange({ light_w_m2: clamp(v, LIGHT_W_M2) })}
      />
      <SliderField
        label={p("gap")}
        unit="K"
        value={setup.gap_k}
        min={GAP_K[0]}
        max={GAP_K[1]}
        step={0.1}
        digits={1}
        marks={[0.5]}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_k: clamp(v, GAP_K) })}
      />
      <SliderField
        label={p("vane")}
        unit="mm"
        value={setup.vane_mm}
        min={VANE_MM[0]}
        max={VANE_MM[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("vane_hint")}
        onChange={(v) => onChange({ vane_mm: Math.round(clamp(v, VANE_MM)) })}
      />
      <SliderField
        label={p("friction")}
        unit="nN·m"
        value={setup.friction_nnm}
        min={FRICTION_NNM[0]}
        max={FRICTION_NNM[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("friction_hint")}
        onChange={(v) => onChange({ friction_nnm: clamp(v, FRICTION_NNM) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: MillFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.lightmill.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("gas", shown.gas_nn, forceDigits(shown.gas_nn), "nN"),
        tile("light", shown.light_nn, forceDigits(shown.light_nn), "nN"),
        tile("end", Math.abs(shown.rpm), 1, "1/min"),
        tile("settle", shown.settle_s, 0, "s"),
        tile("path", shown.free_path_mm, forceDigits(shown.free_path_mm), "mm"),
        tile("best", shown.best_pa, 1, "Pa"),
      ]}
    />
  );
}

function LightmillPlay({ start, preview = false, paused = false }: { start: LightmillRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [wheel, setWheel] = useState<Wheel>(() => ({ rpm: preview ? figures(start).rpm : 0, angle: START_ANGLE }));
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const rpm = spin(setup, wheel.rpm, dt);
    const drawn = clamp(rpm, [-DRAWN_RPM, DRAWN_RPM]);
    setWheel({ rpm, angle: (wheel.angle + (drawn * 2 * Math.PI * dt) / 60) % (2 * Math.PI) });
  });

  // A check case's "Set it up": its mill, already at its end speed.
  useCheckSetting("lightmill", (setting) => {
    if (preview) return false;
    const next = {
      pressure_pa: settingNumber(setting, "pressure_pa", setup.pressure_pa),
      light_w_m2: settingNumber(setting, "light_w_m2", setup.light_w_m2),
      gap_k: settingNumber(setting, "gap_k", setup.gap_k),
      vane_mm: settingNumber(setting, "vane_mm", setup.vane_mm),
      friction_nnm: settingNumber(setting, "friction_nnm", setup.friction_nnm),
    };
    setSetup(next);
    setWheel({ ...wheel, rpm: figures(next).rpm });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} angle={wheel.angle} rpm={wheel.rpm} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.lightmill.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={wheel.rpm !== 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setWheel({ rpm: 0, angle: START_ANGLE })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={Math.abs(wheel.rpm - shown.rpm) < 0.05}
            onClick={() => setWheel({ ...wheel, rpm: shown.rpm })}
          >
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <PushChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* Another mill: the wheel keeps its speed and heads for the new one. */}
          <Controls setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
