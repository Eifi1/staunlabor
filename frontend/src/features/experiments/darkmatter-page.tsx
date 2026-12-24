import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DarkmatterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DarkmatterComputed, DarkmatterModel, DarkmatterTrick } from "./darkmatter-sections";
import { CurveChart, GalaxyView } from "./darkmatter-views";
import { CHECKS } from "./checks/darkmatter";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CORE_KPC,
  figures,
  fit,
  HALO_KM_S,
  MODES,
  RINGS,
  STARS,
  starsNeeded,
  turns,
  type Mode,
  type Model,
  type RingFigures,
} from "./simulate/darkmatter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Millions of years a second on the screen. */
const MYR_PER_S = 60;
/** The run's end: the outermost ring once round. */
const [EDGE_KPC, EDGE_KM_S] = RINGS[RINGS.length - 1];
const END_MYR = 1 / turns(EDGE_KPC, EDGE_KM_S, 1);
/** Where the pairs stand for a reader who asked for reduced motion, and where the preview starts. */
const STILL_MYR = 400;
const PREVIEW_MYR = 300;
/** The weight of the stars that would do for the outermost ring, on the slider's step. */
const HEAVY = Math.round(10 * starsNeeded(RINGS.length)) / 10;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Too fast at the edge (`experiments.darkmatter`): the galaxy NGC 3198 from above, its measured speeds
 * against those its stars and gas, a halo of dark matter or another law would hold, from the browser port
 * (`simulate/darkmatter.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function DarkmatterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.darkmatter as DarkmatterRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="darkmatter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.darkmatter.at.galaxy")}</p>
          <p>{t("experiments.darkmatter.at.speeds")}</p>
          <p>{t("experiments.darkmatter.at.you")}</p>
        </>
      }
      whatHappens={<DarkmatterModel />}
      computed={<DarkmatterComputed />}
      sweetSpot={<DarkmatterTrick stars={start?.stars ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DarkmatterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The galaxy turning, what is seen falling behind, for the overview. */
export function DarkmatterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.darkmatter as DarkmatterRequest | undefined;
  return start ? <DarkmatterPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the weighed ring against the model, and how far off the model is over all rings. */
function useStatus(shown: RingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 1, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.darkmatter.play.status.${key}`, values);
  const off = shown.model_km_s - shown.measured_km_s;
  const how = Math.abs(off) <= shown.error_km_s ? "level" : off < 0 ? "slow" : "fast";
  const ring = s(how, {
    r: n(shown.r_kpc),
    measured: n(shown.measured_km_s),
    error: n(shown.error_km_s),
    model: n(shown.model_km_s),
  });
  return `${ring} ${s("miss", { miss: n(shown.miss) })}`;
}

/** What holds the galaxy together: what is seen, a halo besides, or another law. */
function DarkmatterChoice({ model, onChange }: { model: Model; onChange: (next: Model) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkmatter.play.${key}`);
  return (
    <ToggleGroup
      label={p("kind")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={model.mode}
      onChange={(mode: Mode) => onChange({ ...model, mode })}
      options={MODES.map((mode) => ({ value: mode, label: p(mode) }))}
    />
  );
}

/** The ring that is weighed, the stars' weight and, where there is one, the halo. */
function DarkmatterSliders({ model, onChange }: { model: Model; onChange: (next: Model) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkmatter.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ring")}
        unit=""
        value={model.ring}
        min={1}
        max={RINGS.length}
        step={1}
        digits={0}
        hint={p("ring_hint")}
        onChange={(v) => onChange({ ...model, ring: Math.round(clamp(v, [1, RINGS.length])) })}
      />
      <SliderField
        label={p("stars")}
        unit=""
        value={model.stars}
        min={STARS[0]}
        max={STARS[1]}
        step={0.1}
        digits={1}
        marks={[0.5, HEAVY]}
        hint={p("stars_hint")}
        onChange={(v) => onChange({ ...model, stars: clamp(v, STARS) })}
      />
      {model.mode === "halo" && (
        <>
          <SliderField
            label={p("halo_speed")}
            unit="km/s"
            value={model.halo_km_s}
            min={HALO_KM_S[0]}
            max={HALO_KM_S[1]}
            step={1}
            digits={0}
            hint={p("halo_speed_hint")}
            onChange={(v) => onChange({ ...model, halo_km_s: clamp(v, HALO_KM_S) })}
          />
          <SliderField
            label={p("core")}
            unit="kpc"
            value={model.core_kpc}
            min={CORE_KPC[0]}
            max={CORE_KPC[1]}
            step={0.1}
            digits={1}
            hint={p("core_hint")}
            onChange={(v) => onChange({ ...model, core_kpc: clamp(v, CORE_KPC) })}
          />
        </>
      )}
    </>
  );
}

function DarkmatterTiles({ model, shown }: { model: Model; shown: RingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkmatter.play.${key}`);
  const suns = p("suns");
  const halo = { key: "halo", label: p("halo_tile"), value: shown.halo_gsun, digits: 1, unit: suns };
  return (
    <Figures
      tiles={[
        { key: "measured", label: p("measured_tile"), value: shown.measured_km_s, digits: 1, unit: "km/s" },
        { key: "alone", label: p("alone_tile"), value: shown.seen_km_s, digits: 1, unit: "km/s" },
        { key: "pull", label: p("pull_tile"), value: shown.pull, digits: 1, unit: "×", note: p("pull_note") },
        { key: "mass", label: p("mass_tile"), value: shown.mass_gsun, digits: 1, unit: suns },
        { key: "light", label: p("light_tile"), value: shown.seen_gsun, digits: 1, unit: suns },
        ...(model.mode === "halo" ? [halo] : []),
        { key: "miss", label: p("miss_tile"), value: shown.miss, digits: 1, unit: p("bars") },
        { key: "lap", label: p("lap_tile"), value: shown.lap_myr, digits: 0, unit: p("myr") },
      ]}
    />
  );
}

function DarkmatterPlay({ start, preview = false, paused = false }: { start: DarkmatterRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [model, setModel] = useState<Model>(start);
  const [myr, setMyr] = useState(() => (preview ? PREVIEW_MYR : startsRunning() ? 0 : STILL_MYR));
  const shown = useMemo(() => figures(model), [model]);
  const status = useStatus(shown);

  // On the page the run ends with the outermost ring once round; the preview begins again.
  useFrameLoop(running, (dt) => {
    const next = myr + dt * MYR_PER_S;
    if (next < END_MYR) {
      setMyr(next);
    } else if (preview) {
      setMyr(0);
    } else {
      setMyr(END_MYR);
      setRunning(false);
    }
  });
  const run = (on: boolean) => {
    if (on && myr >= END_MYR) setMyr(0);
    setRunning(on);
  };

  // A check case's "Set it up": what holds, how heavy the stars, the halo and the ring.
  useCheckSetting("darkmatter", (setting) => {
    if (preview) return false;
    setModel({
      mode: MODES.find((mode) => mode === setting.mode) ?? model.mode,
      stars: settingNumber(setting, "stars", model.stars),
      halo_km_s: settingNumber(setting, "halo_km_s", model.halo_km_s),
      core_kpc: settingNumber(setting, "core_kpc", model.core_kpc),
      ring: settingNumber(setting, "ring", model.ring),
    });
    return true;
  });

  const scene = <GalaxyView model={model} myr={myr} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.darkmatter.play.${key}`);
  const fitted = () => {
    const [halo_km_s, core_kpc] = fit(model.stars);
    setModel({ ...model, mode: "halo", halo_km_s, core_kpc });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setMyr(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setModel({ ...model, mode: "seen", stars: HEAVY })}>
            {p("heavy")}
          </Button>
          <Button variant="secondary" size="sm" onClick={fitted}>
            {p("fit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <DarkmatterChoice model={model} onChange={setModel} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveChart model={model} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.darkmatter.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DarkmatterSliders model={model} onChange={setModel} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DarkmatterTiles model={model} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
