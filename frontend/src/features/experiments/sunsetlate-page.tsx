import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SunsetlateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sunsetlate";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { HALF_SUN_MIN } from "./simulate/sextant";
import {
  AIR_C,
  figures,
  FROM_ARCMIN,
  LATITUDE_DEG,
  sinceMin,
  TO_ARCMIN,
  type Season,
  type Setup,
  type SunsetFigures,
} from "./simulate/sunsetlate";
import { SIDE } from "./stage";
import { SunsetlateComputed, SunsetlateModel, SunsetlateTrick } from "./sunsetlate-sections";
import { SceneView } from "./sunsetlate-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the Sun sinks in the run, minutes of arc a second: some eight seconds in all, at every latitude. */
const PACE = 10;
/** The preview's rest after the last of the Sun, minutes of arc on the same clock. */
const PREVIEW_REST = 10;
const SEASONS: readonly Season[] = ["equinox", "summer", "winter"];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, a number and a stretch of time in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sunsetlate.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const time = (minutes: number) => {
    const all = Math.round(minutes * 60);
    const seconds = n(all % 60, 0);
    return all < 60 ? p("seconds", { seconds }) : p("minutes", { minutes: n(Math.floor(all / 60), 0), seconds });
  };
  return { p, n, time };
}

/**
 * The Sun that has already set (`experiments.sunsetlate`): the Sun sinks into the sea twice, once where it truly stands and once
 * as the air shows it, from the browser port (`simulate/sunsetlate.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function SunsetlatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunsetlate as SunsetlateRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sunsetlate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sunsetlate.at.sunset")}</p>
          <p>{t("experiments.sunsetlate.at.eyes")}</p>
        </>
      }
      whatHappens={<SunsetlateModel />}
      computed={<SunsetlateComputed />}
      sweetSpot={<SunsetlateTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SunsetlatePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The sunset, again and again, for the overview. */
export function SunsetlatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunsetlate as SunsetlateRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [sunk, setSunk] = useState(0);
  useFrameLoop(running, (dt) => setSunk((was) => (was + dt * PACE) % (FROM_ARCMIN - TO_ARCMIN + PREVIEW_REST)));
  return <SceneView setup={start} height={Math.max(TO_ARCMIN, FROM_ARCMIN - sunk)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    latitude_deg: settingNumber(setting, "latitude_deg", was.latitude_deg),
    season: SEASONS.find((season) => season === setting.season) ?? was.season,
    air_c: settingNumber(setting, "air_c", was.air_c),
  };
}

/** What the line beside the drawing says: where the Sun and its image stand, by how much the image is late, and on a day near the
 *  polar circles why it goes no lower or higher. */
function useStatus(setup: Setup, shown: SunsetFigures, height: number): string {
  const { p, n, time } = useWords();
  const { noon_arcmin: noon, midnight_arcmin: midnight, gone_arcmin: gone, late_min: late } = shown;
  const at = (arcmin: number) => ({ at: n(arcmin / 60, 1) });
  if (noon <= gone) return p("status.night", at(noon));
  const says: string[] = [];
  const since = sinceMin(setup, height);
  if (height <= gone) {
    says.push(p("status.gone"));
    if (late !== null) says.push(p("status.late", { time: time(late) }));
  } else if (height <= -HALF_SUN_MIN) {
    says.push(p(Math.abs(height - shown.touch_arcmin) < 0.05 ? "status.touch" : "status.under"));
    if (since !== null) says.push(p("status.since", { time: time(since) }));
  } else says.push(p(height < HALF_SUN_MIN ? "status.dips" : "status.up"));
  if (noon <= -HALF_SUN_MIN) says.push(p("status.air_day"));
  if (height === noon) says.push(p("status.highest", at(noon)));
  if (height === midnight) says.push(p("status.lowest", at(midnight)));
  if (height === midnight && midnight <= -HALF_SUN_MIN && midnight > gone) says.push(p("status.air_night"));
  return says.join(" ");
}

/** The latitude and the air's temperature. */
function SunsetlateSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("latitude")}
        unit="°"
        value={setup.latitude_deg}
        min={LATITUDE_DEG[0]}
        max={LATITUDE_DEG[1]}
        step={1}
        digits={0}
        marks={[47]}
        hint={p("latitude_hint")}
        onChange={(v) => onChange({ latitude_deg: clamp(v, LATITUDE_DEG) })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        hint={p("air_hint")}
        onChange={(v) => onChange({ air_c: clamp(v, AIR_C) })}
      />
    </>
  );
}

/** How late the image goes, what lifts and flattens it, and from where on it stays all night. */
function SunsetlateTiles({ shown }: { shown: SunsetFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "late", label: p("late_tile"), value: shown.late_min, digits: 1, unit: "min" },
        { key: "longer", label: p("longer_tile"), value: shown.longer_min, digits: 1, unit: "min" },
        { key: "sinking", label: p("sinking_tile"), value: shown.sinking_min, digits: 1, unit: "min" },
        { key: "lift", label: p("lift_tile"), value: shown.lift_arcmin, digits: 1, unit: "′" },
        { key: "tall", label: p("tall_tile"), value: shown.tall_arcmin, digits: 1, unit: "′" },
        { key: "wide", label: p("wide_tile"), value: 2 * HALF_SUN_MIN, digits: 0, unit: "′" },
        { key: "all_night", label: p("all_night_tile"), value: shown.all_night_deg, digits: 1, unit: "°" },
        { key: "airless", label: p("airless_tile"), value: shown.all_night_airless_deg, digits: 1, unit: "°" },
      ]}
    />
  );
}

function SunsetlatePlay({ start }: { start: Setup }) {
  const { p } = useWords();
  // The Sun waits, so that the reader can look first.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The true height asked for; the Sun goes no higher than at noon and no lower than at midnight. */
  const [asked, setAsked] = useState<number>(FROM_ARCMIN);
  const shown = useMemo(() => figures(setup), [setup]);
  const { noon_arcmin: noon, midnight_arcmin: midnight, touch_arcmin: touch } = shown;
  const height = clamp(asked, [midnight, noon]);
  const end = Math.max(TO_ARCMIN, midnight);
  const top = Math.min(FROM_ARCMIN, noon);
  const moves = end < top;
  const touches = midnight <= touch && touch <= noon;
  const says = useStatus(setup, shown, height);

  useFrameLoop(running, (dt) => {
    const next = Math.max(end, height - dt * PACE);
    setAsked(next);
    if (next <= end) setRunning(false);
  });

  const hold = (at: number) => {
    setRunning(false);
    setAsked(at);
  };
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  /** Lets the Sun sink; for a reader who asked for reduced motion it touches the sea at once. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) return hold(touches ? touch : end);
    if (on && height <= end) setAsked(top);
    setRunning(on);
  };

  // A check case's "Set it up": its place, day and air, the image touching the sea.
  useCheckSetting("sunsetlate", (setting) => {
    const next = setupFrom(setup, setting);
    setSetup(next);
    hold(figures(next).touch_arcmin);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={height < top && height > end}
            disabled={!moves}
            onRunningChange={run}
          />
          <RestartButton onClick={() => setAsked(FROM_ARCMIN)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" disabled={!touches} onClick={() => hold(touch)}>
            {p("to_touch")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("season")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.season}
            onChange={(season: Season) => change({ season })}
            options={SEASONS.map((season) => ({ value: season, label: p(season) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} height={height} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          {/* A number typed while the Sun sinks would be overwritten by the next frame: the reader in a field stops it. */}
          <div className="space-y-4" onFocus={() => setRunning(false)}>
            <SliderField
              label={p("height")}
              unit="′"
              value={clamp(height, [TO_ARCMIN, FROM_ARCMIN])}
              min={TO_ARCMIN}
              max={FROM_ARCMIN}
              step={0.5}
              digits={1}
              disabled={!moves}
              hint={p("height_hint")}
              onChange={(v) => hold(clamp(v, [TO_ARCMIN, FROM_ARCMIN]))}
            />
            <SunsetlateSliders setup={setup} onChange={change} />
          </div>
          <SunsetlateTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
