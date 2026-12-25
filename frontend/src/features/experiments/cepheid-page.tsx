import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { CepheidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CepheidComputed, CepheidModel, CepheidTrick } from "./cepheid-sections";
import { LawChart, ROUNDS, SceneView, wayText, WayScale } from "./cepheid-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cepheid";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  KINDS,
  OTHERWISE_LY,
  STARS,
  type CandleFigures,
  type Kind,
  type Setup,
  type StarName,
} from "./simulate/cepheid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader sets; the day is the clock's. */
type Star = Omit<Setup, "day">;

const STAR_NAMES = Object.keys(STARS) as StarName[];
const KIND_NAMES = Object.keys(KINDS) as Kind[];
/** The sliders' ends: the span in the star's rounds (and never under a day), the magnitude seen, the dust. */
const SPAN_ROUNDS = 2.2;
const LEAST_SPAN_D = 1;
const SEEN_MAG = { lowest: 2, highest: 28 } as const;
const DUST_MAG = { lowest: 0, highest: 2 } as const;
/** One round of the star is drawn in so many seconds, whatever its days. */
const ROUND_S = 4;
/** Where a newly chosen star's span ends: short of its next crest, for the reader to find. */
const SHORT = 0.64;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const startOf = ({ period_d, read_d, seen_mag, range_mag, dust_mag, kind }: CepheidRequest): Star => ({
  period_d,
  read_d,
  seen_mag,
  range_mag,
  dust_mag,
  kind,
});

/** The star of the sky this is, or null once its brightness was set by hand. */
const nameOf = (star: Star): StarName | null =>
  STAR_NAMES.find((name) => STARS[name][0] === star.period_d && STARS[name][1] === star.seen_mag) ?? null;

/** One of the page's stars, its span not yet fitted. */
function starOf(name: StarName, kind: Kind): Star {
  const [period_d, seen_mag, dust_mag, range_mag] = STARS[name];
  return { period_d, read_d: Math.round(10 * SHORT * period_d) / 10, seen_mag, range_mag, dust_mag, kind };
}

/** The star a check case asks for, over the reader's. */
function starFrom(now: Star, setting: CheckSetting): Star {
  const n = (key: "period_d" | "read_d" | "seen_mag" | "range_mag" | "dust_mag") =>
    settingNumber(setting, key, now[key]);
  return {
    period_d: n("period_d"),
    read_d: n("read_d"),
    seen_mag: n("seen_mag"),
    range_mag: n("range_mag"),
    dust_mag: n("dust_mag"),
    kind: setting.kind === "second" ? "second" : setting.kind === "first" ? "first" : now.kind,
  };
}

/**
 * The star that tells how far it is (`experiments.cepheid`): a pulsating star,
 * the time from crest to crest read off its light curve, the true brightness
 * that follows from it and the distance, from the browser port
 * (`simulate/cepheid.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function CepheidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cepheid as CepheidRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="cepheid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cepheid.at.star")}</p>
          <p>{t("experiments.cepheid.at.page")}</p>
        </>
      }
      whatHappens={<CepheidModel />}
      computed={<CepheidComputed />}
      sweetSpot={<CepheidTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CepheidPlay start={startOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** Hubble's star pulsating, the span on its period, for the overview. */
export function CepheidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cepheid as CepheidRequest | undefined;
  if (!start) return <PreviewPending />;
  return <CepheidPlay start={{ ...startOf(start), read_d: start.period_d }} preview paused={paused} />;
}

/** What the reader is told: whether the span fits, and then how bright the star is and how far. */
function useStatus(star: Star, shown: CandleFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.cepheid.play.status.${key}`, values);
  const days = formatNumber(star.read_d, star.read_d < 10 ? 2 : 1, locale);
  if (shown.fits !== "next") return s(shown.fits, { days });
  const told = s(star.kind, {
    days,
    suns: formatSig(shown.suns, locale, 3),
    way: wayText(shown.distance_ly, t, locale),
  });
  return star.dust_mag === 0 ? `${told} ${s("no_dust")}` : told;
}

/** Which star, and which of the two kinds it is taken for. */
function CepheidChoices({ star, onStar }: { star: Star; onStar: (next: Star) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cepheid.play.${key}`);
  return (
    <>
      <ToggleGroup
        allowEmpty
        label={p("star")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={nameOf(star)}
        onChange={(v: StarName | null) => v && onStar(starOf(v, star.kind))}
        options={STAR_NAMES.map((name) => ({ value: name, label: p(`stars.${name}`) }))}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={star.kind}
        onChange={(kind: Kind) => onStar({ ...star, kind })}
        options={KIND_NAMES.map((name) => ({ value: name, label: p(`kinds.${name}`) }))}
      />
    </>
  );
}

function CepheidSliders({ star, onStar }: { star: Star; onStar: (next: Star) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cepheid.play.${key}`);
  const short = star.period_d < 10;
  const longest = SPAN_ROUNDS * star.period_d;
  return (
    <>
      <SliderField
        label={p("read")}
        unit={p("days")}
        value={star.read_d}
        min={LEAST_SPAN_D}
        max={longest}
        step={short ? 0.01 : 0.1}
        digits={short ? 2 : 1}
        hint={p("read_hint")}
        onChange={(v) => onStar({ ...star, read_d: clamp(v, LEAST_SPAN_D, longest) })}
      />
      <SliderField
        label={p("seen")}
        unit="mag"
        value={star.seen_mag}
        min={SEEN_MAG.lowest}
        max={SEEN_MAG.highest}
        step={0.01}
        digits={2}
        marks={STAR_NAMES.map((name) => STARS[name][1])}
        hint={p("seen_hint")}
        onChange={(v) => onStar({ ...star, seen_mag: clamp(v, SEEN_MAG.lowest, SEEN_MAG.highest) })}
      />
      <SliderField
        label={p("dust")}
        unit="mag"
        value={star.dust_mag}
        min={DUST_MAG.lowest}
        max={DUST_MAG.highest}
        step={0.01}
        digits={2}
        hint={p("dust_hint")}
        onChange={(v) => onStar({ ...star, dust_mag: clamp(v, DUST_MAG.lowest, DUST_MAG.highest) })}
      />
    </>
  );
}

function CepheidTiles({ star, shown }: { star: Star; shown: CandleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.cepheid.play.${key}`, o);
  /** A distance as a tile: millions of light-years from a million on, three digits. */
  const way = (ly: number) => {
    const far = ly >= 1e6;
    const value = far ? ly / 1e6 : ly;
    return { value, digits: value >= 100 ? 0 : value >= 10 ? 1 : 2, unit: p(far ? "mly" : "ly") };
  };
  const name = nameOf(star);
  const tiles: Tile[] = [
    { key: "distance", label: p("distance"), ...way(shown.distance_ly), note: p("absolute_note") },
    { key: "absolute", label: p("absolute"), value: shown.absolute_mag, digits: 2, note: p("absolute_note") },
    { key: "suns", label: p("suns"), value: Number(shown.suns.toPrecision(3)), digits: 0, unit: p("suns_unit") },
    { key: "modulus", label: p("modulus"), value: shown.modulus, digits: 2, note: p("modulus_note") },
    { key: "spread", label: p("spread"), ...way(shown.spread_ly), note: p("spread_note") },
    { key: "milky", label: p("milky"), value: shown.milky_ways, digits: shown.milky_ways < 1 ? 3 : 1 },
  ];
  if (name) {
    const [ly, error] = OTHERWISE_LY[name];
    const note = name === "andromeda" ? "binary_note" : "parallax_note";
    const far = ly >= 1e6;
    const shownError = formatNumber(far ? error / 1e6 : error, far ? 2 : 0, locale);
    tiles.push({ key: "other", label: p("other"), ...way(ly), note: p(note, { error: shownError }) });
  }
  return <Figures tiles={tiles} />;
}

function CepheidPlay({ start, preview = false, paused = false }: { start: Star } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [star, setStar] = useState(start);
  const [rounds, setRounds] = useState(0);
  const setup = useMemo<Setup>(() => ({ ...star, day: rounds * star.period_d }), [star, rounds]);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(star, shown);

  useFrameLoop(running, (dt) => setRounds((now) => (now + dt / ROUND_S) % ROUNDS));

  // A check case's "Set it up": its star, its span and its kind.
  useCheckSetting("cepheid", (setting) => {
    if (preview) return false;
    setStar(starFrom(star, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.cepheid.play.${key}`);
  const scene = <SceneView setup={setup} shown={shown} name={p(`stars.${nameOf(star) ?? "own"}`)} />;
  if (preview) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={star.read_d === star.period_d}
            onClick={() => setStar({ ...star, read_d: star.period_d })}
          >
            {p("fit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CepheidChoices star={star} onStar={setStar} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WayScale shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cepheid.chart.way_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LawChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cepheid.chart.law_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CepheidSliders star={star} onStar={setStar} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CepheidTiles star={star} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
