import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, splitPowerOfTen, superscriptNumber, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OilfilmRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oilfilm";
import { ExhibitFrame } from "./exhibit-frame";
import { OilfilmComputed, OilfilmModel, OilfilmTrick } from "./oilfilm-sections";
import { LENGTH, StandingView, WaterView } from "./oilfilm-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { PLACES, figures, patchM, type OilFigures, type PlaceName, type Reading } from "./simulate/oilfilm";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const PLACE_NAMES = ["dish", "tub", "pond"] as const;
/** The oil's slider at each place: its unit, how many nL that is, its step and digits. */
const OIL: Record<PlaceName, { unit: string; nl: number; step: number; digits: number }> = {
  dish: { unit: "nL", nl: 1, step: 1, digits: 0 },
  tub: { unit: "µL", nl: 1e3, step: 0.01, digits: 2 },
  pond: { unit: "mL", nl: 1e6, step: 0.1, digits: 1 },
};
/** The ruler's steps at each place, in the unit its length is read in. */
const RULER_STEP: Record<PlaceName, number> = { dish: 0.1, tub: 0.5, pond: 1 };
/** How the tub and the pond start: a ruler not yet at the edge, as the dish's. */
const STARTS: Record<Exclude<PlaceName, "dish">, Pick<Reading, "oil_nl" | "read_m">> = {
  tub: { oil_nl: 500, read_m: 0.5 },
  pond: { oil_nl: 2e6, read_m: 32 },
};
/** So near the edge is at the edge. */
const AT_EDGE = 0.03;
/** The oil runs out within so many seconds; the pace is the drawing's, no model's. */
const SPREAD_S = 1.4;
/** The preview's drops, nL in the dish, and how long each is looked at. */
const PREVIEW_DROPS = [10, 40, 20] as const;
const PREVIEW_S = 4.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** How far the patch has grown, 0 to 1: fast at first. */
const grown = (seconds: number) => 1 - (1 - clamp(seconds / SPREAD_S, 0, 1)) ** 3;

/** A width as the place's ruler can read it, m: in its steps, within its water. */
function onRuler(place: PlaceName, width: number): number {
  const { per_m } = LENGTH[place];
  const step = RULER_STEP[place];
  const most = PLACES[place].water_m;
  const least = Math.ceil((0.01 * most * per_m) / step) * step;
  return clamp((Math.round((width * per_m) / step) * step) / per_m, least / per_m, most);
}

/**
 * How thin is thin (`experiments.oilfilm`): a known amount of oil on water, a
 * ruler across its patch, and from the two the height of a molecule, in a dish,
 * in Rayleigh's tub and on a pond as Franklin's. From the browser port
 * (`simulate/oilfilm.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function OilfilmPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.oilfilm as OilfilmRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="oilfilm"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oilfilm.at.franklin")}</p>
          <p>{t("experiments.oilfilm.at.measure")}</p>
          <p>{t("experiments.oilfilm.at.model")}</p>
        </>
      }
      whatHappens={<OilfilmModel />}
      computed={<OilfilmComputed />}
      sweetSpot={<OilfilmTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OilfilmPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A drop in the dish, another, a third, each spreading with the ruler at its edge, for the overview. */
export function OilfilmPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oilfilm as OilfilmRequest | undefined;
  return start ? <Drops start={start} paused={paused} /> : <PreviewPending />;
}

function Drops({ start, paused = false }: { start: Reading; paused?: boolean }) {
  // Past the spreading, so that a paused preview shows a patch.
  const [time, setTime] = useState(SPREAD_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => setTime((s) => (s + dt) % (PREVIEW_S * PREVIEW_DROPS.length)));
  const oil_nl = PREVIEW_DROPS[Math.floor(time / PREVIEW_S)];
  const spread = Math.max(0.05, grown(time % PREVIEW_S));
  const reading = { ...start, oil_nl, read_m: onRuler("dish", patchM("dish", oil_nl) * spread) };
  return <WaterView reading={reading} shown={figures(reading)} spread={spread} />;
}

/** A big number as `2.2·10²³`. */
function inTens(value: number, locale: string): { mantissa: number; tens: string; text: string } {
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  const tens = `·10${superscriptNumber(exponent)}`;
  return { mantissa, tens, text: `${formatNumber(mantissa, 1, locale)}${tens}` };
}

const nmDigits = (nm: number) => (nm < 10 ? 2 : nm < 100 ? 1 : 0);

/** What the reader is told: the ruler short of the edge or past it, at it, or the water full. */
function statusOf(s: (key: string, o?: Record<string, string>) => string, r: Reading, f: OilFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { unit, per_m, digits } = LENGTH[r.place];
  const off = r.read_m / f.patch_m - 1;
  const words = {
    width: `${n(r.read_m * per_m, digits)} ${unit}`,
    film: n(f.film_nm, nmDigits(f.film_nm)),
    low: n(f.low_nm, nmDigits(f.low_nm)),
    high: n(f.high_nm, nmDigits(f.high_nm)),
    free: `${n(f.free_m * per_m, 0)} ${unit}`,
  };
  if (off < -AT_EDGE) return s("short", words);
  if (off > AT_EDGE) return s("past", words);
  if (f.full) return s("full", words);
  return s(r.error > 0 ? "read" : "sharp", words);
}

/** The oil, the ruler, its error and a molecule's shape, what they say, and the figures. */
function OilfilmControls({
  reading,
  onChange,
  shown,
  spreading,
}: {
  reading: Reading;
  onChange: (change: Partial<Reading>) => void;
  shown: OilFigures;
  spreading: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.oilfilm.play.${key}`, o);
  const { place } = reading;
  const water = PLACES[place];
  const oil = OIL[place];
  const length = LENGTH[place];
  const mole = inTens(shown.mole, locale);
  const nm = (v: number) => formatNumber(v, nmDigits(v), locale);
  const wide = place === "dish" ? 1e4 : 1;
  return (
    <>
      <SliderField
        label={p("oil")}
        unit={oil.unit}
        value={reading.oil_nl / oil.nl}
        min={water.least_nl / oil.nl}
        max={water.most_nl / oil.nl}
        step={oil.step}
        digits={oil.digits}
        hint={p(`oil_hint.${place}`)}
        onChange={(v) => onChange({ oil_nl: clamp(v * oil.nl, water.least_nl, water.most_nl) })}
      />
      <SliderField
        label={p("ruler")}
        unit={length.unit}
        value={reading.read_m * length.per_m}
        min={onRuler(place, 0) * length.per_m}
        max={water.water_m * length.per_m}
        step={RULER_STEP[place]}
        digits={length.digits}
        hint={p("ruler_hint")}
        onChange={(v) => onChange({ read_m: onRuler(place, v / length.per_m) })}
      />
      <SliderField
        label={p("error")}
        unit="%"
        value={100 * reading.error}
        min={0}
        max={20}
        step={1}
        digits={0}
        hint={p("error_hint")}
        onChange={(v) => onChange({ error: clamp(v, 0, 20) / 100 })}
      />
      <SliderField
        label={p("slender")}
        unit=""
        value={reading.slender}
        min={1}
        max={6}
        step={0.1}
        digits={1}
        marks={place === "dish" ? [1.6] : [1.2]}
        hint={p("slender_hint")}
        onChange={(v) => onChange({ slender: clamp(v, 1, 6) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {spreading ? p("status.spreading") : statusOf((key, o) => p(`status.${key}`, o), reading, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "film",
            label: p("film_tile"),
            value: shown.film_nm,
            digits: nmDigits(shown.film_nm),
            unit: "nm",
            note: reading.error === 0 ? undefined : p("film_note", { low: nm(shown.low_nm), high: nm(shown.high_nm) }),
          },
          {
            key: "area",
            label: p("area_tile"),
            value: shown.area_m2 * wide,
            digits: place === "tub" ? 3 : 0,
            unit: place === "dish" ? "cm²" : "m²",
          },
          {
            key: "mole",
            label: p("mole_tile"),
            value: mole.mantissa,
            digits: 1,
            unit: mole.tens,
            note:
              reading.error === 0
                ? p("mole_real")
                : p("mole_note", {
                    low: inTens(shown.mole_low, locale).text,
                    high: inTens(shown.mole_high, locale).text,
                  }),
          },
        ]}
      />
    </>
  );
}

function OilfilmPlay({ start }: { start: Reading }) {
  const { t } = useTranslation();
  const [reading, setReading] = useState<Reading>(start);
  /** Seconds since the oil was let in; nothing runs once it has spread. */
  const [since, setSince] = useState(SPREAD_S);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(reading);

  useFrameLoop(running, (dt) => {
    // From the last value, not this render's: a second frame before the page has drawn would be lost.
    setSince((s) => s + dt);
    if (since >= SPREAD_S) setRunning(false);
  });

  /** Oil or water changed by hand lies there at once. */
  const change = (next: Partial<Reading>) => {
    setRunning(false);
    setSince(SPREAD_S);
    setReading({ ...reading, ...next });
  };
  const go = (place: PlaceName) =>
    change({ place, ...(place === "dish" ? { oil_nl: start.oil_nl, read_m: start.read_m } : STARTS[place]) });

  // A check case's "Set it up": its water, its oil, its reading.
  useCheckSetting("oilfilm", (setting) => {
    const n = (key: "oil_nl" | "read_m" | "error" | "slender") => settingNumber(setting, key, reading[key]);
    change({
      place: setting.place as PlaceName,
      oil_nl: n("oil_nl"),
      read_m: n("read_m"),
      error: n("error"),
      slender: n("slender"),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.oilfilm.play.${key}`);
  const spread = since >= SPREAD_S ? 1 : grown(since);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            onClick={() => {
              setSince(0);
              setRunning(true);
            }}
          >
            {p("drop")}
          </Button>
          <Button size="sm" onClick={() => change({ read_m: onRuler(reading.place, shown.patch_m) })}>
            {p("measure")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={reading.place}
            onChange={go}
            options={PLACE_NAMES.map((value) => ({ value, label: p(`places.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WaterView
              reading={reading}
              shown={shown}
              spread={spread}
              onRead={(width) => change({ read_m: onRuler(reading.place, width) })}
            />
            <figcaption className="text-center text-caption text-muted">{p(`caption.${reading.place}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <StandingView reading={reading} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oilfilm.side.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OilfilmControls reading={reading} onChange={change} shown={shown} spreading={spread < 1} />
        </div>
      </div>
    </WidgetCard>
  );
}
