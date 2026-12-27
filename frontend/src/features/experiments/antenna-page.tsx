import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AntennaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AntennaComputed, AntennaModel, AntennaTrick } from "./antenna-sections";
import { AerialView, SERVICE_NAMES, SERVICES, ShareChart, type Service } from "./antenna-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/antenna";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  FREQUENCY_MHZ,
  RESONANT_WAVES,
  share,
  wavelengthM,
  WAVES,
  type AntennaFigures,
  type Setup,
} from "./simulate/antenna";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's rod grows from a seventh of a wave to three quarters and back, each way in so many seconds. */
const PREVIEW = { from: 0.15, to: 0.75, seconds: 6 };
/** From this share on the rod is said to fit. */
const FITS = 0.85;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The setup with its rod kept to what the model reckons at that frequency. */
function kept(setup: Setup): Setup {
  const wave = wavelengthM(setup.frequency_mhz);
  return { ...setup, length_m: clamp(setup.length_m, WAVES[0] * wave, WAVES[1] * wave) };
}

/** As many digits as a share in per cent needs to be more than a nought, three at most. */
const shareDigits = (part: number) => (part < 5e-6 ? 0 : part < 0.001 ? 3 : part < 0.1 ? 1 : 0);

/**
 * How long an aerial has to be (`experiments.antenna`): a rod in a radio wave, from the browser port (`simulate/antenna.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AntennaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antenna as AntennaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="antenna"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.antenna.at.rod")}</p>
          <p>{t("experiments.antenna.at.you")}</p>
        </>
      }
      whatHappens={<AntennaModel />}
      computed={<AntennaComputed />}
      sweetSpot={<AntennaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AerialPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The rod growing through the length that swings along, and back, for the overview. */
export function AntennaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antenna as AntennaRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (2 * PREVIEW.seconds)));
  if (!start) return <PreviewPending />;
  const way = 1 - Math.abs(1 - clock / PREVIEW.seconds);
  const waves = PREVIEW.from + (PREVIEW.to - PREVIEW.from) * way;
  return <AerialView setup={{ ...start, length_m: waves * wavelengthM(start.frequency_mhz) }} />;
}

/** Which of the status lines holds. */
function statusKey(f: AntennaFigures): string {
  if (f.loaded) return "coil";
  if (Math.abs(f.waves - 1) < 0.05) return "full";
  if (f.waves > 1) return f.waves > 1.2 && f.share >= 0.5 ? "three" : "long";
  if (f.share >= FITS) return "fits";
  return f.waves < RESONANT_WAVES ? "short" : "long";
}

function Status({ f }: { f: AntennaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (part: number) => formatNumber(100 * part, shareDigits(part), locale);
  const values: Record<string, string> = { got: percent(f.share), bare: percent(share(f.waves)) };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.antenna.play.status.${statusKey(f)}`, values)}
    </p>
  );
}

function Tiles({ f }: { f: AntennaFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antenna.play.${key}`);
  const cm = (metres: number) => ({ value: 100 * metres, digits: metres < 1 ? 1 : 0, unit: "cm" });
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share"), value: 100 * f.share, digits: shareDigits(f.share), unit: "%" },
        {
          key: "heat",
          label: p("heat"),
          value: f.loaded ? 100 * f.heat : null,
          digits: 0,
          unit: "%",
          note: f.loaded ? undefined : p("no_coil"),
        },
        { key: "waves", label: p("waves"), value: f.waves, digits: 2 },
        { key: "wave", label: p("wave"), ...cm(f.wavelength_m) },
        { key: "fit", label: p("fit_long"), ...cm(f.resonant_m) },
        { key: "radiation", label: p("radiation"), value: f.radiation_ohm, digits: 1, unit: "Ω" },
        { key: "reactance", label: p("reactance"), value: f.reactance_ohm, digits: 0, unit: "Ω" },
      ]}
    />
  );
}

/** The frequency's and the length's sliders; the length's ends go with the wave. */
function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antenna.play.${key}`);
  const wave = wavelengthM(setup.frequency_mhz);
  return (
    <>
      <SliderField
        label={p("length")}
        unit="cm"
        value={100 * setup.length_m}
        min={100 * WAVES[0] * wave}
        max={100 * WAVES[1] * wave}
        step={0.1}
        digits={1}
        log
        hint={p("length_hint")}
        onChange={(v) => onChange({ ...setup, length_m: v / 100 })}
      />
      <SliderField
        label={p("frequency")}
        unit="MHz"
        value={setup.frequency_mhz}
        min={FREQUENCY_MHZ[0]}
        max={FREQUENCY_MHZ[1]}
        step={1}
        digits={0}
        log
        hint={p("frequency_hint")}
        onChange={(v) => onChange({ ...setup, frequency_mhz: clamp(Math.round(v), ...FREQUENCY_MHZ) })}
      />
    </>
  );
}

function AerialPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const f = useMemo(() => figures(setup), [setup]);
  const change = (next: Setup) => setSetup(kept(next));
  const p = (key: string) => t(`experiments.antenna.play.${key}`);

  // A check case's "Set it up": its frequency, its rod, its coil.
  useCheckSetting("antenna", (setting) => {
    change({
      frequency_mhz: clamp(settingNumber(setting, "frequency_mhz", setup.frequency_mhz), ...FREQUENCY_MHZ),
      length_m: settingNumber(setting, "length_m", setup.length_m),
      coil: setting.coil === "on",
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button variant="secondary" size="sm" onClick={() => change({ ...setup, length_m: f.resonant_m })}>
          {p("fit")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("service")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={SERVICE_NAMES.find((name) => SERVICES[name] === setup.frequency_mhz) ?? ""}
            onChange={(name: string) => change({ ...setup, frequency_mhz: SERVICES[name as Service] })}
            options={SERVICE_NAMES.map((name) => ({ value: name, label: p(`services.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <AerialView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.antenna.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status f={f} />
          <Sliders setup={setup} onChange={change} />
          <Switch
            label={p("coil")}
            description={p("coil_hint")}
            checked={setup.coil}
            onCheckedChange={(coil) => change({ ...setup, coil })}
          />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
