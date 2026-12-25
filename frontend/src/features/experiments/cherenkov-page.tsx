import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CherenkovRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CherenkovComputed, CherenkovModel, CherenkovTrick } from "./cherenkov-sections";
import { ConeView } from "./cherenkov-views";
import { CHECKS } from "./checks/cherenkov";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ENERGIES_MEV, INDICES, WATER, figures, type CherenkovFigures, type Setup } from "./simulate/cherenkov";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the flight is drawn, seconds, and how long the preview shows its end. */
const FLIGHT_S = 5;
const PREVIEW_REST_S = 3;
/** Two speeds nearer than this, as shares of light's, are written with more digits. */
const CLOSE = 0.002;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The blue glow in the water (`experiments.cherenkov`): an electron, the waves that run out from its way
 * and the cone they pile up in once it is faster than light is there, from the browser port
 * (`simulate/cherenkov.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function CherenkovPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cherenkov as CherenkovRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cherenkov"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cherenkov.at.pool")}</p>
          <p>{t("experiments.cherenkov.at.page")}</p>
        </>
      }
      whatHappens={<CherenkovModel />}
      computed={<CherenkovComputed />}
      sweetSpot={<CherenkovTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CherenkovPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The electron and its cone, again and again, for the overview. */
export function CherenkovPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cherenkov as CherenkovRequest | undefined;
  return start ? <CherenkovPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which is faster here, the electron or the light. */
function useStatus(shown: CherenkovFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const digits = Math.abs(shown.beta - shown.light) < CLOSE ? 3 : 1;
  const percent = (share: number) => formatNumber(100 * share, digits, locale);
  return t(`experiments.cherenkov.play.status.${shown.angle_deg === null ? "slow" : "fast"}`, {
    electron: percent(shown.beta),
    light: percent(shown.light),
  });
}

function CherenkovSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cherenkov.play.${key}`);
  return (
    <>
      <SliderField
        label={p("energy")}
        unit="MeV"
        value={setup.energy_mev}
        min={ENERGIES_MEV[0]}
        max={ENERGIES_MEV[1]}
        step={0.01}
        digits={2}
        log
        marks={[figures(setup).threshold_mev, 1]}
        hint={p("energy_hint")}
        // To the hundredth the field shows, so that two speeds never look the same beside "faster".
        onChange={(v) => onChange({ energy_mev: clamp(Math.round(v * 100) / 100, ENERGIES_MEV[0], ENERGIES_MEV[1]) })}
      />
      <SliderField
        label={p("index")}
        unit=""
        value={setup.index}
        min={INDICES[0]}
        max={INDICES[1]}
        step={0.01}
        digits={2}
        marks={[WATER, 1.5]}
        hint={p("index_hint")}
        onChange={(v) => onChange({ index: clamp(v, INDICES[0], INDICES[1]) })}
      />
    </>
  );
}

function CherenkovTiles({ shown }: { shown: CherenkovFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cherenkov.play.${key}`);
  const none = shown.angle_deg === null ? p("none") : undefined;
  return (
    <Figures
      tiles={[
        { key: "beta", label: p("beta"), value: 100 * shown.beta, digits: 1, unit: "%" },
        { key: "light", label: p("light"), value: 100 * shown.light, digits: 1, unit: "%" },
        { key: "lead", label: p("lead"), value: shown.lead, digits: 3 },
        { key: "threshold", label: p("threshold"), value: shown.threshold_mev, digits: 3, unit: "MeV" },
        { key: "angle", label: p("angle"), value: shown.angle_deg, digits: 1, unit: "°", note: none },
        { key: "photons", label: p("photons"), value: shown.photons_cm, digits: 0, note: none },
      ]}
    />
  );
}

function CherenkovPlay({ start, preview = false, paused = false }: { start: CherenkovRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // Whoever wants no motion sees the electron at the end of its way, the cone whole.
  const [setup, setSetup] = useState<Setup>(() => (preview || startsRunning() ? start : { ...start, passed: 1 }));
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const status = useStatus(shown);
  const over = setup.passed >= 1;

  useFrameLoop(running, (dt) => {
    if (!over) setSetup({ ...setup, passed: Math.min(1, setup.passed + dt / FLIGHT_S) });
    else if (!preview) setRunning(false);
    else if (rested < PREVIEW_REST_S) setRested(rested + dt);
    else {
      setRested(0);
      setSetup({ ...setup, passed: 0 });
    }
  });

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && over) change({ passed: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its energy and index, the electron at the end of its way.
  useCheckSetting("cherenkov", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      energy_mev: settingNumber(setting, "energy_mev", setup.energy_mev),
      index: settingNumber(setting, "index", setup.index),
      passed: settingNumber(setting, "passed", 1),
    });
    return true;
  });

  const scene = <ConeView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.cherenkov.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={setup.passed > 0 && !over} />
          <RestartButton onClick={() => change({ passed: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CherenkovSliders setup={setup} onChange={change} />
          <CherenkovTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
