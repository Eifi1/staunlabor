import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { JetengineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/jetengine";
import { ExhibitFrame } from "./exhibit-frame";
import { JetengineComputed, JetengineModel, JetengineTrick } from "./jetengine-sections";
import { EngineView, PowerView } from "./jetengine-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BYPASS, figures, FUEL_KG_S, type JetFigures, type Setup } from "./simulate/jetengine";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: air round the core for each part through it, the speed in km/h, the fuel in kg/s. */
const RATIO = [0, 15] as const;
const SPEED = [0, 1000] as const;
const FUEL = [0.2, 1.2] as const;
/** The three fans to choose from: none, the page's engine's, a wide one of today. */
const FANS = [
  { key: "bare", bypass: 0 },
  { key: "page", bypass: BYPASS },
  { key: "wide", bypass: 11 },
] as const;
/** Mach 0.80 at 35 000 feet, where the data file gives the engine's fuel in cruise. */
const CRUISE_KM_H = 854;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The engine a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { bypass: n("bypass"), speed_km_h: n("speed_km_h"), fuel_kg_s: n("fuel_kg_s") };
}

/**
 * What a jet engine pushes against (`experiments.jetengine`): an engine cut open, the air streaming
 * in and out faster, and the push that follows, from the browser port (`simulate/jetengine.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function JetenginePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jetengine as JetengineRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="jetengine"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jetengine.at.engine")}</p>
          <p>{t("experiments.jetengine.at.play")}</p>
        </>
      }
      whatHappens={<JetengineModel />}
      computed={<JetengineComputed />}
      sweetSpot={<JetengineTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JetenginePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The engine at full power on the ground, for the overview. */
export function JetenginePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jetengine as JetengineRequest | undefined;
  return start ? <JetenginePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The line the reader is told: the air, its speeds and the push. */
function useStatus(setup: Setup, shown: JetFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const state = `${setup.speed_km_h > 0 ? "flight" : "ground"}_${setup.bypass > 0 ? "fan" : "bare"}`;
  return t(`experiments.jetengine.play.status.${state}`, {
    air: n(shown.air_kg_s),
    in: n(shown.in_m_s),
    out: n(shown.out_m_s),
    push: n(shown.thrust_n / 1000),
    bare: n(shown.bare_n / 1000),
    share: n(100 * shown.share),
  });
}

/** The fan, the flight speed and the fuel. */
function JetengineSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jetengine.play.${key}`);
  return (
    <>
      <SliderField
        label={p("bypass")}
        unit=""
        value={setup.bypass}
        min={RATIO[0]}
        max={RATIO[1]}
        step={0.01}
        digits={2}
        marks={[BYPASS]}
        hint={p("bypass_hint")}
        onChange={(v) => onChange({ bypass: clamp(v, RATIO) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_km_h}
        min={SPEED[0]}
        max={SPEED[1]}
        step={1}
        digits={0}
        marks={[CRUISE_KM_H]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_km_h: clamp(v, SPEED) })}
      />
      <SliderField
        label={p("fuel")}
        unit="kg/s"
        value={setup.fuel_kg_s}
        min={FUEL[0]}
        max={FUEL[1]}
        step={0.01}
        digits={2}
        marks={[FUEL_KG_S]}
        hint={p("fuel_hint")}
        onChange={(v) => onChange({ fuel_kg_s: clamp(v, FUEL) })}
      />
    </>
  );
}

function JetengineTiles({ shown }: { shown: JetFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jetengine.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "push", label: p("push_tile"), value: shown.thrust_n / 1000, digits: 1, unit: "kN" },
        { key: "air", label: p("air_tile"), value: shown.air_kg_s, digits: 0, unit: "kg/s" },
        { key: "gain", label: p("gain_tile"), value: shown.out_m_s - shown.in_m_s, digits: 0, unit: "m/s" },
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
        { key: "sfc", label: p("sfc_tile"), value: shown.sfc_g_kn_s, digits: 1, unit: "g/(kN·s)" },
        { key: "bare", label: p("bare_tile"), value: shown.bare_n / 1000, digits: 1, unit: "kN" },
      ]}
    />
  );
}

function JetenginePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [clock, setClock] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  // A check case's "Set it up": its fan, speed and fuel.
  useCheckSetting("jetengine", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <EngineView setup={setup} shown={shown} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.jetengine.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button variant="secondary" size="sm" onClick={() => change({ speed_km_h: 0 })}>
            {p("ground")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ speed_km_h: CRUISE_KM_H })}>
            {p("cruise")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {FANS.map(({ key, bypass }) => (
            <Button
              key={key}
              variant={setup.bypass === bypass ? "default" : "secondary"}
              size="sm"
              aria-pressed={setup.bypass === bypass}
              onClick={() => change({ bypass })}
            >
              {p(`fans.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PowerView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.jetengine.power.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <JetengineSliders setup={setup} onChange={change} />
          <JetengineTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
