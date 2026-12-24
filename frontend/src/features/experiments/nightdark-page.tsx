import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, splitPowerOfTen, superscriptNumber, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { NightdarkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/nightdark";
import { ExhibitFrame } from "./exhibit-frame";
import { NightdarkComputed, NightdarkModel, NightdarkTrick } from "./nightdark-sections";
import { CoverChart, ForestView, pretty, SkyView } from "./nightdark-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AGE_YR,
  DEPTH_M,
  figures,
  freeView,
  MOST_SEED,
  PLACES,
  STARS,
  TREES_HA,
  TRUNK_CM,
  YEARS,
  type NightFigures,
  type Place,
  type Setup,
  type Stars,
} from "./simulate/nightdark";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds a run takes over the whole track, from the nearest to the farthest. */
const RUN_S = 14;
/** The preview's forest: from here to there, and again. */
const [PREVIEW_FROM, PREVIEW_TO] = [20, 200];
/** The light's time as the slider has it, the power of ten. */
const [FIRST, LAST] = YEARS.map(Math.log10);
const TODAY = Math.log10(AGE_YR);
/** Below this much light, in suns, the sky is called black: about 0.4 of the full moon's, 1/400 000 of the sun's. */
const BLACK_SUNS = 1e-6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const yearsAt = (power: number) => clamp(10 ** power, YEARS);

/** One sees farther: `dt` seconds more of a run, metres evenly, years by powers of ten. */
function farther(s: Setup, dt: number): Setup {
  if (s.place === "forest") return { ...s, depth_m: clamp(s.depth_m + (dt / RUN_S) * DEPTH_M[1], DEPTH_M) };
  return { ...s, years: yearsAt(Math.log10(s.years) + (dt / RUN_S) * (LAST - TODAY)) };
}
const atEnd = (s: Setup) => (s.place === "forest" ? s.depth_m >= DEPTH_M[1] : s.years >= YEARS[1]);
const fromStart = (s: Setup): Setup => (s.place === "forest" ? { ...s, depth_m: DEPTH_M[0] } : { ...s, years: AGE_YR });

/**
 * Why the night is black (`experiments.nightdark`): a forest that grows deeper until a trunk stands wherever
 * one looks, and a sky whose light has been under way ever longer, from the browser port
 * (`simulate/nightdark.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function NightdarkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.nightdark as NightdarkRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="nightdark"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.nightdark.at.wood")}</p>
          <p>{t("experiments.nightdark.at.sky")}</p>
          <p>{t("experiments.nightdark.at.you")}</p>
        </>
      }
      whatHappens={<NightdarkModel />}
      computed={<NightdarkComputed />}
      sweetSpot={<NightdarkTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NightdarkPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The forest growing deeper, for the overview. */
export function NightdarkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nightdark as NightdarkRequest | undefined;
  return start ? (
    <NightdarkPlay start={{ ...start, depth_m: PREVIEW_FROM }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: how far one sees, how much is covered, and whether there was ever so much time. */
function useStatus(setup: Setup, shown: NightFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.nightdark.play.status.${key}`, values);
  const share = pretty(100 * shown.covered, locale);
  const how = shown.covered < 0.01 ? "lit" : shown.covered < 0.99 ? "part" : "shut";
  if (setup.place === "forest") {
    return `${s("forest", { reach: formatSig(shown.reach, locale, 3), share })} ${s(`forest_${how === "shut" ? "shut" : "part"}`)}`;
  }
  // A share far too small to see still shines as so many suns: the light decides what is black, not the share.
  const light = shown.suns < BLACK_SUNS ? s("sky_open") : s(`sky_${how}`, { suns: pretty(shown.suns, locale) });
  const sky = `${s("sky", { years: pretty(shown.reach, locale), share })} ${light}`;
  const over = shown.reach / AGE_YR;
  return over > 1.01 ? `${sky} ${s("never", { times: pretty(over, locale) })}` : sky;
}

/** Into the forest or into the sky, and in the sky how the stars are strewn. */
function NightdarkChoices({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nightdark.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.place}
        onChange={(place: Place) => onChange({ ...setup, place })}
        options={PLACES.map((place) => ({ value: place, label: p(place) }))}
      />
      {setup.place === "sky" && (
        <ToggleGroup
          label={p("stars")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={setup.stars}
          onChange={(stars: Stars) => onChange({ ...setup, stars })}
          options={STARS.map((stars) => ({ value: stars, label: p(stars) }))}
        />
      )}
    </div>
  );
}

/** The forest's three sliders, or the one of the sky. */
function NightdarkSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nightdark.play.${key}`);
  if (setup.place === "sky") {
    return (
      <SliderField
        label={p("years")}
        unit=""
        value={Math.log10(setup.years)}
        min={FIRST}
        max={LAST}
        step={0.1}
        digits={1}
        marks={[TODAY, Math.log10(freeView(setup))]}
        hint={p("years_hint")}
        onChange={(v) => onChange({ ...setup, years: yearsAt(v) })}
      />
    );
  }
  return (
    <>
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={DEPTH_M[0]}
        max={DEPTH_M[1]}
        step={5}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onChange({ ...setup, depth_m: clamp(v, DEPTH_M) })}
      />
      <SliderField
        label={p("trees")}
        unit=""
        value={setup.trees_ha}
        min={TREES_HA[0]}
        max={TREES_HA[1]}
        step={50}
        digits={0}
        hint={p("trees_hint")}
        onChange={(v) => onChange({ ...setup, trees_ha: clamp(v, TREES_HA) })}
      />
      <SliderField
        label={p("trunk")}
        unit="cm"
        value={setup.trunk_cm}
        min={TRUNK_CM[0]}
        max={TRUNK_CM[1]}
        step={5}
        digits={0}
        onChange={(v) => onChange({ ...setup, trunk_cm: clamp(v, TRUNK_CM) })}
      />
    </>
  );
}

/** A tile's value and unit, with a power of ten where the number is tiny or vast. */
function amount(value: number, digits: number, unit: string): Pick<Tile, "value" | "digits" | "unit"> {
  if (value === 0 || (value >= 0.01 && value < 1e5)) return { value, digits, unit };
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return { value: mantissa, digits: 1, unit: `· 10${superscriptNumber(exponent)} ${unit}`.trimEnd() };
}

function NightdarkTiles({ setup, shown }: { setup: Setup; shown: NightFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nightdark.play.${key}`);
  const sky = setup.place === "sky";
  const length = sky ? p("ly") : "m";
  const tiles: Tile[] = [
    { key: "free", label: p(sky ? "free_sky_tile" : "free_tile"), ...amount(shown.free, 1, length) },
    { key: "covered", label: p("covered_tile"), ...amount(100 * shown.covered, 1, "%") },
    { key: "drawn", label: p("drawn_tile"), value: 100 * shown.drawn, digits: 1, unit: "%" },
    { key: "closed", label: p("closed_tile"), ...amount(shown.closed, 0, length) },
  ];
  if (sky) {
    tiles.push({ key: "ages", label: p("ages_tile"), ...amount(shown.ages, 0, "×") });
    tiles.push({ key: "suns", label: p("suns_tile"), ...amount(shown.suns, 2, p("suns")) });
  }
  return <Figures tiles={tiles} />;
}

function NightdarkPlay({ start, preview = false, paused = false }: { start: NightdarkRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  // On the page the run ends where one sees farthest; the preview begins again.
  useFrameLoop(running, (dt) => {
    const next = farther(setup, dt);
    if (preview) {
      setSetup(next.depth_m >= PREVIEW_TO ? { ...next, depth_m: PREVIEW_FROM } : next);
      return;
    }
    setSetup(next);
    if (atEnd(next)) setRunning(false);
  });
  const run = (on: boolean) => {
    if (on && atEnd(setup)) setSetup(fromStart(setup));
    setRunning(on);
  };
  /** A setting of the reader's own: a run would carry it off at once. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };

  // A check case's "Set it up": where one looks, the forest or the stars, and how far.
  useCheckSetting("nightdark", (setting) => {
    if (preview) return false;
    change({
      place: PLACES.find((place) => place === setting.place) ?? setup.place,
      trees_ha: settingNumber(setting, "trees_ha", setup.trees_ha),
      trunk_cm: settingNumber(setting, "trunk_cm", setup.trunk_cm),
      depth_m: settingNumber(setting, "depth_m", setup.depth_m),
      stars: STARS.find((stars) => stars === setting.stars) ?? setup.stars,
      years: settingNumber(setting, "years", setup.years),
      seed: setup.seed,
    });
    return true;
  });

  const scene = setup.place === "sky" ? <SkyView setup={setup} shown={shown} /> : <ForestView setup={setup} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.nightdark.play.${key}`);
  const next = { ...setup, seed: setup.seed >= MOST_SEED ? 0 : setup.seed + 1 };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setSetup(fromStart(setup))} onRunningChange={setRunning} />
          <IconAction icon={Dices} label={p("again")} onClick={() => setSetup(next)} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...setup, place: "sky", stars: "mean", years: AGE_YR })}
          >
            {p("today")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <NightdarkChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.place}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CoverChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nightdark.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <NightdarkSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <NightdarkTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
