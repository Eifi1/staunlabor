import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AirlessRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AirlessComputed, AirlessModel, AirlessTrick } from "./airless-sections";
import { amount, duration, SceneView, SpeedChart, spell, TimeChart } from "./airless-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/airless";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ESCAPE_KM_S, figures, KELVIN, MASS_U, RADIUS_KM, type Gas, type GasFigures } from "./simulate/airless";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Place = Omit<Gas, "mass_u">;

const PLACE_KEYS = ["moon", "mars", "titan", "earth"] as const;
/** Where a gas leaves each world: the Moon's ground at noon (NASA's fact sheet); for the others the level at which molecules
 *  hardly meet any more, 200, 1500 and 500 km up, and its temperature (Gronoff et al. 2020; Cui et al. 2008; Catling and
 *  Kasting 2017). */
const PLACES: Record<(typeof PLACE_KEYS)[number], Place> = {
  moon: { escape_km_s: 2.38, radius_km: 1737.4, kelvin: 390 },
  mars: { escape_km_s: 4.9, radius_km: 3596, kelvin: 240 },
  titan: { escape_km_s: 2.1, radius_km: 4075, kelvin: 152 },
  earth: { escape_km_s: 10.8, radius_km: 6871, kelvin: 1000 },
};
const GAS_KEYS = ["hydrogen", "helium", "nitrogen", "argon"] as const;
/** One molecule's mass, u; hydrogen as single atoms, which is how it reaches the top of the Earth's air. */
const GASES: Record<(typeof GAS_KEYS)[number], number> = {
  hydrogen: 1.008,
  helium: 4.0026,
  nitrogen: 28.014,
  argon: 39.948,
};

/** The preview: helium on the Moon from the night's cold to noon's heat and back, in so many seconds. */
const PREVIEW = { night: 95, noon: 390, seconds: 16 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    locale,
    p: (key: string, o?: Record<string, string>) => t(`experiments.airless.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Where the air has gone (`experiments.airless`): a gas on the Moon, Mars, Titan or the Earth, which of its molecules are fast
 * enough to leave and how long heat takes to carry it off, from the browser port (`simulate/airless.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AirlessPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.airless as AirlessRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="airless"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.airless.at.sky")}</p>
          <p>{t("experiments.airless.at.try")}</p>
        </>
      }
      whatHappens={<AirlessModel />}
      computed={<AirlessComputed />}
      sweetSpot={<AirlessTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AirlessPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Helium on the Moon through a day's cold and heat, for the overview. */
export function AirlessPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.airless as AirlessRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Gas } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const warm = (1 - Math.cos((2 * Math.PI * seconds) / PREVIEW.seconds)) / 2;
  const gas = { ...start, mass_u: GASES.helium, kelvin: PREVIEW.night + warm * (PREVIEW.noon - PREVIEW.night) };
  return <SceneView gas={gas} shown={figures(gas)} />;
}

/** How many are fast enough and what becomes of the layer, in words. */
function useStatus(shown: GasFigures): string {
  const { p, n, locale } = useWords();
  const share =
    shown.share_log10 >= -2
      ? p("share.many", { percent: n(100 * 10 ** shown.share_log10, 0) })
      : p("share.few", { count: spell(amount(-shown.share_log10), locale) });
  const time = duration(shown.years_log10);
  return `${share} ${p(`kind.${shown.kind}`, { time: `${spell(time, locale)}\u00a0${p(`units.${time.unit}`)}` })}`;
}

type Change = (change: Partial<Gas>) => void;

/** The gas and the place it leaves from. */
function GasSliders({ gas, onChange }: { gas: Gas; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("kelvin")}
        unit="K"
        value={gas.kelvin}
        min={KELVIN[0]}
        max={KELVIN[1]}
        step={1}
        digits={0}
        log
        hint={p("kelvin_hint")}
        onChange={(v) => onChange({ kelvin: clamp(v, KELVIN) })}
      />
      <SliderField
        label={p("mass")}
        unit="u"
        value={gas.mass_u}
        min={MASS_U[0]}
        max={MASS_U[1]}
        step={0.01}
        digits={2}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_u: clamp(v, MASS_U) })}
      />
      <SliderField
        label={p("escape")}
        unit="km/s"
        value={gas.escape_km_s}
        min={ESCAPE_KM_S[0]}
        max={ESCAPE_KM_S[1]}
        step={0.01}
        digits={2}
        hint={p("escape_hint")}
        onChange={(v) => onChange({ escape_km_s: clamp(v, ESCAPE_KM_S) })}
      />
      <SliderField
        label={p("radius")}
        unit="km"
        value={gas.radius_km}
        min={RADIUS_KM[0]}
        max={RADIUS_KM[1]}
        step={1}
        digits={0}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_km: clamp(v, RADIUS_KM) })}
      />
    </>
  );
}

function AirlessTiles({ shown }: { shown: GasFigures }) {
  const { p } = useWords();
  const count = amount(-shown.share_log10);
  const time = duration(shown.years_log10);
  return (
    <Figures
      tiles={[
        { key: "usual_tile", label: p("usual_tile"), value: shown.probable_km_s, digits: 2, unit: "km/s" },
        { key: "share_tile", label: p("share_tile"), value: count.value, digits: count.digits, unit: count.times },
        { key: "layer_tile", label: p("layer_tile"), value: shown.scale_km, digits: 0, unit: "km" },
        {
          key: "time_tile",
          label: p("time_tile"),
          value: time.value,
          digits: time.digits,
          unit: `${time.times} ${p(`units.${time.unit}`)}`.trim(),
        },
        { key: "jeans_tile", label: p("jeans_tile"), value: shown.jeans, digits: 1 },
      ]}
    />
  );
}

/** The four places and the four gases to set up. */
function Choices({ onChange }: { onChange: Change }) {
  const { p } = useWords();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {PLACE_KEYS.map((key) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onChange(PLACES[key])}>
            {p(`places.${key}`)}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {GAS_KEYS.map((key) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onChange({ mass_u: GASES[key] })}>
            {p(`gases.${key}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}

function AirlessPlay({ start }: { start: Gas }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const [gas, setGas] = useState<Gas>(start);
  const shown = useMemo(() => figures(gas), [gas]);
  const status = useStatus(shown);
  const change: Change = (next) => setGas((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its gas and its place.
  useCheckSetting("airless", (setting) => {
    setGas({
      escape_km_s: settingNumber(setting, "escape_km_s", gas.escape_km_s),
      radius_km: settingNumber(setting, "radius_km", gas.radius_km),
      kelvin: settingNumber(setting, "kelvin", gas.kelvin),
      mass_u: settingNumber(setting, "mass_u", gas.mass_u),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView gas={gas} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart gas={gas} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.airless.speeds.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeChart gas={gas} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.airless.times.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GasSliders gas={gas} onChange={change} />
          <AirlessTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
