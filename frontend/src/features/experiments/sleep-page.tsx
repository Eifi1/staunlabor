import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SleepRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sleep";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  DISTURBANCES,
  figures,
  lower,
  misses,
  pressure,
  sleepiness,
  stretchAt,
  upper,
  week,
  type Disturbance,
  type Sleeper,
  type SleepFigures,
  type Stretch,
} from "./simulate/sleep";
import { SleepComputed, SleepModel, SleepTrick } from "./sleep-sections";
import { PressureView, SleepyView, WeekView, clockOf } from "./sleep-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.sleep.play.status",
  widest: {
    awake: { awake: "00.0" },
    over: { over: "00" },
    asleep: { s: "00", mark: "00" },
  },
};

/** The sliders' ends: the two time constants, h, and the clock's swing, points;
 *  then the hours kept awake, the nap's hour and length, the shifts, the zones. */
const RISE = { lowest: 14, highest: 26 } as const;
const FALL = { lowest: 3, highest: 6 } as const;
const SWING = { lowest: 0, highest: 20 } as const;
const AWAKE = { lowest: 16, highest: 72 } as const;
const NAP_AT = { lowest: 10, highest: 21 } as const;
const NAP = { lowest: 0.25, highest: 3 } as const;
const NIGHTS = { lowest: 1, highest: 5 } as const;
const ZONES = { lowest: -12, highest: 12 } as const;
/** The week's end, h, and the hour the play starts at: just awake on day 2. */
const END = 24 * DAYS;
const START_H = 31.25;
/** How fast the hours run: two, six and twelve a second. */
const SPEEDS = [2, 6, 12] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's loop: three days from the second one's midnight, six hours a second. */
const PREVIEW = { from: 24, rate: 6, loop: 72 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The sleeper a check case asks for, over the reader's. */
function setupFrom(current: Sleeper, setting: CheckSetting): Sleeper {
  const n = (key: Exclude<keyof Sleeper, "what">) => settingNumber(setting, key, current[key]);
  return {
    rise_h: n("rise_h"),
    fall_h: n("fall_h"),
    swing: n("swing"),
    what: DISTURBANCES.find((d) => d === setting.what) ?? current.what,
    awake_h: n("awake_h"),
    nap_at: n("nap_at"),
    nap_h: n("nap_h"),
    nights: n("nights"),
    zones: n("zones"),
  };
}

/** The next time it is `clock` o'clock after `hour`; past the week, the one of day 3. */
function nextAt(clock: number, hour: number): number {
  const next = 24 * Math.floor((hour - clock) / 24 + 1 + 1e-9) + clock;
  return next <= END ? next : 48 + clock;
}

/**
 * Why one gets tired (`experiments.sleep`): the sleep pressure climbs while one
 * is awake and falls in sleep, and the inner clock moves the mark at which one
 * falls asleep; a week with a night without sleep, a nap, night shifts or a
 * flight in it. From the browser port (`simulate/sleep.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SleepPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sleep as SleepRequest | undefined) ?? null;
  const [chosen, setSleeper] = useState<Sleeper | null>(null);
  const sleeper = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="sleep"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sleep.at.week")}</p>
          <p>{t("experiments.sleep.at.play")}</p>
          <p>{t("experiments.sleep.at.end")}</p>
        </>
      }
      whatHappens={<SleepModel />}
      computed={<SleepComputed />}
      sweetSpot={<SleepTrick z={sleeper} />}
    >
      {defaults.isPending || !sleeper ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SleepPlay sleeper={sleeper} onSleeper={setSleeper} />
      )}
    </ExhibitFrame>
  );
}

/** Three days with a night without sleep in them, again and again, for the overview. */
export function SleepPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sleep as SleepRequest | undefined;
  return start ? <SleepPlay sleeper={start} preview paused={paused} /> : <PreviewPending />;
}

/** Whether the sleeper has no fixed hour: a clock that swings too little lets every
 *  undisturbed evening fall at another hour than the last. */
function wanders(z: Sleeper): boolean {
  const beds = week({ ...z, what: "usual" }).filter((x) => x.asleep && x.start > 0);
  const [before, last] = beds.slice(-2);
  return Math.abs(last.start - before.start - 24) > 0.02;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: asleep or awake since when, and the pressure against its threshold. */
function statusOf(s: Say, z: Sleeper, stretches: readonly Stretch[], hour: number, locale: string) {
  const percent = (v: number) => formatNumber(100 * v, 0, locale);
  const now = stretchAt(stretches, hour);
  const values = {
    day: String(Math.min(DAYS, Math.floor(hour / 24) + 1)),
    clock: clockOf(hour),
    s: percent(pressure(z, stretches, hour)),
  };
  if (now.asleep) return s("asleep", { ...values, mark: percent(lower(z, hour)) });
  const over = sleepiness(z, stretches, hour);
  const awake = { ...values, awake: formatNumber(hour - now.start, 1, locale), mark: percent(upper(z, hour)) };
  if (over < 0.005) return s("awake", awake);
  return s("over", { ...awake, over: percent(over) });
}

/** The slider or two of what disturbs the week. */
function DisturbanceSliders({ sleeper, onSleeper }: { sleeper: Sleeper; onSleeper: (next: Sleeper) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sleep.play.${key}`);
  if (sleeper.what === "awake") {
    return (
      <SliderField
        label={p("awake")}
        unit="h"
        value={sleeper.awake_h}
        min={AWAKE.lowest}
        max={AWAKE.highest}
        step={1}
        digits={0}
        marks={[24, 40, 64]}
        hint={p("awake_hint")}
        onChange={(v) => onSleeper({ ...sleeper, awake_h: clamp(v, AWAKE.lowest, AWAKE.highest) })}
      />
    );
  }
  if (sleeper.what === "nap") {
    return (
      <>
        <SliderField
          label={p("nap_at")}
          unit="h"
          value={sleeper.nap_at}
          min={NAP_AT.lowest}
          max={NAP_AT.highest}
          step={0.5}
          digits={1}
          hint={p("nap_at_hint")}
          onChange={(v) => onSleeper({ ...sleeper, nap_at: clamp(v, NAP_AT.lowest, NAP_AT.highest) })}
        />
        <SliderField
          label={p("nap")}
          unit="h"
          value={sleeper.nap_h}
          min={NAP.lowest}
          max={NAP.highest}
          step={0.25}
          digits={2}
          hint={p("nap_hint")}
          onChange={(v) => onSleeper({ ...sleeper, nap_h: clamp(v, NAP.lowest, NAP.highest) })}
        />
      </>
    );
  }
  if (sleeper.what === "shift") {
    return (
      <SliderField
        label={p("nights")}
        unit=""
        value={sleeper.nights}
        min={NIGHTS.lowest}
        max={NIGHTS.highest}
        step={1}
        digits={0}
        hint={p("nights_hint")}
        onChange={(v) => onSleeper({ ...sleeper, nights: Math.round(clamp(v, NIGHTS.lowest, NIGHTS.highest)) })}
      />
    );
  }
  if (sleeper.what === "flight") {
    return (
      <SliderField
        label={p("zones")}
        unit="h"
        value={sleeper.zones}
        min={ZONES.lowest}
        max={ZONES.highest}
        step={1}
        digits={0}
        marks={[-6, 0, 6]}
        hint={p("zones_hint")}
        onChange={(v) => onSleeper({ ...sleeper, zones: clamp(v, ZONES.lowest, ZONES.highest) })}
      />
    );
  }
  return null;
}

/** The sleeper's own three: how slowly the pressure climbs and falls, how far the clock swings. */
function SleeperSliders({ sleeper, onSleeper }: { sleeper: Sleeper; onSleeper: (next: Sleeper) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sleep.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rise")}
        unit="h"
        value={sleeper.rise_h}
        min={RISE.lowest}
        max={RISE.highest}
        step={0.02}
        digits={2}
        marks={[18.18]}
        hint={p("rise_hint")}
        onChange={(v) => onSleeper({ ...sleeper, rise_h: clamp(v, RISE.lowest, RISE.highest) })}
      />
      <SliderField
        label={p("fall")}
        unit="h"
        value={sleeper.fall_h}
        min={FALL.lowest}
        max={FALL.highest}
        step={0.1}
        digits={1}
        marks={[4.2]}
        hint={p("fall_hint")}
        onChange={(v) => onSleeper({ ...sleeper, fall_h: clamp(v, FALL.lowest, FALL.highest) })}
      />
      <SliderField
        label={p("swing")}
        unit={p("points")}
        value={100 * sleeper.swing}
        min={SWING.lowest}
        max={SWING.highest}
        step={1}
        digits={0}
        marks={[12]}
        hint={p("swing_hint")}
        onChange={(v) => onSleeper({ ...sleeper, swing: clamp(v, SWING.lowest, SWING.highest) / 100 })}
      />
    </>
  );
}

/** The sliders, the status, the habit in words and the figures, beside the views. */
function SleepControls({
  sleeper,
  onSleeper,
  shown,
  status,
}: {
  sleeper: Sleeper;
  onSleeper: (next: Sleeper) => void;
  shown: SleepFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sleep.play.${key}`, o);
  const off = useMemo(() => misses(sleeper), [sleeper]);
  const drifting = useMemo(() => wanders(sleeper), [sleeper]);
  const next = shown.next_bed;
  return (
    <>
      <DisturbanceSliders sleeper={sleeper} onSleeper={onSleeper} />
      <SleeperSliders sleeper={sleeper} onSleeper={onSleeper} />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <p className="text-sm">
        {drifting
          ? p("wanders")
          : p("habit", { bed: clockOf(shown.usual_bed ?? 0), wake: clockOf(shown.usual_wake ?? 0) })}{" "}
        {next !== null &&
          sleeper.what !== "usual" &&
          p("next", {
            day: String(Math.floor(next / 24) + 1),
            bed: clockOf(next),
            wake: clockOf(next + (shown.next_h ?? 0)),
          })}
      </p>
      <Figures
        tiles={[
          { key: "usual", label: p("usual_tile"), value: drifting ? null : shown.usual_h, digits: 1, unit: "h" },
          {
            key: "next",
            label: p("next_tile"),
            value: sleeper.what === "usual" ? null : shown.next_h,
            digits: 1,
            unit: "h",
          },
          { key: "mean", label: p("mean_tile"), value: shown.slept_a_day, digits: 1, unit: "h" },
          {
            key: "sleepiest",
            label: p("sleepiest_tile"),
            value: Math.max(0, 100 * shown.sleepiest),
            digits: 0,
            unit: p("points"),
          },
          { key: "misses", label: p("misses_tile"), value: off, digits: 1, unit: "h" },
        ]}
      />
    </>
  );
}

function SleepPlay({
  sleeper,
  onSleeper,
  preview = false,
  paused = false,
}: { sleeper: Sleeper; onSleeper?: (next: Sleeper) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [hour, setHour] = useState<number>(preview ? PREVIEW.from : START_H);
  const [speed, setSpeed] = useState<Speed>(6);
  // The week changes with the sleeper, not with the hour: once, not every frame.
  const stretches = useMemo(() => week(sleeper), [sleeper]);
  const shown = useMemo(() => figures(sleeper, stretches), [sleeper, stretches]);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setHour((h) => PREVIEW.from + ((h - PREVIEW.from + dt * PREVIEW.rate) % PREVIEW.loop));
      return;
    }
    const next = hour + dt * speed;
    setHour(Math.min(next, END));
    if (next >= END) setRunning(false);
  });

  // A check case's "Set it up": its sleeper, stopped at the hour the case reads.
  useCheckSetting("sleep", (setting) => {
    if (preview || !onSleeper) return false;
    onSleeper(setupFrom(sleeper, setting));
    setHour(clamp(settingNumber(setting, "hour", START_H), 0, END));
    setRunning(false);
    return true;
  });

  const scene = <PressureView z={sleeper} stretches={stretches} hour={hour} />;
  if (preview || !onSleeper) return scene;

  const p = (key: string) => t(`experiments.sleep.play.${key}`);
  /** Run on, from the start again where the week is over. */
  const go = (on: boolean) => {
    if (on && hour >= END) setHour(START_H);
    setRunning(on);
  };
  const jump = (clock: number) => {
    setRunning(false);
    setHour(nextAt(clock, hour));
  };
  const say: Say = (key, o) => t(`experiments.sleep.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={hour !== START_H} />
          <RestartButton onClick={() => setHour(START_H)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => jump(5)}>
            {p("to_five")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => jump(12)}>
            {p("to_noon")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("what")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={sleeper.what}
            onChange={(what: Disturbance) => onSleeper({ ...sleeper, what })}
            options={DISTURBANCES.map((what) => ({ value: what, label: p(`whats.${what}`) }))}
          />
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.sleep.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WeekView z={sleeper} stretches={stretches} hour={hour} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sleep.week.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SleepyView z={sleeper} stretches={stretches} hour={hour} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sleep.sleepy.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SleepControls
            sleeper={sleeper}
            onSleeper={onSleeper}
            shown={shown}
            status={statusOf(say, sleeper, stretches, hour, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
