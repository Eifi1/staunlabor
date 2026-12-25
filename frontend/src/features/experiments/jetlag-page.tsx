import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { JetlagRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/jetlag";
import { ExhibitFrame } from "./exhibit-frame";
import { JetlagComputed, JetlagModel, JetlagTrick } from "./jetlag-sections";
import { LagChart, LAST_DAY, SceneView } from "./jetlag-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, PERIOD_H, PULL_H, ZONES, type Clock, type ClockFigures } from "./simulate/jetlag";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many days pass in a second. */
const DAYS_A_SECOND = 1.5;
/** The preview's loop, in days. */
const PREVIEW_DAYS = 12;
/** An inner day of exactly a day, and the length measured under dim light (Czeisler and others, 1999). */
const EXACT_H = 24;
const MEASURED_H = 24.18;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.jetlag.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The clock in the head runs late (`experiments.jetlag`): two travellers over the same time zones, one east and one west, and
 * their inner clocks catching up day by day, from the browser port (`simulate/jetlag.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function JetlagPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jetlag as JetlagRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="jetlag"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jetlag.at.flight")}</p>
          <p>{t("experiments.jetlag.at.try")}</p>
        </>
      }
      whatHappens={<JetlagModel />}
      computed={<JetlagComputed />}
      sweetSpot={<JetlagTrick clock={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JetlagPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both clocks catching up, again and again, for the overview. */
export function JetlagPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jetlag as JetlagRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Clock } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [day, setDay] = useState(0);
  useFrameLoop(running, (dt) => setDay((was) => (was + dt * DAYS_A_SECOND) % PREVIEW_DAYS));
  return <SceneView clock={start} day={day} />;
}

/** How long each clock takes, and whether one of them goes the long way round. */
function useStatus(clock: Clock, shown: ClockFigures): string {
  const { p, n } = useWords();
  if (clock.zones <= 1) return p(clock.zones === 0 ? "status.none" : "status.one");
  if (shown.east_days === null || shown.west_days === null) return p("status.stuck");
  const east = n(shown.east_days, 1);
  const west = n(shown.west_days, 1);
  const longer = shown.east_days > shown.west_days ? "status.east" : "status.west";
  const days = east === west ? p("status.same", { days: east }) : p(longer, { east, west });
  if (shown.east_long) return `${days} ${p("status.east_long")}`;
  return shown.west_long ? `${days} ${p("status.west_long")}` : days;
}

interface SettingProps {
  clock: Clock;
  onClock: (change: Partial<Clock>) => void;
}

/** The flight, the day looked at, and the clock: its own day and how hard light pulls it. */
function JetlagSliders({
  clock,
  onClock,
  day,
  onDay,
  onHold,
}: SettingProps & { day: number; onDay: (day: number) => void; onHold: () => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("zones")}
        unit=""
        value={clock.zones}
        min={ZONES[0]}
        max={ZONES[1]}
        step={1}
        digits={0}
        hint={p("zones_hint")}
        onChange={(v) => onClock({ zones: Math.round(clamp(v, ZONES)) })}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("day")}
          unit="d"
          value={day}
          min={0}
          max={LAST_DAY}
          step={0.1}
          digits={1}
          onChange={(v) => onDay(clamp(v, [0, LAST_DAY]))}
        />
      </div>
      <SliderField
        label={p("period")}
        unit="h"
        value={clock.period_h}
        min={PERIOD_H[0]}
        max={PERIOD_H[1]}
        step={0.01}
        digits={2}
        hint={p("period_hint")}
        onChange={(v) => onClock({ period_h: clamp(v, PERIOD_H) })}
      />
      <SliderField
        label={p("pull")}
        unit="h/d"
        value={clock.pull_h}
        min={PULL_H[0]}
        max={PULL_H[1]}
        step={0.01}
        digits={2}
        hint={p("pull_hint")}
        onChange={(v) => onClock({ pull_h: clamp(v, PULL_H) })}
      />
    </>
  );
}

function JetlagTiles({ shown }: { shown: ClockFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "east", label: p("east_tile"), value: shown.east_days, digits: 1, unit: "d" },
        { key: "west", label: p("west_tile"), value: shown.west_days, digits: 1, unit: "d" },
        { key: "forward", label: p("forward_tile"), value: shown.forward_h * 60, digits: 0, unit: "min/d" },
        { key: "back", label: p("back_tile"), value: shown.back_h * 60, digits: 0, unit: "min/d" },
        { key: "drift", label: p("drift_tile"), value: shown.drift_h * 60, digits: 0, unit: "min/d" },
        {
          key: "turn",
          label: p("turn_tile"),
          value: shown.turn_h,
          digits: 1,
          unit: "h",
          note: p(`turn_way.${shown.turn_way}`),
        },
      ]}
    />
  );
}

function JetlagPlay({ start }: { start: Clock }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const [clock, setClock] = useState<Clock>(start);
  const [day, setDay] = useState(0);
  const shown = useMemo(() => figures(clock), [clock]);
  const status = useStatus(clock, shown);
  // The days stop by themselves at the last one; the next run starts at the landing.
  const over = day >= LAST_DAY;
  const running = wanted && !over;
  useFrameLoop(running, (dt) => setDay((was) => Math.min(LAST_DAY, was + dt * DAYS_A_SECOND)));

  const change = (part: Partial<Clock>) => setClock((was) => ({ ...was, ...part }));
  /** A day chosen by hand stands still to be looked at. */
  const look = (at: number) => {
    setDay(at);
    setRunning(false);
  };
  useCheckSetting("jetlag", (setting) => {
    change({
      period_h: settingNumber(setting, "period_h", clock.period_h),
      pull_h: settingNumber(setting, "pull_h", clock.pull_h),
      zones: settingNumber(setting, "zones", clock.zones),
    });
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) setDay(0);
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={day > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => change({ zones: 9 })}>
              {p("nine")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change({ period_h: EXACT_H })}>
              {p("exact")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => change({ period_h: MEASURED_H })}>
              {p("measured")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setClock(start)}>
              {p("start")}
            </Button>
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView clock={clock} day={day} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LagChart clock={clock} day={day} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.jetlag.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <JetlagSliders clock={clock} onClock={change} day={day} onDay={look} onHold={() => setRunning(false)} />
          <JetlagTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
