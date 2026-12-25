import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElectronmicroscopeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import {
  ElectronmicroscopeComputed,
  ElectronmicroscopeModel,
  ElectronmicroscopeTrick,
} from "./electronmicroscope-sections";
import { ScenesView, SizesView } from "./electronmicroscope-views";
import { CHECKS } from "./checks/electronmicroscope";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  KILOVOLTS,
  LIGHT_NM,
  OPENING_MRAD,
  SPECIMENS,
  figures,
  isLens,
  isSpecimen,
  type LensKey,
  type Look,
  type LookFigures,
} from "./simulate/electronmicroscope";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: one thing after another under both microscopes, how long each, seconds. */
const TOUR = ["flu", "dna", "bacterium", "mosaic"] as const;
const TOUR_S = 2.5;
/** How near to the best opening the two discs count as alike, a tenth of a mrad being the slider's grain. */
const ALIKE = 0.03;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Seeing without light (`experiments.electronmicroscope`): seven things from a hair to two atoms under a
 * light microscope and an electron microscope at once, from the browser port
 * (`simulate/electronmicroscope.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function ElectronmicroscopePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electronmicroscope as ElectronmicroscopeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="electronmicroscope"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electronmicroscope.at.waves")}</p>
          <p>{t("experiments.electronmicroscope.at.page")}</p>
        </>
      }
      whatHappens={<ElectronmicroscopeModel />}
      computed={<ElectronmicroscopeComputed />}
      sweetSpot={<ElectronmicroscopeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MicroscopesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One thing after another, in light and with electrons. */
export function ElectronmicroscopePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electronmicroscope as ElectronmicroscopeRequest | undefined;
  return start ? <Tour start={start} paused={paused} /> : <PreviewPending />;
}

function Tour({ start, paused }: { start: Look; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const look: Look = { ...start, specimen: TOUR[Math.floor(clock / TOUR_S) % TOUR.length] };
  return <ScenesView look={look} shown={figures(look)} />;
}

/** What each microscope shows of the thing, and what holds the electron lens back. */
function useStatus(look: Look, shown: LookFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) =>
    t(`experiments.electronmicroscope.play.status.${key}`, values);
  const detail = (nm: number) => formatNumber(nm, nm < 1 ? 2 : nm < 10 ? 1 : 0, locale);
  const off = look.opening_mrad / shown.best_mrad - 1;
  const limit = Math.abs(off) < ALIKE ? "best" : off < 0 ? "narrow" : "wide";
  return [
    s("light", { detail: detail(shown.light.detail_nm), seen: s(`seen.${shown.light.seen}`) }),
    s("electrons", { detail: detail(shown.electrons.detail_nm), seen: s(`seen.${shown.electrons.seen}`) }),
    s(limit),
  ].join(" ");
}

function MicroscopeTiles({ shown }: { shown: LookFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electronmicroscope.play.${key}`);
  const fine = shown.electrons.detail_nm;
  return (
    <Figures
      tiles={[
        { key: "wave", label: p("wave"), value: shown.wave_pm, digits: 2, unit: "pm" },
        { key: "shorter", label: p("shorter"), value: shown.shorter, digits: 0 },
        { key: "light", label: p("light_detail"), value: shown.light.detail_nm, digits: 0, unit: "nm" },
        { key: "electrons", label: p("electron_detail"), value: fine, digits: fine < 1 ? 3 : 1, unit: "nm" },
        { key: "finer", label: p("finer"), value: shown.finer, digits: shown.finer < 10 ? 1 : 0 },
        { key: "spread", label: p("spread"), value: shown.spread_nm, digits: 3, unit: "nm" },
        { key: "error", label: p("error"), value: shown.error_nm, digits: 3, unit: "nm" },
        { key: "best", label: p("best"), value: shown.best_mrad, digits: 1, unit: "mrad" },
      ]}
    />
  );
}

/** What the reader sets: the thing, the light's colour, the voltage, the lens and how far it is open. */
function Controls({
  look,
  shown,
  onChange,
}: {
  look: Look;
  shown: LookFigures;
  onChange: (next: Partial<Look>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electronmicroscope.play.${key}`);
  return (
    <>
      <Select
        label={p("thing")}
        value={look.specimen}
        onChange={(e) => isSpecimen(e.target.value) && onChange({ specimen: e.target.value })}
      >
        {Object.keys(SPECIMENS).map((key) => (
          <option key={key} value={key}>
            {t(`experiments.electronmicroscope.sizes.${key}`)}
          </option>
        ))}
      </Select>
      <SliderField
        label={p("colour")}
        unit="nm"
        value={look.light_nm}
        min={LIGHT_NM[0]}
        max={LIGHT_NM[1]}
        step={10}
        digits={0}
        hint={p("colour_hint")}
        onChange={(v) => onChange({ light_nm: clamp(v, LIGHT_NM) })}
      />
      <SliderField
        label={p("voltage")}
        unit="kV"
        value={look.kilovolts}
        min={KILOVOLTS[0]}
        max={KILOVOLTS[1]}
        step={5}
        digits={0}
        onChange={(v) => onChange({ kilovolts: clamp(v, KILOVOLTS) })}
      />
      <SliderField
        label={p("opening")}
        unit="mrad"
        value={look.opening_mrad}
        min={OPENING_MRAD[0]}
        max={OPENING_MRAD[1]}
        step={0.1}
        digits={1}
        log
        hint={p("opening_hint")}
        onChange={(v) => onChange({ opening_mrad: clamp(v, OPENING_MRAD) })}
      />
      <div className="flex flex-wrap items-end gap-2">
        <ToggleGroup
          label={p("lens")}
          labelPlacement="above"
          size="sm"
          value={look.lens}
          onChange={(lens: LensKey) => onChange({ lens })}
          options={[
            { value: "round", label: p("lens_round") },
            { value: "corrected", label: p("lens_corrected") },
          ]}
        />
        <Button variant="secondary" size="sm" onClick={() => onChange({ opening_mrad: shown.best_mrad })}>
          {p("set_best")}
        </Button>
      </div>
    </>
  );
}

function MicroscopesPlay({ start }: { start: Look }) {
  const { t } = useTranslation();
  const [look, setLook] = useState<Look>(start);
  const shown = figures(look);
  const status = useStatus(look, shown);
  const p = (key: string) => t(`experiments.electronmicroscope.play.${key}`);
  const change = (next: Partial<Look>) => setLook((now) => ({ ...now, ...next }));

  // A check case's "Set it up": its thing, its light, and its electrons.
  useCheckSetting("electronmicroscope", (setting) => {
    const specimen = String(setting.specimen);
    const lens = String(setting.lens);
    change({
      specimen: isSpecimen(specimen) ? specimen : look.specimen,
      lens: isLens(lens) ? lens : look.lens,
      light_nm: settingNumber(setting, "light_nm", look.light_nm),
      kilovolts: settingNumber(setting, "kilovolts", look.kilovolts),
      opening_mrad: settingNumber(setting, "opening_mrad", look.opening_mrad),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ScenesView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("scenes_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SizesView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("sizes_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls look={look} shown={shown} onChange={change} />
          <MicroscopeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
