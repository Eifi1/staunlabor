import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { FusionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fusion";
import { ExhibitFrame } from "./exhibit-frame";
import { FusionComputed, FusionModel, FusionTrick } from "./fusion-sections";
import { HillView, PeakChart, PeakLegend } from "./fusion-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSITY_G_CM3,
  figures,
  HYDROGEN,
  pairKev,
  TEMP_MK,
  thermalKev,
  type Core,
  type CoreFigures,
} from "./simulate/fusion";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a pair is on the screen, seconds: in to its turn and out again. */
const PAIR_S = 2.4;
/** The buttons' cores beside the start's: the edge of the Sun's core, and its centre at 20 million kelvins. */
const EDGE: Core = { temp_mk: 10, density_g_cm3: 40, hydrogen: 0.7 };
const HOT_MK = 20;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Why the Sun does not go out (`experiments.fusion`): pairs of protons run at the hill of their
 * repulsion and turn back, from the browser port (`simulate/fusion.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FusionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fusion as FusionRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fusion"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fusion.at.heat")}</p>
          <p>{t("experiments.fusion.at.hill")}</p>
          <p>{t("experiments.fusion.at.you")}</p>
        </>
      }
      whatHappens={<FusionModel />}
      computed={<FusionComputed />}
      sweetSpot={<FusionTrick core={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FusionPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Pair after pair at the hill, for the overview. */
export function FusionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fusion as FusionRequest | undefined;
  return start ? <FusionPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The core's temperature, its density and how much of it is hydrogen. */
function FusionSliders({ core, onChange }: { core: Core; onChange: (next: Core) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fusion.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temp")}
        unit={p("temp_unit")}
        value={core.temp_mk}
        min={TEMP_MK[0]}
        max={TEMP_MK[1]}
        step={0.1}
        digits={1}
        marks={[EDGE.temp_mk, 15.7]}
        hint={p("temp_hint")}
        onChange={(v) => onChange({ ...core, temp_mk: clamp(v, TEMP_MK) })}
      />
      <SliderField
        label={p("density")}
        unit="g/cm³"
        value={core.density_g_cm3}
        min={DENSITY_G_CM3[0]}
        max={DENSITY_G_CM3[1]}
        step={1}
        digits={0}
        marks={[EDGE.density_g_cm3, 162]}
        hint={p("density_hint")}
        onChange={(v) => onChange({ ...core, density_g_cm3: clamp(v, DENSITY_G_CM3) })}
      />
      <SliderField
        label={p("hydrogen")}
        unit="%"
        value={100 * core.hydrogen}
        min={100 * HYDROGEN[0]}
        max={100 * HYDROGEN[1]}
        step={1}
        digits={0}
        marks={[34, 70]}
        hint={p("hydrogen_hint")}
        onChange={(v) => onChange({ ...core, hydrogen: clamp(v / 100, HYDROGEN) })}
      />
    </>
  );
}

/** As many decimals as a figure between a thousandth and some hundred thousand needs. */
function digitsOf(value: number): number {
  if (value >= 100) return 0;
  if (value >= 1) return 1;
  return value >= 0.1 ? 2 : 4;
}

function FusionTiles({ shown }: { shown: CoreFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fusion.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "power",
          label: p("power_tile"),
          value: shown.power_w_m3,
          digits: digitsOf(shown.power_w_m3),
          unit: "W",
        },
        {
          key: "wait",
          label: p("wait_tile"),
          value: shown.wait_gy,
          digits: digitsOf(shown.wait_gy),
          unit: p("wait_unit"),
        },
        { key: "mean", label: p("mean_tile"), value: shown.mean_kev, digits: 1, unit: "keV" },
        { key: "peak", label: p("peak_tile"), value: shown.peak_kev, digits: 1, unit: "keV" },
        { key: "one_in", label: p("one_in_tile"), value: shown.one_in, digits: 0, note: p("one_in_note") },
        { key: "noughts", label: p("noughts_tile"), value: shown.noughts, digits: 0, note: p("noughts_note") },
      ]}
    />
  );
}

/** What the reader is told: the cubic metre's heat against as much of people, and a proton's wait. */
function useStatus(shown: CoreFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const less = shown.person_times >= 1;
  return t(`experiments.fusion.play.status.${less ? "less" : "more"}`, {
    watts: formatNumber(shown.power_w_m3, digitsOf(shown.power_w_m3), locale),
    times: formatSig(less ? shown.person_times : 1 / shown.person_times, locale, 2),
    wait: formatSig(shown.wait_gy, locale, 2),
  });
}

function FusionPlay({ start, preview = false, paused = false }: { start: FusionRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [core, setCore] = useState<Core>(start);
  // Where nothing moves by itself, the first pair stands at its turn.
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : PAIR_S / 2));
  const shown = useMemo(() => figures(core), [core]);
  const status = useStatus(shown);
  const pair = Math.floor(clock / PAIR_S);

  useFrameLoop(running, (dt) => setClock((was) => was + dt));

  // A check case's "Set it up": its piece of the core.
  useCheckSetting("fusion", (setting) => {
    if (preview) return false;
    setCore({
      temp_mk: settingNumber(setting, "temp_mk", core.temp_mk),
      density_g_cm3: settingNumber(setting, "density_g_cm3", core.density_g_cm3),
      hydrogen: settingNumber(setting, "hydrogen", core.hydrogen),
    });
    return true;
  });

  const scene = (
    <HillView energy={pairKev(thermalKev(core.temp_mk), pair)} count={pair + 1} phase={(clock % PAIR_S) / PAIR_S} />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.fusion.play.${key}`);
  const choices = [
    { key: "centre", next: { ...start } },
    { key: "edge", next: EDGE },
    { key: "hot", next: { ...start, temp_mk: HOT_MK } },
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {choices.map(({ key, next }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => setCore(next)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PeakChart temp={core.temp_mk} />
            <PeakLegend />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fusion.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FusionSliders core={core} onChange={setCore} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FusionTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
