import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CellarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CellarComputed, CellarModel, CellarTrick } from "./cellar-sections";
import { dateText, GroundView, STILL_K, YearChart } from "./cellar-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cellar";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BERN,
  CALTON_ROCK,
  DAVOS,
  DEEPEST_M,
  DRY_SAND,
  figures,
  JAPAN_SOIL,
  LEAST_MEAN_C,
  LEAST_SWING_K,
  MOST_MEAN_C,
  MOST_SWING_K,
  ROCK,
  WARMEST_DAY,
  WET_SAND,
  YEAR_DAYS,
  type Ground,
  type GroundFigures,
} from "./simulate/cellar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A year goes by in so many seconds. */
const YEAR_TAKES_S = 18;
/** The coldest day outside: where the page opens and "In January" goes. */
const COLDEST_DAY = WARMEST_DAY - YEAR_DAYS / 2;
/** So near to half a year late, in days, it is said to be warmest when it is coldest outside. */
const NEAR_HALF_DAYS = 8;

const GROUNDS = { dry_sand: DRY_SAND, japan: JAPAN_SOIL, edinburgh: CALTON_ROCK, wet_sand: WET_SAND, rock: ROCK };
type GroundName = keyof typeof GROUNDS;
const GROUND_NAMES = Object.keys(GROUNDS) as GroundName[];
const PLACES = { bern: BERN, davos: DAVOS };
type Place = keyof typeof PLACES;
const PLACE_NAMES = Object.keys(PLACES) as Place[];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The year's warmth sinking into the ground (`experiments.cellar`): the ground cut
 * open while a year goes by, a thermometer to pull down through it, and what is
 * left of the year at its depth, and how late. From the browser port
 * (`simulate/cellar.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function CellarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cellar as CellarRequest | undefined) ?? null;
  const [chosen, setGround] = useState<Ground | null>(null);
  const ground = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cellar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cellar.at.ground")}</p>
          <p>{t("experiments.cellar.at.try")}</p>
          <p>{t("experiments.cellar.at.real")}</p>
        </>
      }
      whatHappens={<CellarModel />}
      computed={<CellarComputed />}
      sweetSpot={<CellarTrick ground={ground} />}
    >
      {defaults.isPending || !ground ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CellarPlay ground={ground} onGround={setGround} />
      )}
    </ExhibitFrame>
  );
}

/** A year going by over the page's ground, for the overview. */
export function CellarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cellar as CellarRequest | undefined;
  return start ? <CellarPlay ground={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told of the thermometer's depth: at the top, somewhere down, half a year late, or still. */
function statusKey(ground: Ground, f: GroundFigures): "surface" | "still" | "half" | "late" {
  if (ground.depth_m === 0) return "surface";
  if (f.swing_k < STILL_K) return "still";
  return Math.abs(f.lag_days - YEAR_DAYS / 2) < NEAR_HALF_DAYS ? "half" : "late";
}

/** Whole days in the reader's language, "1 day" and "52 days" alike. */
const daysText = (days: number, locale: string) =>
  new Intl.NumberFormat(locale, { style: "unit", unit: "day", unitDisplay: "long", maximumFractionDigits: 0 }).format(
    days,
  );

/** The figures as tiles; how deep it freezes only where it does. */
function tilesOf(p: (key: string) => string, f: GroundFigures): Tile[] {
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  const tiles = [
    tile("warmest", f.warmest_c, 1, "°C"),
    tile("coldest", f.coldest_c, 1, "°C"),
    tile("left", 100 * f.share, f.share < 0.1 ? 1 : 0, "%"),
    tile("half_depth", f.half_year_m, 1, "m"),
    tile("hundredth", f.still_m, 1, "m"),
  ];
  return f.frost_m === null ? tiles : [...tiles, tile("frost", f.frost_m, 1, "m")];
}

/** The ground and the air's year, in the column beside the views. */
function CellarSettings({ ground, onGround }: { ground: Ground; onGround: (next: Ground) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cellar.play.${key}`);
  const inGround = GROUND_NAMES.find((name) => GROUNDS[name] === ground.diffusivity_m2_s) ?? "";
  const place =
    PLACE_NAMES.find((name) => PLACES[name][0] === ground.mean_c && PLACES[name][1] === ground.swing_k) ?? "";
  return (
    <>
      <ToggleGroup
        label={p("ground")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={inGround}
        onChange={(v: string) => onGround({ ...ground, diffusivity_m2_s: GROUNDS[v as GroundName] })}
        options={GROUND_NAMES.map((name) => ({ value: name, label: p(`grounds.${name}`) }))}
      />
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={place}
        onChange={(v: string) => {
          const [mean_c, swing_k] = PLACES[v as Place];
          onGround({ ...ground, mean_c, swing_k });
        }}
        options={PLACE_NAMES.map((name) => ({ value: name, label: p(`places.${name}`) }))}
      />
      <SliderField
        label={p("mean")}
        unit="°C"
        value={ground.mean_c}
        min={LEAST_MEAN_C}
        max={MOST_MEAN_C}
        step={0.5}
        digits={1}
        hint={p("mean_hint")}
        onChange={(v) => onGround({ ...ground, mean_c: clamp(v, LEAST_MEAN_C, MOST_MEAN_C) })}
      />
      <SliderField
        label={p("swing")}
        unit="K"
        value={ground.swing_k}
        min={LEAST_SWING_K}
        max={MOST_SWING_K}
        step={0.2}
        digits={1}
        hint={p("swing_hint")}
        onChange={(v) => onGround({ ...ground, swing_k: clamp(v, LEAST_SWING_K, MOST_SWING_K) })}
      />
    </>
  );
}

function CellarPlay({
  ground,
  onGround,
  preview = false,
  paused = false,
}: { ground: Ground; onGround?: (next: Ground) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: startsRunning });
  const [day, setDay] = useState(COLDEST_DAY);
  useFrameLoop(running, (dt) => setDay((d) => (d + (dt / YEAR_TAKES_S) * YEAR_DAYS) % YEAR_DAYS));

  // A check case's "Set it up": its ground, its year and its depth.
  useCheckSetting("cellar", (setting) => {
    if (preview || !onGround) return false;
    const n = (key: keyof Ground) => settingNumber(setting, key, ground[key]);
    onGround({
      diffusivity_m2_s: n("diffusivity_m2_s"),
      mean_c: n("mean_c"),
      swing_k: n("swing_k"),
      depth_m: n("depth_m"),
    });
    return true;
  });
  if (preview || !onGround) return <GroundView ground={ground} day={day} />;

  const f = figures(ground);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.cellar.play.${key}`, o);
  const hang = (depth: number) => onGround({ ...ground, depth_m: clamp(depth, 0, DEEPEST_M) });
  /** The year stopped at a day, to compare outside and below. */
  const stopAt = (at: number) => {
    setRunning(false);
    setDay(at);
  };
  const status = p(`status.${statusKey(ground, f)}`, {
    depth: formatNumber(ground.depth_m, 1, locale),
    warm: dateText(f.warmest_day, locale),
    cold: dateText(f.coldest_day, locale),
    late: daysText(f.lag_days, locale),
    swing: formatNumber(f.swing_k, f.swing_k < 1 ? 2 : 1, locale),
    mean: formatNumber(ground.mean_c, 1, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={day !== COLDEST_DAY} />
          <RestartButton onClick={() => setDay(COLDEST_DAY)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => stopAt(COLDEST_DAY)}>
            {p("january")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => stopAt(WARMEST_DAY)}>
            {p("july")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => hang(2.5)}>
            {p("cellar")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => hang(Math.round(10 * f.half_year_m) / 10)}>
            {p("half_year")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GroundView ground={ground} day={day} onDepth={hang} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <YearChart ground={ground} day={day} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cellar.year.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("depth")}
            unit="m"
            value={ground.depth_m}
            min={0}
            max={DEEPEST_M}
            step={0.1}
            digits={1}
            hint={p("depth_hint")}
            onChange={hang}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CellarSettings ground={ground} onGround={onGround} />
          <Figures tiles={tilesOf(p, f)} />
        </div>
      </div>
    </WidgetCard>
  );
}
