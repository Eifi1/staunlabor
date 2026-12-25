import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CopierRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CopierComputed, CopierModel, CopierTrick } from "./copier-sections";
import { COPY_S, DischargeChart, SceneView, type Picture } from "./copier-views";
import { CHECKS } from "./checks/copier";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_BIAS_V,
  MOST_CHARGE_V,
  MOST_LIGHT_MJ,
  MOST_TONER_G_M2,
  THICKEST_UM,
  THINNEST_UM,
  figures,
  type CopierFigures,
  type Machine,
} from "./simulate/copier";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the preview rests on the finished copy, s. */
const PREVIEW_REST_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Pictures made of dust (`experiments.copier`): a photocopier's drum, charged, wiped by light and dusted, from the
 * browser port (`simulate/copier.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CopierPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.copier as CopierRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="copier"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.copier.at.drum")}</p>
          <p>{t("experiments.copier.at.page")}</p>
        </>
      }
      whatHappens={<CopierModel />}
      computed={<CopierComputed />}
      sweetSpot={<CopierTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CopierPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One copy after another, for the overview. */
export function CopierPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.copier as CopierRequest | undefined;
  return start ? <CopierPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function CopierSliders({ machine, onChange }: { machine: Machine; onChange: (next: Partial<Machine>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.copier.play.${key}`);
  return (
    <>
      <SliderField
        label={p("light")}
        unit="mJ/m²"
        value={machine.light_mj}
        min={0}
        max={MOST_LIGHT_MJ}
        step={0.1}
        digits={1}
        marks={[8]}
        hint={p("light_hint")}
        onChange={(v) => onChange({ light_mj: clamp(v, 0, MOST_LIGHT_MJ) })}
      />
      <SliderField
        label={p("charge")}
        unit="V"
        value={machine.charge_v}
        min={0}
        max={MOST_CHARGE_V}
        step={10}
        digits={0}
        marks={[700]}
        hint={p("charge_hint")}
        onChange={(v) => onChange({ charge_v: clamp(v, 0, MOST_CHARGE_V) })}
      />
      <SliderField
        label={p("bias")}
        unit="V"
        value={machine.bias_v}
        min={0}
        max={MOST_BIAS_V}
        step={10}
        digits={0}
        marks={[150]}
        hint={p("bias_hint")}
        onChange={(v) => onChange({ bias_v: clamp(v, 0, MOST_BIAS_V) })}
      />
      <SliderField
        label={p("layer")}
        unit="µm"
        value={machine.layer_um}
        min={THINNEST_UM}
        max={THICKEST_UM}
        step={1}
        digits={0}
        marks={[25]}
        hint={p("layer_hint")}
        onChange={(v) => onChange({ layer_um: clamp(v, THINNEST_UM, THICKEST_UM) })}
      />
    </>
  );
}

function CopierTiles({ machine, shown }: { machine: Machine; shown: CopierFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.copier.play.${key}`);
  const never = machine.bias_v >= machine.charge_v;
  return (
    <Figures
      tiles={[
        { key: "black_v", label: p("black_v"), value: shown.black.potential_v, digits: 0, unit: "V" },
        { key: "white_v", label: p("white_v"), value: shown.white.potential_v, digits: 0, unit: "V" },
        { key: "grains", label: p("grains"), value: shown.black.grains_mm2, digits: 0 },
        { key: "covered", label: p("covered"), value: 100 * shown.black.covered, digits: 0, unit: "%" },
        {
          key: "clean",
          label: p("clean"),
          value: shown.clean_mj,
          digits: 1,
          unit: "mJ/m²",
          note: never ? p("clean_never") : undefined,
        },
        { key: "yield", label: p("yield"), value: 100 * shown.yield_share, digits: 0 },
      ]}
    />
  );
}

/** What has become of the original's black and white, and of its greys where both came out right. */
function statusKey({ black, dark, pale, white }: CopierFigures): string {
  if (black.toner_g_m2 === 0) return "blank";
  if (white.toner_g_m2 === black.toner_g_m2) return "same";
  if (white.toner_g_m2 > 0) return "veil";
  if (black.toner_g_m2 < MOST_TONER_G_M2) return "weak";
  if (dark.toner_g_m2 === 0) return "bright";
  return pale.toner_g_m2 > 0 ? "greys" : "clean";
}

function useStatus(shown: CopierFigures, clock: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.copier.play.status.${key}`, o);
  if (clock < COPY_S / 2) return s("light");
  if (clock < COPY_S) return s("dust");
  const n = (v: number) => formatNumber(v, 0, locale);
  return s(statusKey(shown), {
    black: n(shown.black.potential_v),
    white: n(shown.white.potential_v),
    covered: n(100 * shown.black.covered),
  });
}

function CopierPlay({ start, preview = false, paused = false }: { start: CopierRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [machine, setMachine] = useState<Machine>(start);
  const [picture, setPicture] = useState<Picture>("house");
  // A reader who asked for reduced motion finds the copy made.
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : COPY_S));
  const done = clock >= COPY_S;

  useFrameLoop(running && (preview || !done), (dt) => {
    const next = clock + dt;
    if (preview) setClock(next > COPY_S + PREVIEW_REST_S ? 0 : next);
    else setClock(Math.min(COPY_S, next));
  });

  // A check case's "Set it up": the machine set, its copy made at once.
  useCheckSetting("copier", (setting) => {
    if (preview) return false;
    setMachine({
      charge_v: settingNumber(setting, "charge_v", machine.charge_v),
      light_mj: settingNumber(setting, "light_mj", machine.light_mj),
      bias_v: settingNumber(setting, "bias_v", machine.bias_v),
      layer_um: settingNumber(setting, "layer_um", machine.layer_um),
    });
    setClock(COPY_S);
    return true;
  });

  const shown = figures(machine);
  const status = useStatus(shown, clock);
  const scene = <SceneView machine={machine} picture={picture} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.copier.play.${key}`);
  /** Run on a finished copy makes another. */
  const runOn = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={runOn} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("picture")}
            labelPlacement="above"
            size="sm"
            value={picture}
            onChange={(v: Picture) => setPicture(v)}
            options={[
              { value: "house", label: p("picture_house") },
              { value: "steps", label: p("picture_steps") },
              { value: "ball", label: p("picture_ball") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DischargeChart machine={machine} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.copier.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CopierSliders machine={machine} onChange={(next) => setMachine({ ...machine, ...next })} />
          <CopierTiles machine={machine} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
