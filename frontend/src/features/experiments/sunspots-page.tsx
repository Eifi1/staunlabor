import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SunspotsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sunspots";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, LAST_DAY, type SeenFrom, type SunspotsFigures, type Watch } from "./simulate/sunspots";
import { SIDE } from "./stage";
import { SunspotsComputed, SunspotsModel, SunspotsTrick } from "./sunspots-sections";
import { PAGE_HIGHEST_DEG, RoundChart, SunView } from "./sunspots-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Days of the sun in a second of the page. */
const DAYS_A_SECOND = 3;
/** The preview begins on this day: both spots on the side we see, well apart. */
const PREVIEW_DAY = 80;
/** Below this lag, degrees, the two spots are said to be level. */
const LEVEL_DEG = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's. */
function watchFrom(current: Watch, setting: CheckSetting): Watch {
  const from = setting.seen_from;
  return {
    latitude_deg: settingNumber(setting, "latitude_deg", current.latitude_deg),
    day: settingNumber(setting, "day", current.day),
    seen_from: from === "earth" || from === "stars" ? from : current.seen_from,
  };
}

/**
 * The sun that laps itself (`experiments.sunspots`): two spots carried round by the turning sun, the
 * higher one falling behind, from the browser port (`simulate/sunspots.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SunspotsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sunspots as SunspotsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="sunspots"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sunspots.at.spots")}</p>
          <p>{t("experiments.sunspots.at.play")}</p>
          <p>{t("experiments.sunspots.at.eyes")}</p>
        </>
      }
      whatHappens={<SunspotsModel />}
      computed={<SunspotsComputed />}
      sweetSpot={<SunspotsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SunspotsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two spots wandering over the disc, for the overview. */
export function SunspotsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [day, setDay] = useState(PREVIEW_DAY);
  useFrameLoop(running, (dt) => setDay((d) => (d + dt * DAYS_A_SECOND) % LAST_DAY));
  const start = defaults.data?.sunspots as SunspotsRequest | undefined;
  return start ? <SunView watch={{ ...start, day }} /> : <PreviewPending />;
}

/** What the reader is told: how far the higher spot is behind, or that nothing can be. */
function useStatus(watch: Watch, shown: SunspotsFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sunspots.play.status.${key}`, o);
  const lat = n(watch.latitude_deg);
  if (watch.latitude_deg === 0) return p("same");
  // Up to half a day the page still counts day 0.
  if (Math.round(watch.day) === 0) return p("start", { lat });
  const day = n(watch.day);
  // Half a degree to either side of a whole round: "360° behind" and "a round and 0° ahead" would both mislead.
  if (Math.round(shown.lag_deg) === 360) return p("lapping", { day, lat });
  if (shown.laps > 0) return p("lapped", { day, lat, lag: n(shown.rest_deg) });
  if (shown.lag_deg < LEVEL_DEG) return p("level", { day, lat });
  return p("behind", { day, lat, lag: n(shown.lag_deg, shown.lag_deg < 10 ? 1 : 0) });
}

function SunspotsReadings({ shown }: { shown: SunspotsFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sunspots.play.${key}`);
  const days = p("days_unit");
  return (
    <Figures
      tiles={[
        { key: "equator_days", label: p("equator_days"), value: shown.equator_days, digits: 1, unit: days },
        { key: "spot_days", label: p("spot_days"), value: shown.spot_days, digits: 1, unit: days },
        { key: "rate", label: p("rate"), value: shown.spot_rate, digits: 2, unit: "°/d" },
        { key: "lag", label: p("lag"), value: shown.lag_deg, digits: 1, unit: "°" },
        {
          key: "lap_days",
          label: p("lap_days"),
          value: shown.lap_days,
          digits: 0,
          unit: days,
          note: p(shown.lap_days === null ? "never" : "lap_note"),
        },
      ]}
    />
  );
}

/** The second spot's latitude and the day, beside the views. */
function SunspotsSliders({ watch, onWatch }: { watch: Watch; onWatch: (next: Watch) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sunspots.play.${key}`);
  return (
    <>
      <SliderField
        label={p("latitude")}
        unit="°"
        value={watch.latitude_deg}
        min={0}
        max={PAGE_HIGHEST_DEG}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("latitude_hint")}
        onChange={(v) => onWatch({ ...watch, latitude_deg: clamp(v, 0, PAGE_HIGHEST_DEG) })}
      />
      <SliderField
        label={p("day")}
        unit={p("days_unit")}
        value={watch.day}
        min={0}
        max={LAST_DAY}
        step={1}
        digits={0}
        hint={p("day_hint")}
        onChange={(v) => onWatch({ ...watch, day: clamp(v, 0, LAST_DAY) })}
      />
    </>
  );
}

function SunspotsPlay({ start }: { start: Watch }) {
  const { t } = useTranslation();
  const [watch, setWatch] = useState(start);
  const { running: wanted, setRunning } = useRunning({});
  // After the last day the clock stands, and its button offers to run again, from day naught.
  const running = wanted && watch.day < LAST_DAY;
  const shown = figures(watch);
  const status = useStatus(watch, shown);
  const at = (day: number) => setWatch((w) => ({ ...w, day }));

  useFrameLoop(running, (dt) => setWatch((w) => ({ ...w, day: Math.min(LAST_DAY, w.day + dt * DAYS_A_SECOND) })));

  const run = (on: boolean) => {
    if (on && watch.day >= LAST_DAY) at(0);
    setRunning(on);
  };
  /** To where the reader asked, and held there: a running clock would carry the day off again. */
  const hold = (next: Watch) => {
    if (next.day !== watch.day) setRunning(false);
    setWatch(next);
  };

  // A check case's "Set it up": its spot, its day and from where the sun is seen, the clock held.
  useCheckSetting("sunspots", (setting) => {
    setRunning(false);
    setWatch(watchFrom(watch, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.sunspots.play.${key}`, o);
  const next = shown.next_day;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={watch.day > 0} />
          <RestartButton onClick={() => at(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={next === null}
            onClick={() => next !== null && hold({ ...watch, day: next })}
          >
            {p("round")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("seen_from")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={watch.seen_from}
            onChange={(v: SeenFrom) => setWatch({ ...watch, seen_from: v })}
            options={[
              { value: "earth", label: p("from_earth") },
              { value: "stars", label: p("from_stars") },
            ]}
          />
          <StatusLine className="min-h-12 text-sm font-medium text-primary">{status}</StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SunView watch={watch} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { days: String(DAYS_A_SECOND) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RoundChart watch={watch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sunspots.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SunspotsSliders watch={watch} onWatch={hold} />
          <SunspotsReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
