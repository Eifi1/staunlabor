import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OceanacidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oceanacid";
import { ExhibitFrame } from "./exhibit-frame";
import { OceanacidComputed, OceanacidModel, OceanacidTrick } from "./oceanacid-sections";
import { OmegaChart, SeaView, SHOWN_PPM } from "./oceanacid-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BEFORE_PPM, figures, type Sea, type SeaFigures } from "./simulate/oceanacid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The air of the highest and the lowest of the climate scenarios in 2100, ppm (Meinshausen and others 2020). */
const HIGH_PPM = 1135;
const LOW_PPM = 393;
/** How fast the run raises the carbon dioxide, ppm a second, and how long the preview shows its end, s. */
const RISE_PPM_S = 85;
const HOLD_S = 3;
/** The waters the buttons set, °C: near the poles and in the tropics. */
const POLAR_C = 0;
const TROPICAL_C = 25;
const TEMP_C = { lowest: 0, highest: 30 } as const;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The sea that turns more acidic (`experiments.oceanacid`): sea water under air with more and more
 * carbon dioxide and a bare shell in it, from the browser port (`simulate/oceanacid.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function OceanacidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oceanacid as OceanacidRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="oceanacid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oceanacid.at.tank")}</p>
          <p>{t("experiments.oceanacid.at.play")}</p>
        </>
      }
      whatHappens={<OceanacidModel />}
      computed={<OceanacidComputed />}
      sweetSpot={start ? <OceanacidTrick sea={start} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OceanacidPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cold sea from 1750's air to the highest scenario's, again and again, for the overview. */
export function OceanacidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  // It opens some way up, where the shell is already dissolving.
  const [clock, setClock] = useState(5);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data?.oceanacid) return <PreviewPending />;
  const into = clock % ((HIGH_PPM - BEFORE_PPM) / RISE_PPM_S + HOLD_S);
  const sea = { co2_ppm: Math.min(HIGH_PPM, BEFORE_PPM + RISE_PPM_S * into), temp_c: POLAR_C };
  return <SeaView sea={sea} shown={figures(sea)} />;
}

/** What the reader is told: how sour, how much carbonate, and what becomes of a bare shell. */
function statusOf(p: Say, shown: SeaFigures, locale: string): string {
  return p(shown.omega < 1 ? "status.dissolves" : "status.stands", {
    ph: formatNumber(shown.ph, 2, locale),
    times: formatNumber(shown.h_ratio, 2, locale),
    share: formatNumber(100 * shown.co3_ratio, 0, locale),
    omega: formatNumber(shown.omega, 2, locale),
  });
}

/** The airs of four years and the three waters, a button each. */
function OceanacidChoices({ sea, start, onSea }: { sea: Sea; start: Sea; onSea: (next: Sea) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oceanacid.play.${key}`);
  const airs = [
    { key: "y1750", ppm: BEFORE_PPM },
    { key: "y2025", ppm: start.co2_ppm },
    { key: "low", ppm: LOW_PPM },
    { key: "high", ppm: HIGH_PPM },
  ];
  const waters = [
    { key: "mean", temp: start.temp_c },
    { key: "polar", temp: POLAR_C },
    { key: "tropical", temp: TROPICAL_C },
  ];
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={p("airs")}>
        {airs.map(({ key, ppm }) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onSea({ ...sea, co2_ppm: ppm })}>
            {p(key)}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={p("waters")}>
        {waters.map(({ key, temp }) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onSea({ ...sea, temp_c: temp })}>
            {p(key)}
          </Button>
        ))}
      </div>
    </>
  );
}

function OceanacidControls({ sea, shown, onSea }: { sea: Sea; shown: SeaFigures; onSea: (next: Sea) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oceanacid.play.${key}`);
  return (
    <>
      <SliderField
        label={p("co2")}
        unit="ppm"
        value={sea.co2_ppm}
        min={SHOWN_PPM.lowest}
        max={SHOWN_PPM.highest}
        step={1}
        digits={0}
        marks={[BEFORE_PPM, HIGH_PPM]}
        hint={p("co2_hint")}
        onChange={(v) => onSea({ ...sea, co2_ppm: clamp(v, SHOWN_PPM.lowest, SHOWN_PPM.highest) })}
      />
      <SliderField
        label={p("temp")}
        unit="°C"
        value={sea.temp_c}
        min={TEMP_C.lowest}
        max={TEMP_C.highest}
        step={0.1}
        digits={1}
        marks={[18.35]}
        hint={p("temp_hint")}
        onChange={(v) => onSea({ ...sea, temp_c: clamp(v, TEMP_C.lowest, TEMP_C.highest) })}
      />
      <Figures
        tiles={[
          { key: "h", label: p("h_tile"), value: shown.h_nmol, digits: 1, unit: "nmol/kg" },
          { key: "carbon", label: p("carbon_tile"), value: shown.carbon_umol, digits: 0, unit: "µmol/kg" },
          { key: "co3", label: p("co3_tile"), value: shown.co3_umol, digits: 0, unit: "µmol/kg" },
          { key: "needed", label: p("needed_tile"), value: shown.needed_umol, digits: 0, unit: "µmol/kg" },
          { key: "tip", label: p("tip_tile"), value: shown.tip_ppm, digits: 0, unit: "ppm" },
        ]}
      />
    </>
  );
}

function OceanacidPlay({ start }: { start: Sea }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [sea, setSea] = useState(start);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(sea);
  const p: Say = (key, o) => t(`experiments.oceanacid.play.${key}`, o);

  useFrameLoop(running, (dt) => {
    const ppm = Math.min(HIGH_PPM, sea.co2_ppm + RISE_PPM_S * dt);
    setSea({ ...sea, co2_ppm: ppm });
    if (ppm >= HIGH_PPM) setRunning(false);
  });

  /** Runs on from the air set, or from 1750's where it already holds as much as the run's end. */
  const run = (on: boolean) => {
    if (on && sea.co2_ppm >= HIGH_PPM) setSea({ ...sea, co2_ppm: BEFORE_PPM });
    setRunning(on);
  };
  /** The reader's own setting, which ends a run. */
  const change = (next: Sea) => {
    setRunning(false);
    setSea(next);
  };

  // A check case's "Set it up": its air and its water.
  useCheckSetting("oceanacid", (setting) => {
    change({
      co2_ppm: settingNumber(setting, "co2_ppm", sea.co2_ppm),
      temp_c: settingNumber(setting, "temp_c", sea.temp_c),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={run}
            started={sea.co2_ppm > BEFORE_PPM && sea.co2_ppm !== start.co2_ppm}
          />
          <RestartButton onClick={() => setSea({ ...sea, co2_ppm: BEFORE_PPM })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <OceanacidChoices sea={sea} start={start} onSea={change} />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {running ? p("status.rising") : statusOf(p, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SeaView sea={sea} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <OmegaChart sea={sea} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oceanacid.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OceanacidControls sea={sea} shown={shown} onSea={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
