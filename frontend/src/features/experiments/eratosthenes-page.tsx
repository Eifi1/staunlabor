import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EratosthenesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EratosthenesComputed, EratosthenesModel, EratosthenesTrick } from "./eratosthenes-sections";
import { EarthView, GirthView, type StickName, type World } from "./eratosthenes-views";
import { CHECKS } from "./checks/eratosthenes";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_APART_DEG,
  MOST_LAT_DEG,
  type EratosthenesFigures,
  type Measure,
  type Trial,
} from "./simulate/eratosthenes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the trial, and what the sun is drawn to shine on. */
interface Setup {
  trial: Trial;
  world: World;
}

/** The sliders' ends: latitudes, the northern stick's longitude, where the sun
 *  stands overhead (from the solstice in December to that of 240 BC), the
 *  reading in mm, the stadion in m. */
const LATITUDE = { lowest: 0, highest: MOST_LAT_DEG } as const;
const EAST = { lowest: -30, highest: 30 } as const;
const SUN = { lowest: -23.44, highest: 23.73 } as const;
const ERROR_MM = { lowest: 0, highest: 20 } as const;
const STADION_M = { lowest: 150, highest: 210 } as const;
/** Lugano and Hamburg at an equinox, the third stick in Aswan (Wikipedia's coordinates). */
const LUGANO = { south_deg: 46.005, north_deg: 53.55, east_deg: 1.0475, third_deg: 24.0889, sun_deg: 0 } as const;
/** The preview: the northern stick from Alexandria to Lugano and back, in seconds. */
const PREVIEW = { period: 12, to: 46.005 } as const;

type PairName = "syene" | "lugano";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function trialOf(start: EratosthenesRequest): Trial {
  const { south_deg, north_deg, east_deg, third_deg, sun_deg, error_mm, measure, stadion_m } = start;
  return { south_deg, north_deg, east_deg, third_deg, sun_deg, error_mm, measure, stadion_m };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom({ trial, world }: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Trial, "measure">) => settingNumber(setting, key, trial[key]);
  const { measure } = setting;
  return {
    trial: {
      south_deg: n("south_deg"),
      north_deg: n("north_deg"),
      east_deg: n("east_deg"),
      third_deg: n("third_deg"),
      sun_deg: n("sun_deg"),
      error_mm: n("error_mm"),
      stadion_m: n("stadion_m"),
      measure: measure === "north" || measure === "direct" || measure === "stadia" ? measure : trial.measure,
    },
    world: setting.world === "ball" || setting.world === "disc" ? setting.world : world,
  };
}

/** The trial with one stick at `latitude`: the northern stays a degree north of
 *  the southern, and Eratosthenes' 5000 stadia hold for no other two places. */
function withStick(trial: Trial, stick: StickName, latitude: number): Trial {
  const lowest = stick === "north_deg" ? trial.south_deg + LEAST_APART_DEG : LATITUDE.lowest;
  const highest = stick === "south_deg" ? trial.north_deg - LEAST_APART_DEG : LATITUDE.highest;
  const measure = trial.measure === "stadia" && stick !== "third_deg" ? "north" : trial.measure;
  return { ...trial, measure, [stick]: clamp(latitude, lowest, highest) };
}

/**
 * How big is the earth (`experiments.eratosthenes`): two sticks and their noon
 * shadows, the girth from the angle between them, the ground measured three
 * ways, and a flat earth under a near sun that a third stick gives away, from
 * the browser port (`simulate/eratosthenes.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EratosthenesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.eratosthenes as EratosthenesRequest | undefined;
  const start = request ? trialOf(request) : null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { trial: start, world: "ball" as const } : null);
  return (
    <ExhibitFrame
      exhibit="eratosthenes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eratosthenes.at.sticks")}</p>
          <p>{t("experiments.eratosthenes.at.syene")}</p>
          <p>{t("experiments.eratosthenes.at.page")}</p>
        </>
      }
      whatHappens={<EratosthenesModel />}
      computed={<EratosthenesComputed />}
      sweetSpot={<EratosthenesTrick trial={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EratosthenesPlay setup={setup} onSetup={setSetup} start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The northern stick walking from Alexandria to Lugano and back, for the overview. */
export function EratosthenesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.eratosthenes as EratosthenesRequest | undefined;
  if (!request) return <PreviewPending />;
  const start = trialOf(request);
  return <EratosthenesPlay setup={{ trial: start, world: "ball" }} start={start} preview paused={paused} />;
}

/** What the reader is told: on the ball the sum and how far off it is, on the
 *  disc the sun it needs and whether the third stick gives it away. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  world: World,
  shown: EratosthenesFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.eratosthenes.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (world === "disc") {
    return s(shown.disc_fails ? "disc_fails" : "disc_holds", {
      height: n(shown.disc_sun_m / 1000, 0),
      disc: n(100 * shown.disc_third_m, 1),
      ball: n(100 * shown.third_shadow_m, 1),
      slack: n(100 * shown.disc_slack_m, 1),
    });
  }
  const sum = s("sum", {
    apart: n(shown.apart_deg, 2),
    parts: n(shown.parts, 1),
    ground: n(shown.ground_m / 1000, 1),
    girth: n(shown.girth_m / 1000, 0),
  });
  const off = s(shown.off < 0 ? "short" : "over", { off: n(100 * Math.abs(shown.off), 1) });
  return `${sum} ${off}`;
}

/** The places, the world and how the ground is measured, above the views. */
function EratosthenesChoices({
  setup,
  onSetup,
  start,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  start: Trial;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eratosthenes.play.${key}`);
  const { trial, world } = setup;
  const pairs: Record<PairName, Partial<Trial>> = {
    syene: { ...start, measure: trial.measure, error_mm: trial.error_mm, stadion_m: trial.stadion_m },
    lugano: { ...LUGANO, measure: trial.measure === "stadia" ? "north" : trial.measure },
  };
  const at = (["syene", "lugano"] as const).find(
    (name) => pairs[name].south_deg === trial.south_deg && pairs[name].north_deg === trial.north_deg,
  );
  /** Eratosthenes' 5000 stadia lie between Syene and Alexandria: they bring the sticks there. */
  const measured = (measure: Measure): Trial =>
    measure === "stadia" ? { ...trial, ...pairs.syene, measure } : { ...trial, measure };
  return (
    <>
      <ToggleGroup
        allowEmpty
        label={p("places")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={at ?? null}
        onChange={(v: PairName | null) => v && onSetup({ ...setup, trial: { ...trial, ...pairs[v] } })}
        options={[
          { value: "syene", label: p("place_syene") },
          { value: "lugano", label: p("place_lugano") },
        ]}
      />
      <ToggleGroup
        label={p("world")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={world}
        onChange={(v: World) => onSetup({ ...setup, world: v })}
        options={[
          { value: "ball", label: p("world_ball") },
          { value: "disc", label: p("world_disc") },
        ]}
      />
      <ToggleGroup
        label={p("measure")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={trial.measure}
        onChange={(v: Measure) => onSetup({ ...setup, trial: measured(v) })}
        options={[
          { value: "north", label: p("measure_north") },
          { value: "direct", label: p("measure_direct") },
          { value: "stadia", label: p("measure_stadia") },
        ]}
      />
    </>
  );
}

/** The sticks, the sun and the reading, one slider each. */
function EratosthenesSliders({ trial, onTrial }: { trial: Trial; onTrial: (next: Trial) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eratosthenes.play.${key}`);
  const stick = (name: StickName, key: string, marks: number[]) => (
    <SliderField
      label={p(key)}
      unit="°"
      value={trial[name]}
      min={LATITUDE.lowest}
      max={LATITUDE.highest}
      step={0.1}
      digits={1}
      marks={marks}
      hint={p(`${key}_hint`)}
      onChange={(v) => onTrial(withStick(trial, name, v))}
    />
  );
  const field = (
    name: "east_deg" | "sun_deg" | "error_mm" | "stadion_m",
    key: string,
    { lowest, highest }: { lowest: number; highest: number },
    track: { unit: string; step: number; digits: number; marks: number[] },
  ) => (
    <SliderField
      label={p(key)}
      value={trial[name]}
      min={lowest}
      max={highest}
      {...track}
      hint={p(`${key}_hint`)}
      onChange={(v) => onTrial({ ...trial, [name]: clamp(v, lowest, highest) })}
    />
  );
  return (
    <>
      {stick("south_deg", "south", [24.0889, 46.005])}
      {stick("north_deg", "north", [31.1975, 53.55])}
      {stick("third_deg", "third", [24.0889, 53.55, 59.9375])}
      {field("sun_deg", "sun", SUN, { unit: "°", step: 0.01, digits: 2, marks: [-23.44, 0, 23.44] })}
      {field("east_deg", "east", EAST, { unit: "°", step: 0.1, digits: 1, marks: [0] })}
      {field("error_mm", "error", ERROR_MM, { unit: "mm", step: 1, digits: 0, marks: [5] })}
      {trial.measure === "stadia" &&
        field("stadion_m", "stadion", STADION_M, { unit: "m", step: 1, digits: 0, marks: [157, 185] })}
    </>
  );
}

function EratosthenesFigureTiles({ shown }: { shown: EratosthenesFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eratosthenes.play.${key}`);
  const cm = (key: string, m: number) => ({ key, label: p(`${key}_tile`), value: 100 * m, digits: 1, unit: "cm" });
  const km = (key: string, m: number | null, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value: m === null ? null : m / 1000,
    digits: 0,
    unit: "km",
    note,
  });
  return (
    <Figures
      tiles={[
        cm("shadow1", shown.south_shadow_m),
        cm("shadow2", shown.north_shadow_m),
        { key: "apart", label: p("apart_tile"), value: shown.apart_deg, digits: 2, unit: "°" },
        km("ground", shown.ground_m),
        km("girth", shown.girth_m),
        km("low", shown.girth_low_m),
        km("high", shown.girth_high_m, shown.girth_high_m === null ? p("no_most") : undefined),
        km("true", shown.meridian_m),
        { key: "later", label: p("later_tile"), value: shown.noon_later_min, digits: 0, unit: "min" },
        { key: "blur", label: p("blur_tile"), value: 1000 * shown.blur_m, digits: 0, unit: "mm" },
      ]}
    />
  );
}

function EratosthenesPlay({
  setup,
  onSetup,
  start,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void; start: Trial } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its sticks, sun, reading, ground and world.
  useCheckSetting("eratosthenes", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  if (preview || !onSetup) {
    const way = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.period)) / 2;
    const trial = { ...setup.trial, north_deg: start.north_deg + way * (PREVIEW.to - start.north_deg) };
    return <EarthView trial={trial} shown={figures(trial)} world="ball" />;
  }

  const { trial, world } = setup;
  const shown = figures(trial);
  const onTrial = (next: Trial) => onSetup({ ...setup, trial: next });
  const p = (key: string) => t(`experiments.eratosthenes.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton onClick={() => onSetup({ trial: start, world: "ball" })} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <EratosthenesChoices setup={setup} onSetup={onSetup} start={start} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <EarthView
              trial={trial}
              shown={shown}
              world={world}
              onStick={(stick, latitude) => onTrial(withStick(trial, stick, latitude))}
            />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${world}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GirthView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_girth")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EratosthenesSliders trial={trial} onTrial={onTrial} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, world, shown, locale)}
          </p>
          <EratosthenesFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
