import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DustcycloneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dustcyclone";
import { DustcycloneComputed, DustcycloneModel, DustcycloneTrick } from "./dustcyclone-sections";
import { CatchChart, CycloneView } from "./dustcyclone-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_L_S,
  CYCLONES,
  DUST_KG_M3,
  figures,
  GRAIN_UM,
  WIDE_CM,
  type DustcycloneFigures,
  type Setup,
} from "./simulate/dustcyclone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview shows the page's cyclone and then small ones that share its air, some seconds each. */
const PREVIEW = { each: 9, small: { cyclones: 12, wide_cm: 3 } } as const;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));
const setupOf = ({ grain_um, cyclones, wide_cm, air_l_s, dust_kg_m3 }: DustcycloneRequest): Setup => ({
  grain_um,
  cyclones,
  wide_cm,
  air_l_s,
  dust_kg_m3,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    grain_um: n("grain_um"),
    cyclones: n("cyclones"),
    wide_cm: n("wide_cm"),
    air_l_s: n("air_l_s"),
    dust_kg_m3: n("dust_kg_m3"),
  };
}

/**
 * The vacuum cleaner without a bag (`experiments.dustcyclone`): air whirls down a cone and throws its dust to the wall, and many small
 * cyclones catch finer dust than one large one, from the browser port (`simulate/dustcyclone.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DustcyclonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dustcyclone as DustcycloneRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="dustcyclone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dustcyclone.at.pot")}</p>
          <p>{t("experiments.dustcyclone.at.play")}</p>
        </>
      }
      whatHappens={<DustcycloneModel />}
      computed={<DustcycloneComputed />}
      sweetSpot={<DustcycloneTrick start={start && setupOf(start)} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DustcyclonePlay start={setupOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** One large cyclone and then one of twelve small ones, for the overview. */
export function DustcyclonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dustcyclone as DustcycloneRequest | undefined;
  return start ? <DustcyclonePlay start={setupOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what stays in the cyclones, or why the model says nothing. */
function useStatus(shown: DustcycloneFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.dustcyclone.play.status.${key}`, o);
  const one = (v: number) => formatNumber(v, 1, locale);
  if (shown.state === "calm") return s("calm");
  if (shown.state === "gale" || shown.caught === null)
    return s("gale", { speed: formatNumber(shown.speed_m_s, 0, locale) });
  if (100 * shown.caught < 0.1) return s("least");
  if (100 * (1 - shown.caught) < 0.1) return s("clean");
  const caught = Math.round(1000 * shown.caught) / 10;
  return s("works", { caught: one(caught), escaped: one(100 - caught) });
}

function tilesOf(p: (key: string) => string, shown: DustcycloneFigures): Tile[] {
  const note = shown.state === "works" ? undefined : p("no_model");
  return [
    { key: "cut", label: p("cut_tile"), value: shown.cut_um, digits: 2, unit: "µm", note },
    { key: "speed", label: p("speed_tile"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
    { key: "pull", label: p("pull_tile"), value: shown.pull_g, digits: shown.pull_g < 10 ? 1 : 0, unit: "g" },
    { key: "pressure", label: p("pressure_tile"), value: shown.pressure_pa, digits: 0, unit: "Pa", note },
    { key: "power", label: p("power_tile"), value: shown.power_w, digits: 1, unit: "W", note },
  ];
}

/** The grains, the cyclones, the air and the dust, what comes of it in words, and the figures. */
function DustcycloneControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: DustcycloneFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dustcyclone.play.${key}`);
  const status = useStatus(shown);
  return (
    <>
      <SliderField
        label={p("grain")}
        unit="µm"
        value={setup.grain_um}
        min={GRAIN_UM[0]}
        max={GRAIN_UM[1]}
        step={0.1}
        digits={1}
        log
        hint={p("grain_hint")}
        onChange={(v) => onSetup({ ...setup, grain_um: within(...GRAIN_UM, v) })}
      />
      <SliderField
        label={p("cyclones")}
        unit=""
        value={setup.cyclones}
        min={CYCLONES[0]}
        max={CYCLONES[1]}
        step={1}
        digits={0}
        hint={p("cyclones_hint")}
        onChange={(v) => onSetup({ ...setup, cyclones: within(...CYCLONES, Math.round(v)) })}
      />
      <SliderField
        label={p("wide")}
        unit="cm"
        value={setup.wide_cm}
        min={WIDE_CM[0]}
        max={WIDE_CM[1]}
        step={0.1}
        digits={1}
        log
        hint={p("wide_hint")}
        onChange={(v) => onSetup({ ...setup, wide_cm: within(...WIDE_CM, v) })}
      />
      <SliderField
        label={p("air")}
        unit="L/s"
        value={setup.air_l_s}
        min={AIR_L_S[0]}
        max={AIR_L_S[1]}
        step={1}
        digits={0}
        log
        hint={p("air_hint")}
        onChange={(v) => onSetup({ ...setup, air_l_s: within(...AIR_L_S, Math.round(v)) })}
      />
      <SliderField
        label={p("dust")}
        unit="kg/m³"
        value={setup.dust_kg_m3}
        min={DUST_KG_M3[0]}
        max={DUST_KG_M3[1]}
        step={10}
        digits={0}
        hint={p("dust_hint")}
        readoutClassName="w-36"
        onChange={(v) => onSetup({ ...setup, dust_kg_m3: within(...DUST_KG_M3, Math.round(v)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, shown)} />
    </>
  );
}

function DustcyclonePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [clock, setClock] = useState(0);

  useFrameLoop(running, (dt) => setClock((seconds) => seconds + dt));

  // A check case's "Set it up": its cyclones and its dust.
  useCheckSetting("dustcyclone", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  if (preview) {
    const small = clock % (2 * PREVIEW.each) >= PREVIEW.each;
    return <CycloneView setup={small ? { ...setup, ...PREVIEW.small } : setup} clock={clock} />;
  }

  const p = (key: string) => t(`experiments.dustcyclone.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CycloneView setup={setup} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CatchChart rows={[setup]} dot={setup} label={t("experiments.dustcyclone.view_catch")} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dustcyclone.chart.catch_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DustcycloneControls setup={setup} shown={figures(setup)} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
