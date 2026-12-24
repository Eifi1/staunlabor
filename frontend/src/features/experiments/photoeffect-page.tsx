import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/photoeffect";
import { ExhibitFrame } from "./exhibit-frame";
import { PhotoeffectComputed, PhotoeffectModel, PhotoeffectTrick } from "./photoeffect-sections";
import { amperes, CurrentView, EnergyView, MOST_U, SceneView } from "./photoeffect-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  METALS,
  RED_MW,
  RED_NM,
  UV_MW,
  UV_NM,
  type PhotoeffectFigures,
  type Tube,
} from "./simulate/photoeffect";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the wavelength in nm, the power in mW, the work function in eV. */
const NM = { lowest: 200, highest: 700 } as const;
const MW = { lowest: 0.001, highest: 100 } as const;
const WORK = { lowest: 1.8, highest: 5 } as const;

/** Nearer to the metal's edge than this a step of the slider decides: the status says so instead of "0.0000 eV more". */
const AT_EDGE_EV = 0.0005;

type Metal = keyof typeof METALS;
const METAL_NAMES = Object.keys(METALS) as Metal[];

/** The page's two lamps, as what they set. */
const RED = { wavelength_nm: RED_NM, power_mw: RED_MW } as const;
const UV = { wavelength_nm: UV_NM, power_mw: UV_MW } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The tube a check case asks for, over the reader's. */
function tubeFrom(current: Tube, setting: CheckSetting): Tube {
  return {
    work_ev: settingNumber(setting, "work_ev", current.work_ev),
    wavelength_nm: settingNumber(setting, "wavelength_nm", current.wavelength_nm),
    power_mw: settingNumber(setting, "power_mw", current.power_mw),
    brake_v: settingNumber(setting, "brake_v", current.brake_v),
  };
}

/**
 * Light knocks electrons out (`experiments.photoeffect`): a metal plate in an
 * empty tube, light of any colour and brightness on it, and a voltage that brakes
 * the electrons: the colour decides whether any leave and how fast, the brightness
 * only how many. From the browser port (`simulate/photoeffect.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PhotoeffectPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.photoeffect as Tube | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="photoeffect"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.photoeffect.at.tube")}</p>
          <p>{t("experiments.photoeffect.at.play")}</p>
          <p>{t("experiments.photoeffect.at.real")}</p>
        </>
      }
      whatHappens={<PhotoeffectModel />}
      computed={<PhotoeffectComputed />}
      sweetSpot={<PhotoeffectTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PhotoeffectPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The weak ultraviolet lamp at work on zinc, for the overview. */
export function PhotoeffectPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.photoeffect as Tube | undefined;
  if (!start) return <PreviewPending />;
  return <PhotoeffectPlay start={{ ...start, ...UV }} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether one quantum is enough, and what becomes of the electrons. */
function statusOf(s: Say, tube: Tube, shown: PhotoeffectFigures, locale: string) {
  // Close to the edge two digits would show the same number twice.
  const digits = Math.abs(shown.over_ev) < 0.01 ? 4 : 2;
  const ev = (v: number) => formatNumber(v, digits, locale);
  const given = { quantum: ev(shown.quantum_ev), work: ev(tube.work_ev), over: ev(Math.abs(shown.over_ev)) };
  if (Math.abs(shown.over_ev) < AT_EDGE_EV) return s("edge", given);
  if (!shown.frees) return s("none", given);
  return `${s("enough", given)} ${s(tube.brake_v < shown.stop_v ? "arrive" : "turned", {})}`;
}

/** So many digits as the lamp's power needs: thousandths where it is weak. */
const powerDigits = (mw: number) => (mw < 0.1 ? 3 : mw < 10 ? 2 : 0);

/** A wait as one says it: seconds, minutes or hours. */
function waited(seconds: number) {
  if (seconds < 1) return { value: seconds, digits: 3, unit: "s" };
  if (seconds < 120) return { value: seconds, digits: 0, unit: "s" };
  if (seconds < 5400) return { value: seconds / 60, digits: 0, unit: "min" };
  return { value: seconds / 3600, digits: 1, unit: "h" };
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A great number as a figure before a power of ten: 1.28 and "·10¹²/s". */
function powerOfTen(n: number) {
  const exponent = Math.floor(Math.log10(n));
  const raised = [...String(exponent)].map((d) => SUPERSCRIPTS[Number(d)]).join("");
  return { value: n / 10 ** exponent, unit: `·10${raised}/s` };
}

/** The metal, the light and the braking voltage. */
function PhotoeffectSliders({ tube, edge, onTube }: { tube: Tube; edge: number; onTube: (next: Tube) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.photoeffect.play.${key}`);
  return (
    <>
      <SliderField
        label={p("colour")}
        unit="nm"
        value={tube.wavelength_nm}
        min={NM.lowest}
        max={NM.highest}
        step={0.1}
        digits={1}
        marks={[edge]}
        hint={p("colour_hint")}
        onChange={(v) => onTube({ ...tube, wavelength_nm: clamp(v, NM.lowest, NM.highest) })}
      />
      <SliderField
        label={p("power")}
        unit="mW"
        value={tube.power_mw}
        min={MW.lowest}
        max={MW.highest}
        step={0.001}
        digits={powerDigits(tube.power_mw)}
        log
        hint={p("power_hint")}
        onChange={(v) => onTube({ ...tube, power_mw: clamp(v, MW.lowest, MW.highest) })}
      />
      <SliderField
        label={p("brake")}
        unit="V"
        value={tube.brake_v}
        min={0}
        max={MOST_U}
        step={0.01}
        digits={2}
        hint={p("brake_hint")}
        onChange={(v) => onTube({ ...tube, brake_v: clamp(v, 0, MOST_U) })}
      />
      <SliderField
        label={p("work")}
        unit="eV"
        value={tube.work_ev}
        min={WORK.lowest}
        max={WORK.highest}
        step={0.01}
        digits={2}
        hint={p("work_hint")}
        onChange={(v) => onTube({ ...tube, work_ev: clamp(v, WORK.lowest, WORK.highest) })}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function PhotoeffectReadings({ tube, shown }: { tube: Tube; shown: PhotoeffectFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.photoeffect.play.${key}`, o);
  const current = amperes(shown.current_a);
  const wait = waited(shown.wave_wait_s);
  const quanta = powerOfTen(shown.quanta_per_s);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), tube, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "quantum", label: p("quantum_tile"), value: shown.quantum_ev, digits: 2, unit: "eV" },
          { key: "quanta", label: p("quanta_tile"), value: quanta.value, digits: 2, unit: quanta.unit },
          { key: "current", label: p("current_tile"), ...current },
          {
            key: "stop",
            label: p("stop_tile"),
            value: shown.frees ? shown.stop_v : null,
            digits: 2,
            unit: "V",
            note: shown.frees ? p("speed_note", { v: formatNumber(shown.speed_km_s, 0, locale) }) : undefined,
          },
          { key: "edge", label: p("edge_tile"), value: shown.edge_nm, digits: 1, unit: "nm" },
          { key: "wait", label: p("wait_tile"), ...wait },
        ]}
      />
    </>
  );
}

function PhotoeffectPlay({ start, preview = false, paused = false }: { start: Tube } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tube, setTube] = useState(start);
  const [clock, setClock] = useState(0);
  const shown = figures(tube);

  useFrameLoop(running, (dt) => setClock((s) => s + dt));

  // A check case's "Set it up": its metal, light and voltage.
  useCheckSetting("photoeffect", (setting) => {
    if (preview) return false;
    setTube(tubeFrom(tube, setting));
    return true;
  });

  const scene = <SceneView tube={tube} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.photoeffect.play.${key}`);
  const metal = METAL_NAMES.find((name) => METALS[name] === tube.work_ev) ?? "";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button variant="secondary" size="sm" onClick={() => setTube({ ...tube, ...RED })}>
            {p("red")}
          </Button>
          <Button size="sm" onClick={() => setTube({ ...tube, ...UV })}>
            {p("uv")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Metal | "">
            label={p("metal")}
            labelPlacement="above"
            size="sm"
            value={metal}
            onChange={(name) => name && setTube({ ...tube, work_ev: METALS[name] })}
            options={METAL_NAMES.map((name) => ({ value: name, label: p(`metals.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyView tube={tube} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.photoeffect.energy.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurrentView tube={tube} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.photoeffect.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PhotoeffectSliders tube={tube} edge={shown.edge_nm} onTube={setTube} />
          <PhotoeffectReadings tube={tube} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
