import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EarpopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/earpop";
import { EarpopComputed, EarpopModel, EarpopTrick } from "./earpop-sections";
import { DifferenceChart, EarView, plain } from "./earpop-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLOSING_HPA,
  figures,
  MINUTES,
  moment,
  OPENING_HPA,
  RISE_M,
  VALLEY_M,
  type EarpopFigures,
  type Moment,
  type Ride,
  type Swallow,
} from "./simulate/earpop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One way takes this long on the screen, or longer where the tube opens so often that it would flicker. */
const WAY_S = 15;
const POPS_A_SECOND = 1.5;
/** Where the car stands for a reader who asked for reduced motion, as a share of the way up. */
const STANDS = 0.8;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));
const rideOf = ({ valley_m, rise_m, minutes, opening_hpa, swallow }: EarpopRequest): Ride => ({
  valley_m,
  rise_m,
  minutes,
  opening_hpa,
  swallow,
});

/** The ride a check case asks for, over the reader's. */
function rideFrom(current: Ride, setting: CheckSetting): Ride {
  const { swallow } = setting;
  return {
    valley_m: settingNumber(setting, "valley_m", current.valley_m),
    rise_m: settingNumber(setting, "rise_m", current.rise_m),
    minutes: settingNumber(setting, "minutes", current.minutes),
    opening_hpa: settingNumber(setting, "opening_hpa", current.opening_hpa),
    swallow: swallow === "never" || swallow === "minute" ? swallow : current.swallow,
  };
}

/**
 * The pop in the ear (`experiments.earpop`): the air shut in behind the eardrum on a cable car's way up and down, from the browser
 * port (`simulate/earpop.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EarpopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.earpop as EarpopRequest | undefined;
  const start = useMemo(() => (request ? rideOf(request) : null), [request]);
  return (
    <ExhibitFrame
      exhibit="earpop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.earpop.at.ride")}</p>
          <p>{t("experiments.earpop.at.play")}</p>
        </>
      }
      whatHappens={<EarpopModel />}
      computed={<EarpopComputed />}
      sweetSpot={<EarpopTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EarpopPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ride again and again, for the overview. */
export function EarpopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.earpop as EarpopRequest | undefined;
  return start ? <EarpopPlay start={rideOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** Whether the tube has just opened by itself: on the way up, the first quarter of what gathers between two pops. */
function justPopped(ride: Ride, now: Moment, minute: number): boolean {
  const fresh = CLOSING_HPA + (ride.opening_hpa - CLOSING_HPA) / 4;
  return now.popped && minute <= ride.minutes && now.difference_hpa < fresh;
}

/** Whether the passenger has just swallowed, by hand or at a full minute. */
function justSwallowed(ride: Ride, minute: number, swallows: readonly number[]): boolean {
  const own = ride.swallow === "minute" ? Math.floor(minute) : 0;
  const last = Math.max(own, ...swallows.filter((s) => s <= minute));
  return last > 0 && minute - last < Math.min(0.3, 0.04 * ride.minutes);
}

/** What the reader is told about the ear of the moment. */
function useStatus(ride: Ride, now: Moment, minute: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const difference = plain(now.difference_hpa, 1);
  let key = difference > 0 ? "out" : "in";
  if (minute === 0) key = "start";
  else if (difference === 0) key = "even";
  else if (justPopped(ride, now, minute)) key = "pop";
  const n = (v: number, digits: number) => formatNumber(plain(v, digits), digits, locale);
  const values: Record<string, string> = {
    difference: n(Math.abs(now.difference_hpa), 1),
    grams: n(now.grams, 1),
    height: n(now.height_m, 0),
    outside: n(now.outside_hpa, 0),
  };
  return t(`experiments.earpop.play.status.${key}`, values);
}

function tilesOf(p: (key: string) => string, found: EarpopFigures): Tile[] {
  return [
    {
      key: "first",
      label: p("first_tile"),
      value: found.first_m,
      digits: 0,
      unit: "m",
      note: found.first_m === null ? p("never_pops") : undefined,
    },
    { key: "pops", label: p("pops_tile"), value: found.pops, digits: 0 },
    { key: "short", label: p("short_tile"), value: found.short_hpa, digits: 1, unit: "hPa" },
    { key: "valley", label: p("valley_tile"), value: found.valley_hpa, digits: 0, unit: "hPa" },
    { key: "top", label: p("top_tile"), value: found.top_hpa, digits: 0, unit: "hPa" },
    { key: "push", label: p("push_tile"), value: found.push_n, digits: 3, unit: "N" },
  ];
}

/** The four sliders of the ride and the ear. */
function RideSliders({ ride, onRide }: { ride: Ride; onRide: (next: Ride) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.earpop.play.${key}`);
  const slider = (
    key: "rise" | "valley" | "way" | "opening",
    field: "rise_m" | "valley_m" | "minutes" | "opening_hpa",
    unit: string,
    [min, max]: readonly [number, number],
    step: number,
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={ride[field]}
      min={min}
      max={max}
      step={step}
      digits={0}
      hint={p(`${key}_hint`)}
      onChange={(v) => onRide({ ...ride, [field]: within(min, max, v) })}
    />
  );
  return (
    <>
      {slider("rise", "rise_m", "m", RISE_M, 10)}
      {slider("valley", "valley_m", "m", VALLEY_M, 10)}
      {slider("way", "minutes", "min", MINUTES, 1)}
      {slider("opening", "opening_hpa", "hPa", OPENING_HPA, 1)}
    </>
  );
}

function EarpopPlay({ start, preview = false, paused = false }: { start: Ride } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [ride, setRide] = useState(start);
  const [minute, setMinute] = useState(() => (preview || startsRunning() ? 0 : STANDS * start.minutes));
  const [swallows, setSwallows] = useState<number[]>([]);
  const found = useMemo(() => figures(ride), [ride]);
  const end = 2 * ride.minutes;
  const now = moment(ride, minute, swallows);
  const status = useStatus(ride, now, minute);

  // So slow that the tube opens at most `POPS_A_SECOND` times a second: nothing may flicker.
  const openings = Math.max(found.pops, ride.swallow === "minute" ? ride.minutes : 0);
  const wayS = Math.max(WAY_S, openings / POPS_A_SECOND);
  useFrameLoop(running, (dt) => {
    const next = minute + (dt * ride.minutes) / wayS;
    if (preview) {
      setMinute(next < end ? next : 0);
      return;
    }
    setMinute(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its ride, at the moment the case is about.
  useCheckSetting("earpop", (setting) => {
    if (preview) return false;
    const next = rideFrom(ride, setting);
    setRide(next);
    setSwallows([]);
    setMinute(within(0, 2 * next.minutes, settingNumber(setting, "clock_min", 0)));
    setRunning(false);
    return true;
  });

  const scene = (
    <EarView
      now={now}
      share={minute / end}
      open={justPopped(ride, now, minute) || justSwallowed(ride, minute, swallows)}
    />
  );
  if (preview) return scene;

  // Another ride begins in the valley.
  const change = (next: Ride) => {
    const moves = startsRunning();
    setRide(next);
    setSwallows([]);
    setMinute(moves ? 0 : STANDS * next.minutes);
    setRunning(moves);
  };
  const again = () => {
    setSwallows([]);
    setMinute(0);
  };
  const p = (key: string) => t(`experiments.earpop.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // Back in the valley: up once more.
              if (on && minute >= end) again();
              setRunning(on);
            }}
            started={minute > 0}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          <Button size="sm" onClick={() => setSwallows([...swallows.filter((s) => s < minute), minute])}>
            {p("swallow_now")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("swallow")}
            labelPlacement="above"
            size="sm"
            value={ride.swallow}
            onChange={(swallow: Swallow) => change({ ...ride, swallow })}
            options={[
              { value: "never", label: p("by_hand") },
              { value: "minute", label: p("every_minute") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DifferenceChart ride={ride} now={now} minute={minute} swallows={swallows} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.earpop.chart.difference_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* The clock moves this field: it stops when the reader goes there, or a typed time is written over. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("clock")}
              unit="min"
              value={minute}
              min={0}
              max={end}
              step={0.1}
              digits={1}
              hint={p("clock_hint")}
              onChange={(v) => {
                setRunning(false);
                setMinute(within(0, end, v));
              }}
            />
          </div>
          <RideSliders ride={ride} onRide={change} />
          <Figures tiles={tilesOf(p, found)} />
        </div>
      </div>
    </WidgetCard>
  );
}
