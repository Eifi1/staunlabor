import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, CheckboxGroup, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RadiodishRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/radiodish";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RadiodishComputed, RadiodishModel, RadiodishTrick } from "./radiodish-sections";
import { DishView, SkyView, WavesView } from "./radiodish-views";
import {
  HOURS,
  PLACES,
  RING_UAS,
  SCENES,
  STEP_H,
  WAVES_MM,
  figures,
  picture,
  type DishFigures,
  type Place,
  type Scene,
  type Watch,
} from "./simulate/radiodish";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The places that watched M87 in April 2017. */
const OF_2017: readonly Place[] = ["chile", "hawaii", "mexico", "arizona", "spain"];
/** How many hours pass in a second. */
const RATE = 1;
/** The preview: from where to where, h, and how long it rests there, in hours of its own clock. */
const PREVIEW = { from: 5, to: 12, rest: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The last measurement at or before this hour. */
const measuredAt = (hours: number) => Math.floor(hours / STEP_H + 1e-9) * STEP_H;

/** The picture and its figures, reckoned anew only when there is another measurement or another setting. */
function useWatched(setup: Omit<Watch, "hours"> | null, hours: number) {
  const at = measuredAt(hours);
  return useMemo(() => {
    if (!setup) return null;
    const watch: Watch = { ...setup, hours: at };
    const points = picture(watch);
    return { watch, points, shown: figures(watch, points) };
  }, [setup, at]);
}

/**
 * A telescope as large as the earth (`experiments.radiodish`): the reader's dishes, one stripe pattern a pair, and the
 * picture they add up to, from the browser port (`simulate/radiodish.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RadiodishPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.radiodish as RadiodishRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="radiodish"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.radiodish.at.dishes")}</p>
          <p>{t("experiments.radiodish.at.page")}</p>
        </>
      }
      whatHappens={<RadiodishModel />}
      computed={<RadiodishComputed />}
      sweetSpot={<RadiodishTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RadiodishPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The five of 2017 for the overview: the earth turns and the ring comes out. */
export function RadiodishPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.radiodish as RadiodishRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setClock((was) => (was > PREVIEW.to + PREVIEW.rest ? PREVIEW.from : was + dt * RATE)));
  const setup = useMemo(() => (start ? { ...start, places: OF_2017 } : null), [start]);
  const hours = Math.min(PREVIEW.to, clock);
  const watched = useWatched(setup, hours);
  if (!watched) return <PreviewPending />;
  return <DishView watch={watched.watch} hours={hours} points={watched.points} />;
}

/** The watch a check case asks for, over the reader's. */
function watchFrom(now: Watch, setting: CheckSetting): Watch {
  const names = typeof setting.places === "string" ? setting.places.split(" ") : now.places;
  return {
    ...now,
    places: PLACES.filter((place) => names.includes(place)),
    hours: clamp(settingNumber(setting, "hours", now.hours), HOURS),
    wave_mm: clamp(settingNumber(setting, "wave_mm", now.wave_mm), WAVES_MM),
    scene: SCENES.find((s) => s === setting.scene) ?? now.scene,
  };
}

/** What the reader is told: whether anything is measured, and whether the ring shows. */
function useStatus(watch: Watch, shown: DishFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.radiodish.play.status.${key}`, values);
  const n = formatNumber(shown.measured, 0, locale);
  const told: string[] = [];
  if (watch.places.includes("pole")) told.push(s("pole"));
  if (watch.places.length < 2) told.push(s("alone"));
  else if (shown.finest_uas === null) told.push(s("blind"));
  else if (shown.measured === 1) told.push(s("one"));
  else if (watch.scene === "spots") told.push(s("spots", { n }));
  else if (shown.ring) told.push(s("ring", { n }));
  else if (shown.finest_uas > RING_UAS) told.push(s("coarse", { uas: formatNumber(shown.finest_uas, 0, locale) }));
  else told.push(s("not_yet", { n }));
  return told.join(" ");
}

/** The hours, the radio wave, and the figures. */
function RadiodishControls({
  watch,
  shown,
  onChange,
}: {
  watch: Watch;
  shown: DishFigures;
  onChange: (next: Partial<Watch>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.radiodish.play.${key}`, values);
  const status = useStatus(watch, shown);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("hours")}
        hint={p("hours_hint")}
        unit="h"
        value={watch.hours}
        min={HOURS[0]}
        max={HOURS[1]}
        step={STEP_H}
        digits={2}
        onChange={(v) => onChange({ hours: clamp(v, HOURS) })}
      />
      <SliderField
        label={p("wave")}
        hint={p("wave_hint")}
        unit="mm"
        value={watch.wave_mm}
        min={WAVES_MM[0]}
        max={WAVES_MM[1]}
        step={0.05}
        digits={2}
        marks={[1.3]}
        onChange={(v) => onChange({ wave_mm: clamp(v, WAVES_MM) })}
      />
      <Figures
        tiles={[
          {
            key: "seeing",
            label: p("seeing"),
            value: shown.seeing,
            digits: 0,
            unit: "",
            note: p("seeing_of", { n: formatNumber(watch.places.length, 0, locale) }),
          },
          { key: "pairs", label: p("pairs"), value: shown.pairs, digits: 0, unit: "" },
          { key: "measured", label: p("measured"), value: shown.measured, digits: 0, unit: "" },
          { key: "longest", label: p("longest"), value: shown.longest_km, digits: 0, unit: "km" },
          { key: "finest", label: p("finest"), value: shown.finest_uas, digits: 1, unit: "µas" },
          { key: "likeness", label: p("likeness"), value: 100 * shown.likeness, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

/** Which dishes take part, what stands in the sky, and whether the picture is cleaned. */
function RadiodishChoices({ watch, onChange }: { watch: Watch; onChange: (next: Partial<Watch>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.radiodish.play.${key}`);
  return (
    <div className={`${SIDE.top} space-y-3`}>
      <CheckboxGroup
        legend={p("places")}
        layout="horizontal"
        value={[...watch.places]}
        onChange={(next: string[]) => onChange({ places: PLACES.filter((place) => next.includes(place)) })}
        options={PLACES.map((place) => ({ value: place, label: t(`experiments.radiodish.places.${place}`) }))}
      />
      <div className="flex flex-wrap items-end gap-3 pt-2">
        <ToggleGroup
          label={p("clean")}
          labelPlacement="above"
          size="sm"
          value={watch.clean ? "on" : "off"}
          onChange={(v: string) => onChange({ clean: v === "on" })}
          options={["off", "on"].map((v) => ({ value: v, label: p(`clean_${v}`) }))}
        />
        <ToggleGroup
          label={p("scene")}
          labelPlacement="above"
          size="sm"
          value={watch.scene}
          onChange={(scene: Scene) => onChange({ scene })}
          options={SCENES.map((s) => ({ value: s, label: p(`scene_${s}`) }))}
        />
      </div>
    </div>
  );
}

function RadiodishPlay({ start }: { start: Watch }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.radiodish.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [{ hours, ...rest }, setWatch] = useState<Watch>(start);
  const { places, wave_mm, scene, clean } = rest;
  const setup = useMemo(() => ({ places, wave_mm, scene, clean }), [places, wave_mm, scene, clean]);
  const watched = useWatched(setup, hours);
  const over = hours >= HOURS[1];
  useFrameLoop(running && !over, (dt) =>
    setWatch((was) => ({ ...was, hours: Math.min(HOURS[1], was.hours + dt * RATE) })),
  );

  /** The reader's hand. An hour set by hand stands still. */
  const change = (next: Partial<Watch>) => {
    if (next.hours !== undefined) setRunning(false);
    setWatch((was) => ({ ...was, ...next }));
  };
  /** Run: on from here, or once more from the start where the watch is over. */
  const run = (on: boolean) => {
    if (on && over) setWatch((was) => ({ ...was, hours: 0 }));
    setRunning(on);
  };
  // A check case's "Set it up": its hour stands still.
  useCheckSetting("radiodish", (setting) => {
    setRunning(false);
    setWatch((was) => watchFrom(was, setting));
    return true;
  });
  if (!watched) return null;
  const { watch, points, shown } = watched;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => change({ places: start.places, hours: 0 })}>
            {p("two")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ places: OF_2017, hours: HOURS[1] })}>
            {p("five")}
          </Button>
          <RunPauseButton running={running && !over} started={hours > 0} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <RadiodishChoices watch={watch} onChange={change} />
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <DishView watch={watch} hours={hours} points={points} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1" data-no-dock>
              <WavesView watch={watch} />
              <figcaption className="text-center text-caption text-muted">{p("waves_caption")}</figcaption>
            </figure>
            <figure className="space-y-1" data-no-dock>
              <SkyView scene={watch.scene} />
              <figcaption className="text-center text-caption text-muted">{p("sky_caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <RadiodishControls watch={watch} shown={shown} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
