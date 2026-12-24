import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SwellRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/swell";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LEAST_GAP_H,
  LEAST_KM,
  LEAST_LONGEST_S,
  LEAST_SET,
  MOST_GAP_H,
  MOST_KM,
  MOST_LONGEST_S,
  MOST_SET,
  SHORTEST_S,
  arrivalD,
  figures,
  type Reckoned,
  type Setup,
  type SwellFigures,
} from "./simulate/swell";
import { SIDE } from "./stage";
import { SwellComputed, SwellModel, SwellTrick } from "./swell-sections";
import { ArrivalView, OceanView, SetView } from "./swell-views";
import { useExperimentsDefaults } from "./use-experiments";

type View = "ocean" | "set";

/** The days run past the last swell by this share, all of them in so many seconds. */
const PAST = 1.05;
const RUN_S = 24;
/** The set close up runs so many times faster than at sea, and is first seen this many seconds after its start. */
const FASTER = 10;
const SET_START_S = 30;
/** The preview's first day: the swell halfway to the beach. */
const PREVIEW_DAY = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const toTens = (km: number) => Math.round(km / 10) * 10;

/** The last day the page shows for a storm so far off, to a tenth. */
const endOf = (km: number) => Math.ceil(10 * PAST * arrivalD(km, SHORTEST_S)) / 10;

/**
 * The long waves that come first (`experiments.swell`): a far storm's swell on its way to a beach, where the waves
 * grow shorter from day to day, and what two readings tell of the storm; and a set of waves close up. From the browser
 * port (`simulate/swell.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SwellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swell as SwellRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="swell"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.swell.at.beach")}</p>
          <p>{t("experiments.swell.at.play")}</p>
        </>
      }
      whatHappens={<SwellModel />}
      computed={<SwellComputed />}
      sweetSpot={<SwellTrick longest={start?.longest_s ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SwellPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The swell crossing the ocean, again and again, for the overview. */
export function SwellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swell as SwellRequest | undefined;
  return start ? <SwellPlay start={{ ...start, days: PREVIEW_DAY }} preview paused={paused} /> : <PreviewPending />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    distance_km: n("distance_km"),
    days: n("days"),
    longest_s: n("longest_s"),
    gap_h: n("gap_h"),
    period_s: n("period_s"),
    set_waves: n("set_waves"),
  };
}

/** What the reader is told: what stands at the beach, and what two readings say of the storm. */
function useStatus(setup: Setup, shown: SwellFigures, view: View): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.swell.play.status.${key}`, values);
  /** A distance to ten kilometres: the readings give no more. */
  const tens = (km: number) => n(toTens(km));
  const told = (found: Reckoned) => {
    const readings = { gap: n(setup.gap_h), early: n(found.early_s, 1), late: n(found.late_s, 1) };
    if (found.km === null || found.days === null) return s("alike", { ...readings, least: tens(found.least_km) });
    const storm = { ...readings, km: tens(found.km), days: n(found.days, 1), least: tens(found.least_km) };
    return found.most_km === null ? s("open", storm) : s("both", { ...storm, most: tens(found.most_km) });
  };
  if (view === "set") {
    return s("set", { c: n(3.6 * shown.crest_ms), g: n(3.6 * shown.set_ms), min: n(shown.crest_life_s / 60, 1) });
  }
  if (setup.days === 0) return s("start", { km: n(setup.distance_km) });
  if (shown.reckoned) return told(shown.reckoned);
  if (shown.now_s !== null) return s("first", { s: n(shown.now_s, 1), gap: n(setup.gap_h) });
  if (shown.stage === "over") return s("over", { s: n(SHORTEST_S) });
  return s("calm", { km: n(shown.front_km), left: n(setup.distance_km - shown.front_km) });
}

/** The storm, the day and the time between the readings. */
function OceanSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.swell.play.${key}`);
  const end = endOf(setup.distance_km);
  return (
    <>
      <SliderField
        label={p("days")}
        unit={p("days_unit")}
        value={setup.days}
        min={0}
        max={end}
        step={0.05}
        digits={2}
        hint={p("days_hint")}
        onChange={(v) => onChange({ days: clamp(v, 0, end) })}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={setup.distance_km}
        min={LEAST_KM}
        max={MOST_KM}
        step={50}
        digits={0}
        hint={p("distance_hint")}
        onChange={(v) => {
          const km = clamp(v, LEAST_KM, MOST_KM);
          onChange({ distance_km: km, days: Math.min(setup.days, endOf(km)) });
        }}
      />
      <SliderField
        label={p("gap")}
        unit="h"
        value={setup.gap_h}
        min={LEAST_GAP_H}
        max={MOST_GAP_H}
        step={1}
        digits={0}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_h: clamp(v, LEAST_GAP_H, MOST_GAP_H) })}
      />
      <SliderField
        label={p("longest")}
        unit="s"
        value={setup.longest_s}
        min={LEAST_LONGEST_S}
        max={MOST_LONGEST_S}
        step={0.5}
        digits={1}
        hint={p("longest_hint")}
        onChange={(v) => onChange({ longest_s: clamp(v, LEAST_LONGEST_S, MOST_LONGEST_S) })}
      />
    </>
  );
}

/** The set close up: its waves' period and how many of them pass from lull to lull. */
function SetSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.swell.play.${key}`);
  return (
    <>
      <SliderField
        label={p("period")}
        unit="s"
        value={setup.period_s}
        min={SHORTEST_S}
        max={MOST_LONGEST_S}
        step={0.5}
        digits={1}
        hint={p("period_hint")}
        onChange={(v) => onChange({ period_s: clamp(v, SHORTEST_S, MOST_LONGEST_S) })}
      />
      <SliderField
        label={p("set_waves")}
        unit=""
        value={setup.set_waves}
        min={LEAST_SET}
        max={MOST_SET}
        step={0.5}
        digits={1}
        hint={p("set_waves_hint")}
        onChange={(v) => onChange({ set_waves: clamp(v, LEAST_SET, MOST_SET) })}
      />
    </>
  );
}

function SwellTiles({ shown, view }: { shown: SwellFigures; view: View }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.swell.play.${key}`);
  const { now_s, a_minute, reckoned } = shown;
  const km = reckoned?.km ?? null;
  const calm = now_s === null ? p("none") : undefined;
  const wait = km === null ? p("two") : undefined;
  const ocean = [
    { key: "now", label: p("now_tile"), value: now_s, digits: 1, unit: "s", note: calm },
    { key: "minute", label: p("minute_tile"), value: a_minute, digits: 1, note: calm },
    { key: "storm", label: p("storm_tile"), value: km === null ? null : toTens(km), digits: 0, unit: "km", note: wait },
    { key: "ago", label: p("ago_tile"), value: reckoned?.days, digits: 1, unit: p("days_unit"), note: wait },
    { key: "first", label: p("first_tile"), value: shown.first_d, digits: 1, unit: p("days_unit") },
    { key: "last", label: p("last_tile"), value: shown.last_d, digits: 1, unit: p("days_unit") },
  ];
  const set = [
    { key: "length", label: p("length_tile"), value: shown.length_m, digits: 0, unit: "m" },
    { key: "crest", label: p("crest_tile"), value: 3.6 * shown.crest_ms, digits: 1, unit: "km/h" },
    { key: "group", label: p("group_tile"), value: 3.6 * shown.set_ms, digits: 1, unit: "km/h" },
    { key: "seen", label: p("seen_tile"), value: shown.waves_seen, digits: 1 },
    { key: "pass", label: p("pass_tile"), value: shown.set_s, digits: 0, unit: "s" },
  ];
  return <Figures tiles={view === "set" ? set : ocean} />;
}

function SwellPlay({ start, preview = false, paused = false }: { start: SwellRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The page opens on a day with two readings to look at; the days wait for the reader's Start.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [view, setView] = useState<View>("ocean");
  const [seconds, setSeconds] = useState(SET_START_S);
  const end = endOf(setup.distance_km);
  const over = view === "ocean" && setup.days >= end;

  useFrameLoop(running && (preview || !over), (dt) => {
    if (view === "set") setSeconds(seconds + FASTER * dt);
    else if (over) setSetup({ ...setup, days: PREVIEW_DAY });
    else setSetup({ ...setup, days: Math.min(end, setup.days + (end / RUN_S) * dt) });
  });

  // A check case's "Set it up": its storm and day, or its set, standing still.
  useCheckSetting("swell", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setView(setting.view === "set" ? "set" : "ocean");
    setSeconds(SET_START_S);
    setRunning(false);
    return true;
  });

  const shown = figures(setup);
  const status = useStatus(setup, shown, view);
  if (preview) return <OceanView setup={setup} shown={shown} />;

  const p = (key: string) => t(`experiments.swell.play.${key}`);
  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  /** The clock of the view in sight back to its start. */
  const rewind = () => {
    if (view === "set") setSeconds(0);
    else change({ days: 0 });
  };
  /** Run at the last day begins with the storm again. */
  const go = (on: boolean) => {
    if (on && over) rewind();
    setRunning(on);
  };
  const firstSwell = () => {
    setRunning(false);
    change({ days: shown.first_d });
  };
  const picture =
    view === "set" ? (
      <SetView setup={setup} shown={shown} seconds={seconds} />
    ) : (
      <OceanView setup={setup} shown={shown} />
    );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={go}
            started={view === "set" ? seconds > 0 : setup.days > 0}
          />
          <RestartButton onClick={rewind} onRunningChange={setRunning} />
          {view === "ocean" && (
            <Button variant="secondary" size="sm" onClick={firstSwell}>
              {p("first_swell")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("view")}
            labelPlacement="above"
            size="sm"
            value={view}
            onChange={(v: View) => {
              setView(v);
              setRunning(false);
            }}
            options={[
              { value: "ocean", label: p("view_ocean") },
              { value: "set", label: p("view_set") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            {picture}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${view}`)}</figcaption>
          </figure>
          {view === "ocean" && (
            <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
              <ArrivalView setup={setup} shown={shown} end={end} />
              <figcaption className="text-center text-caption text-muted">{p("caption_arrival")}</figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {view === "set" ? (
            <SetSliders setup={setup} onChange={change} />
          ) : (
            <OceanSliders setup={setup} onChange={change} />
          )}
          <SwellTiles shown={shown} view={view} />
        </div>
      </div>
    </WidgetCard>
  );
}
