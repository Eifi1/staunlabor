import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LasercoolingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lasercooling";
import { ExhibitFrame } from "./exhibit-frame";
import { LasercoolingComputed, LasercoolingModel, LasercoolingTrick } from "./lasercooling-sections";
import { CloudView, kelvinParts, PushChart, useKelvin } from "./lasercooling-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ATOMS,
  BOLTZMANN,
  DETUNING,
  figures,
  kelvinOf,
  later,
  POWER,
  pushMS2,
  warmCloud,
  type AtomName,
  type Cloud,
  type Setup,
} from "./simulate/lasercooling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The cloud's random numbers: the same cloud at every start. */
const SEED = 19;
/** A second of the reader's is a millisecond of the cloud's, a thousand steps; the most steps a picture takes. */
const STEPS_PER_S = 1000;
const MOST_PER_FRAME = 60;
/** What "5 ms on" goes, in steps. */
const SKIP = 5000;
/** The preview: tuned to the coldest, a warm cloud again every six seconds. */
const PREVIEW_STEPS = 6000;
/** Braked this many times less well than a slow atom, the cloud is told to be too fast for the light. */
const FAST = 10;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A slider's value without the last bits its steps leave, so that naught is naught. */
const tidy = (v: number) => Math.round(v * 1000) / 1000 || 0;

/**
 * Cooling with light (`experiments.lasercooling`): sixty atoms where six laser beams cross, and a laser the reader
 * tunes below or above the colour they swallow, from the browser port (`simulate/lasercooling.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LasercoolingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lasercooling as LasercoolingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup: Setup | null = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="lasercooling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lasercooling.at.beams")}</p>
          <p>{t("experiments.lasercooling.at.colour")}</p>
          <p>{t("experiments.lasercooling.at.you")}</p>
        </>
      }
      whatHappens={<LasercoolingModel />}
      computed={<LasercoolingComputed />}
      sweetSpot={<LasercoolingTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LasercoolingPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A warm cloud braked at the coldest tuning, again and again, for the overview. */
export function LasercoolingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lasercooling as LasercoolingRequest | undefined;
  if (!start) return <PreviewPending />;
  return <LasercoolingPlay setup={{ ...start, detuning: figures(start).best_detuning }} preview paused={paused} />;
}

/**
 * Whether the light hardly brakes a cloud heated before: at its atoms' usual speed along one axis the push per speed
 * is a tenth or less of a slow atom's. Without this the page would promise the cold within a millisecond, while the
 * cloud on the drawing stays hot. The warm start is never so fast.
 */
function tooFast(setup: Setup, cloud: Cloud): boolean {
  const { brake_ms } = figures(setup);
  if (brake_ms === null) return false;
  const speed = Math.sqrt((BOLTZMANN * kelvinOf(setup, cloud)) / ATOMS[setup.atom][0]);
  return -pushMS2(setup, speed) * FAST < speed / (brake_ms / 1000);
}

/** What the reader is told: which side of the line the laser is on, and what comes of it for the cloud as it is. */
function useStatus(setup: Setup, cloud: Cloud): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const kelvin = useKelvin();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.lasercooling.play.status.${key}`, values);
  const f = figures(setup);
  if (setup.detuning === 0) return s("line");
  if (setup.detuning > 0) return s("above");
  if (tooFast(setup, cloud)) return s("fast");
  if (f.settled_k === null || f.settled_m_s === null || f.brake_ms === null) return s("near");
  return s("below", {
    kelvin: kelvin(f.settled_k),
    speed: formatNumber(100 * f.settled_m_s, 0, locale),
    time: formatNumber(f.brake_ms, 2, locale),
  });
}

/** The atom and the button that tunes to the coldest, above the views. */
function LasercoolingChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lasercooling.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("atom")}
        labelPlacement="above"
        size="sm"
        value={setup.atom}
        onChange={(atom: AtomName) => onSetup({ ...setup, atom })}
        options={[
          { value: "rubidium", label: p("rubidium") },
          { value: "sodium", label: p("sodium") },
        ]}
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onSetup({ ...setup, detuning: tidy(figures(setup).best_detuning) })}
      >
        {p("coldest")}
      </Button>
    </div>
  );
}

/** The laser's two sliders, what comes of them and the figures, in the column beside the views. */
function LasercoolingControls({
  setup,
  cloud,
  onSetup,
}: {
  setup: Setup;
  cloud: Cloud;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const status = useStatus(setup, cloud);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.lasercooling.play.${key}`, o);
  const f = figures(setup);
  const warmth = (key: string, kelvin: number | null, note?: string): Tile => ({
    key,
    label: p(key),
    ...(kelvin === null ? { value: null, digits: 0 } : kelvinParts(kelvin)),
    note,
  });
  return (
    <>
      <SliderField
        label={p("detuning")}
        unit=""
        value={setup.detuning}
        min={DETUNING[0]}
        max={DETUNING[1]}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p("detuning_hint")}
        onChange={(v) => onSetup({ ...setup, detuning: tidy(clamp(v, DETUNING)) })}
      />
      <SliderField
        label={p("power")}
        unit=""
        value={setup.power}
        min={POWER[0]}
        max={POWER[1]}
        step={0.02}
        digits={2}
        marks={[0.1]}
        hint={p("power_hint")}
        onChange={(v) => onSetup({ ...setup, power: tidy(clamp(v, POWER)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          warmth("now", kelvinOf(setup, cloud)),
          warmth("settles", f.settled_k, f.settled_k === null ? p("settles_none") : undefined),
          warmth("limit", f.limit_k),
          {
            key: "beside",
            label: p("beside"),
            value: f.detuning_mhz,
            digits: 1,
            unit: "MHz",
            note: p("beside_note", { width: formatNumber(f.width_mhz, 1, locale) }),
          },
          { key: "photons", label: p("photons"), value: f.photons_ms, digits: 0 },
          {
            key: "stop",
            label: p("stop"),
            value: f.stop_photons,
            digits: 0,
            note: p("stop_note", {
              time: formatNumber(f.stop_ms, 1, locale),
              way: formatNumber(100 * f.stop_m, 0, locale),
            }),
          },
        ]}
      />
    </>
  );
}

function LasercoolingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [cloud, setCloud] = useState<Cloud>(() => warmCloud(setup, SEED));

  useFrameLoop(running, (dt) => {
    const steps = Math.min(MOST_PER_FRAME, Math.round(dt * STEPS_PER_S));
    setCloud((now) => (preview && now.steps >= PREVIEW_STEPS ? warmCloud(setup, SEED) : later(setup, now, steps)));
  });

  /** A new tuning meets the cloud as it is; another atom is another cloud, warm again. */
  const change = (next: Setup) => {
    if (next.atom !== setup.atom) setCloud(warmCloud(next, SEED));
    onSetup?.(next);
  };

  // A check case's "Set it up": its atom, tuning and strength, on a warm cloud.
  useCheckSetting("lasercooling", (setting) => {
    if (preview || !onSetup) return false;
    const next: Setup = {
      atom: setting.atom === "sodium" ? "sodium" : "rubidium",
      detuning: settingNumber(setting, "detuning", setup.detuning),
      power: settingNumber(setting, "power", setup.power),
    };
    setCloud(warmCloud(next, SEED));
    onSetup(next);
    return true;
  });

  const scene = <CloudView setup={setup} cloud={cloud} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.lasercooling.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setCloud(warmCloud(setup, SEED))} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setCloud(later(setup, cloud, SKIP))}>
            {p("skip")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LasercoolingChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PushChart setup={setup} cloud={cloud} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lasercooling.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LasercoolingControls setup={setup} cloud={cloud} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
