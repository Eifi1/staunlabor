import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PlumblineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/plumbline";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PlumblineComputed, PlumblineModel, PlumblineTrick } from "./plumbline-sections";
import { PlaceChart, SceneView, arcsec, useBestPlace } from "./plumbline-views";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  EARTH_KG_M3,
  HEIGHT_M,
  MEASURED_ARCSEC,
  ROCK_KG_M3,
  SLOPE_DEG,
  figures,
  matchingKgM3,
  type PlumblineFigures,
  type Setup,
} from "./simulate/plumbline";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Newton's half ball, three miles high, of the Earth's own density, the line at its foot. */
const NEWTON: Setup = {
  shape: "dome",
  height_m: 4828,
  slope_deg: 45,
  share: 0,
  rock_kg_m3: 5515,
  earth_kg_m3: 5515,
};
/** The Great Pyramid as it was built, the lines where Hutton wanted them, a quarter of the way up. */
const PYRAMID: Setup = {
  shape: "pyramid",
  height_m: 146.5,
  slope_deg: 51.8,
  share: 0.25,
  rock_kg_m3: 2000,
  earth_kg_m3: 5515,
};
/** From this many arc seconds beside the measured lean on, the Earth's density does not fit it. */
const FITS = 0.1;
/** How long the preview's stands take from the foot to the top and back, in seconds. */
const PREVIEW_S = 12;

const clamp = (value: number, [low, high]: number[]) => Math.min(high, Math.max(low, value));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key] as number);
  const shape = (["cone", "pyramid", "dome"] as const).find((one) => one === setting.shape) ?? current.shape;
  return {
    shape,
    height_m: n("height_m"),
    slope_deg: n("slope_deg"),
    share: n("share"),
    rock_kg_m3: n("rock_kg_m3"),
    earth_kg_m3: n("earth_kg_m3"),
  };
}

/**
 * The mountain pulls the plumb line (`experiments.plumbline`): two plumb lines on a mountain's flanks, how far each hangs
 * towards it, and the Earth's density that fits the lean measured at Schiehallion, from the browser port
 * (`simulate/plumbline.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PlumblinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.plumbline as PlumblineRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="plumbline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.plumbline.at.line")}</p>
          <p>{t("experiments.plumbline.at.page")}</p>
        </>
      }
      whatHappens={<PlumblineModel />}
      computed={<PlumblineComputed />}
      sweetSpot={<PlumblineTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PlumblinePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two stands going up the mountain and down again, for the overview. */
export function PlumblinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.plumbline as PlumblineRequest | undefined;
  return start ? <PlumblineWalk start={start} paused={paused} /> : <PreviewPending />;
}

function PlumblineWalk({ start, paused }: { start: Setup; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const best = useBestPlace(start);
  const [clock, setClock] = useState((best * PREVIEW_S) / 2);
  useFrameLoop(running, (dt) => setClock((now) => (now + dt) % PREVIEW_S));
  const share = 1 - Math.abs(1 - (2 * clock) / PREVIEW_S);
  return <SceneView setup={{ ...start, share: clamp(share, [0, 1]) }} best={best} />;
}

/** Whether the lines hang where Maskelyne's hung: only there does the measured lean say anything. */
const atSchiehallion = (setup: Setup, start: Setup) =>
  setup.shape === start.shape &&
  setup.height_m === start.height_m &&
  setup.slope_deg === start.slope_deg &&
  setup.share === start.share;

/** What the reader is told: how far the lines lean, and at Schiehallion what the measured lean says about the Earth. */
function useStatus(setup: Setup, start: Setup, shown: PlumblineFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.plumbline.play.status.${key}`, values);
  if (setup.share === 1) return s("top");
  // The sum to one digit, as the measurement: with two it often is not twice the rounded lean (4.16 and 8.31).
  const lean = { lean: arcsec(shown.lean_arcsec, locale), sum: arcsec(shown.sum_arcsec, locale, 1) };
  const says = s("lean", lean);
  if (!atSchiehallion(setup, start)) return says;
  const measured = arcsec(MEASURED_ARCSEC, locale, 1);
  if (Math.abs(shown.sum_arcsec - MEASURED_ARCSEC) < FITS) {
    const times = formatNumber(setup.earth_kg_m3 / setup.rock_kg_m3, 1, locale);
    return `${says} ${s("match", { measured, times })}`;
  }
  return `${says} ${s(shown.sum_arcsec > MEASURED_ARCSEC ? "too_much" : "too_little", { measured })}`;
}

/** The mountains with a button of their own. */
function PlumblineMountains({ start, onSetup }: { start: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const mountains = [
    { key: "schiehallion", setup: start },
    { key: "newton", setup: NEWTON },
    { key: "pyramid", setup: PYRAMID },
  ];
  return (
    <>
      {mountains.map(({ key, setup }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onSetup(setup)}>
          {t(`experiments.plumbline.play.mountain_${key}`)}
        </Button>
      ))}
    </>
  );
}

function PlumblineSliders({ setup, best, onSetup }: { setup: Setup; best: number; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.plumbline.play.${key}`);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const [heightLow, heightHigh] = HEIGHT_M;
  const [slopeLow, slopeHigh] = SLOPE_DEG;
  return (
    <>
      <SliderField
        label={p("earth")}
        unit="g/cm³"
        value={setup.earth_kg_m3 / 1000}
        min={EARTH_KG_M3[0] / 1000}
        max={EARTH_KG_M3[1] / 1000}
        step={0.05}
        digits={2}
        hint={p("earth_hint")}
        onChange={(v) => change({ earth_kg_m3: clamp(1000 * v, EARTH_KG_M3) })}
      />
      <SliderField
        label={p("rock")}
        unit="g/cm³"
        value={setup.rock_kg_m3 / 1000}
        min={ROCK_KG_M3[0] / 1000}
        max={ROCK_KG_M3[1] / 1000}
        step={0.05}
        digits={2}
        hint={p("rock_hint")}
        onChange={(v) => change({ rock_kg_m3: clamp(1000 * v, ROCK_KG_M3) })}
      />
      <SliderField
        label={p("place")}
        unit="%"
        value={100 * setup.share}
        min={0}
        max={100}
        step={1}
        digits={1}
        marks={[100 * best]}
        hint={p("place_hint")}
        onChange={(v) => change({ share: clamp(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        min={heightLow}
        max={heightHigh}
        step={1}
        digits={0}
        log
        hint={p("height_hint")}
        onChange={(v) => change({ height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("slope")}
        unit="°"
        value={setup.slope_deg}
        min={slopeLow}
        max={slopeHigh}
        step={0.1}
        digits={1}
        disabled={setup.shape === "dome"}
        hint={p("slope_hint")}
        onChange={(v) => change({ slope_deg: clamp(v, SLOPE_DEG) })}
      />
    </>
  );
}

function PlumblineTiles({ shown }: { shown: PlumblineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.plumbline.play.${key}`, values);
  return (
    <Figures
      tiles={[
        { key: "aside", label: p("aside"), value: shown.aside_mm, digits: 3, unit: "mm", note: p("aside_note") },
        { key: "times", label: p("times"), value: shown.earth_times, digits: 0, note: p("times_note") },
        {
          key: "stars",
          label: p("stars"),
          value: shown.stars_arcsec,
          digits: 1,
          unit: "″",
          note: p("stars_note", { round: arcsec(shown.round_arcsec, locale, 1) }),
        },
      ]}
    />
  );
}

function PlumblinePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const best = useBestPlace(setup);
  const shown = figures(setup);
  const status = useStatus(setup, start, shown);
  const p = (key: string) => t(`experiments.plumbline.play.${key}`);

  /** Maskelyne's lines at Schiehallion, the rock as it is set, the Earth as dense as the measured lean asks for. */
  const weigh = () => {
    const there = { ...start, rock_kg_m3: setup.rock_kg_m3 };
    setSetup({ ...there, earth_kg_m3: clamp(matchingKgM3(there), EARTH_KG_M3) });
  };

  // A check case's "Set it up": its mountain, its stations and the two densities.
  useCheckSetting("plumbline", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={weigh}>
            {p("weigh")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setSetup({ ...setup, share: best })}>
            {p("strongest")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <PlumblineMountains start={start} onSetup={setSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} best={best} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <PlaceChart setup={setup} best={best} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.plumbline.chart.caption_place")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PlumblineSliders setup={setup} best={best} onSetup={setSetup} />
          <PlumblineTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
