import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { HiddenplanetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hiddenplanet";
import { ExhibitFrame } from "./exhibit-frame";
import { HiddenplanetComputed, HiddenplanetModel, HiddenplanetTrick } from "./hiddenplanet-sections";
import { ColourChart, SkyView } from "./hiddenplanet-views";
import { PreviewPending } from "./preview-mode";
import {
  DISTANCE_LY,
  figures,
  ROUGH_NM,
  TELESCOPE_M,
  WAVE_UM,
  type HiddenFigures,
  type PlanetName,
  type Setup,
} from "./simulate/hiddenplanet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What a planet brings along: the twins stand at the page's start, the young giant where it is, in the light it was found in. */
const CHOICES: Readonly<Record<PlanetName, Pick<Setup, "distance_ly" | "wave_um">>> = {
  jupiter: { distance_ly: 33, wave_um: 0.5 },
  earth: { distance_ly: 33, wave_um: 0.5 },
  young: { distance_ly: 133, wave_um: 1.65 },
};
const PLANET_NAMES = ["jupiter", "earth", "young"] as const;
/** The preview's moment: the disc before the star and the wave even enough for the planet to come out. */
const FOUND = { disc: "on", rough_nm: 0.03 } as const;
/** An angle under which a centimetre is seen from a kilometre, in arcseconds. */
const CM_AT_KM = (0.01 / 1000) * (648000 / Math.PI);

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The planet in its star's glare (`experiments.hiddenplanet`): what a telescope in space shows of a planet beside its star, with
 * and without a disc before the star, from the browser port (`simulate/hiddenplanet.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing moves by itself.
 */
export function HiddenplanetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hiddenplanet as HiddenplanetRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="hiddenplanet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hiddenplanet.at.sky")}</p>
          <p>{t("experiments.hiddenplanet.at.glare")}</p>
          <p>{t("experiments.hiddenplanet.at.you")}</p>
        </>
      }
      whatHappens={<HiddenplanetModel />}
      computed={<HiddenplanetComputed />}
      sweetSpot={<HiddenplanetTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HiddenplanetPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The planet out of the glare, for the overview. A still picture, so there is nothing to pause. */
export function HiddenplanetPreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hiddenplanet as HiddenplanetRequest | undefined;
  return start ? <FoundPlanet start={start} /> : <PreviewPending />;
}

function FoundPlanet({ start }: { start: Setup }) {
  const setup = useMemo(() => ({ ...start, ...FOUND }), [start]);
  const shown = useMemo(() => figures(setup), [setup]);
  return <SkyView setup={setup} shown={shown} />;
}

interface Setting {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
}

function HiddenplanetChoices({ setup, onChange }: Setting) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hiddenplanet.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("planet")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.planet}
        onChange={(planet: PlanetName) => onChange({ planet, ...CHOICES[planet] })}
        options={PLANET_NAMES.map((value) => ({ value, label: p(`planets.${value}`) }))}
      />
      <Switch
        label={p("disc")}
        description={p("disc_hint")}
        checked={setup.disc === "on"}
        onCheckedChange={(on: boolean) => onChange({ disc: on ? "on" : "off" })}
      />
    </div>
  );
}

function HiddenplanetSliders({ setup, onChange }: Setting) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hiddenplanet.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rough")}
        unit="nm"
        value={setup.rough_nm}
        min={ROUGH_NM[0]}
        max={ROUGH_NM[1]}
        step={0.001}
        digits={3}
        log
        hint={p("rough_hint")}
        onChange={(v) => onChange({ rough_nm: clamp(v, ROUGH_NM) })}
      />
      <SliderField
        label={p("telescope")}
        unit="m"
        value={setup.telescope_m}
        min={TELESCOPE_M[0]}
        max={TELESCOPE_M[1]}
        step={0.1}
        digits={1}
        log
        hint={p("telescope_hint")}
        onChange={(v) => onChange({ telescope_m: clamp(v, TELESCOPE_M) })}
      />
      <SliderField
        label={p("wave")}
        unit="µm"
        value={setup.wave_um}
        min={WAVE_UM[0]}
        max={WAVE_UM[1]}
        step={0.01}
        digits={2}
        log
        hint={p("wave_hint")}
        onChange={(v) => onChange({ wave_um: clamp(v, WAVE_UM) })}
      />
      <SliderField
        label={p("distance")}
        unit={p("years")}
        value={setup.distance_ly}
        min={DISTANCE_LY[0]}
        max={DISTANCE_LY[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ distance_ly: clamp(v, DISTANCE_LY) })}
      />
    </>
  );
}

/** A number under a bound the sentence names, never rounded up to it. */
const under = (v: number, step: number) => Math.floor(v / step + 1e-9) * step;

function useStatus(shown: HiddenFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.hiddenplanet.play.status.${key}`, o);
  const { state, ratio, widths } = shown;
  if (state === "merged") return s("merged", { widths: formatNumber(under(widths, 0.01), 2, locale) });
  if (state === "covered") return s("covered", { widths: formatNumber(under(widths, 0.01), 2, locale) });
  if (state === "seen") {
    return s("seen", { times: ratio < 100 ? formatNumber(under(ratio, 1), 0, locale) : formatSig(ratio, locale, 2) });
  }
  // As bright as the light around it, or brighter, and still not ten times: neither "drowned" nor "seen".
  if (ratio >= 1) return s("near", { times: formatNumber(under(ratio, 0.1), 1, locale) });
  return s(state, { times: formatSig(1 / ratio, locale, 2) });
}

/** How many particles of light the star sends for one of the planet's, in words such as "720 million". */
function usePhotons(shown: HiddenFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const words = new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "long",
    maximumSignificantDigits: 2,
  });
  return t("experiments.hiddenplanet.play.photons", { times: words.format(1 / shown.contrast) });
}

function HiddenplanetTiles({ setup, shown }: { setup: Setup; shown: HiddenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hiddenplanet.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const covered = setup.disc === "on";
  const most = shown.most_nm;
  return (
    <Figures
      tiles={[
        {
          key: "apart",
          label: p("apart_tile"),
          value: shown.apart_arcsec,
          digits: 2,
          unit: "″",
          note: p("apart_note", { km: n(CM_AT_KM / shown.apart_arcsec, 1) }),
        },
        {
          key: "widths",
          label: p("widths_tile"),
          value: shown.widths,
          digits: 1,
          unit: "",
          note: p("widths_note", { mas: n(1000 * shown.width_arcsec, 1) }),
        },
        {
          key: "glow",
          label: p("glow_tile"),
          value: (100 * shown.glow) / shown.contrast,
          digits: 0,
          unit: "%",
          note: p("glow_note"),
        },
        {
          key: "passes",
          label: p("passes_tile"),
          value: covered ? 100 * shown.passes : null,
          digits: 0,
          unit: "%",
          note: p(covered ? "passes_note" : "passes_none"),
        },
        {
          key: "least",
          label: p("least_tile"),
          value: shown.least_m,
          digits: 1,
          unit: "m",
          note: p("least_note", { now: n(setup.telescope_m, 1) }),
        },
        {
          key: "most",
          label: p("most_tile"),
          value: most,
          digits: most < 1 ? 3 : 1,
          unit: "nm",
          note: p("most_note", { now: formatSig(setup.rough_nm, locale, 2) }),
        },
      ]}
    />
  );
}

function HiddenplanetPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);
  const photons = usePhotons(shown);

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  // A check case's "Set it up": its planet, telescope, light, disc and wave.
  useCheckSetting("hiddenplanet", (setting) => {
    const n = (key: "distance_ly" | "telescope_m" | "wave_um" | "rough_nm") => settingNumber(setting, key, setup[key]);
    change({
      planet: PLANET_NAMES.find((name) => name === setting.planet) ?? setup.planet,
      disc: setting.disc === "on" ? "on" : "off",
      distance_ly: n("distance_ly"),
      telescope_m: n("telescope_m"),
      wave_um: n("wave_um"),
      rough_nm: n("rough_nm"),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.hiddenplanet.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <HiddenplanetChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SkyView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ColourChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hiddenplanet.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HiddenplanetSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <p className="text-sm text-secondary">{photons}</p>
          <HiddenplanetTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
