import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LeapyearRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/leapyear";
import { ExhibitFrame } from "./exhibit-frame";
import { LeapyearComputed, LeapyearModel, LeapyearTrick } from "./leapyear-sections";
import { dateText, DriftChart, SceneView, stretchOf } from "./leapyear-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CYCLE,
  figures,
  FROM_YEAR,
  RULES,
  YEAR_DAYS,
  YEARS,
  type Calendar,
  type CalendarFigures,
} from "./simulate/leapyear";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The run passes a stretch of the chart, 40, 400 or 4000 years, in so many seconds: slowly at first. */
const STRETCH_S = 10;
/** The council of Nicaea, whose 21 March the reform restored, and the years from it to the reform of 1582. */
const NICAEA = { rule: "julian", from_year: 325, years: 1257, year_days: 365.2422 } as const;
/** Spring counts as still near its date below so many days. */
const NEAR_DAYS = 2;
/** The preview: from late autumn without leap days on, years a second, and once round the seasons. */
const PREVIEW = { from: 340, pace: 40, round: 1508 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const whole = (v: number, bounds: readonly [number, number]) => Math.round(clamp(v, bounds));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.leapyear.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    date: (month: number, day: number) => dateText(month, day, locale),
  };
}

/**
 * The day that comes every four years (`experiments.leapyear`): a calendar whose rule for leap years the reader sets, run
 * through the centuries against the seasons, from the browser port (`simulate/leapyear.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LeapyearPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leapyear as LeapyearRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="leapyear"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.leapyear.at.calendar")}</p>
          <p>{t("experiments.leapyear.at.try")}</p>
        </>
      }
      whatHappens={<LeapyearModel />}
      computed={<LeapyearComputed />}
      sweetSpot={<LeapyearTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeapyearPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A calendar without leap days, whose Christmas wanders through the seasons, for the overview. */
export function LeapyearPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leapyear as LeapyearRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Calendar } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [elapsed, setElapsed] = useState(PREVIEW.from);
  useFrameLoop(running, (dt) => setElapsed((was) => (was + dt * PREVIEW.pace) % PREVIEW.round));
  return <SceneView calendar={{ ...start, rule: "none", years: Math.floor(elapsed) }} />;
}

/** What the reader is told once the years stand still: when spring begins, and where Christmas has got to. */
function useStatus(calendar: Calendar, shown: CalendarFigures, running: boolean): string {
  const { p, n, date } = useWords();
  if (running) return p("status.running");
  const year = String(calendar.from_year + calendar.years);
  if (calendar.years === 0) return p("status.start", { year });
  const christmas = p(`christmas.${shown.christmas}`);
  const days = Math.abs(shown.drift_days);
  if (days < NEAR_DAYS) return `${p("status.kept", { year })} ${christmas}`;
  const way = shown.drift_days > 0 ? "later" : "earlier";
  return `${p(`status.${way}`, { year, days: n(days, 1), date: date(shown.month, shown.day) })} ${christmas}`;
}

interface SettingProps {
  calendar: Calendar;
  onCalendar: (change: Partial<Calendar>) => void;
}

/** Which rule, and the button that sets the page to the reform of 1582. */
function LeapyearChoices({ calendar, onCalendar }: SettingProps) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("rule")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={calendar.rule}
        onChange={(v: string) => {
          const rule = RULES.find((key) => key === v);
          if (rule) onCalendar({ rule });
        }}
        options={RULES.map((key) => ({ value: key, label: p(`rules.${key}`) }))}
      />
      <Button variant="secondary" size="sm" onClick={() => onCalendar(NICAEA)}>
        {p("reform")}
      </Button>
    </div>
  );
}

/** The own rule: so many leap days in so many years, never more than one a year. */
function OwnRule({ calendar, onCalendar }: SettingProps) {
  const { p } = useWords();
  const { leap, cycle } = calendar;
  return (
    <>
      <SliderField
        label={p("leap")}
        unit=""
        value={leap}
        min={0}
        max={cycle}
        step={1}
        digits={0}
        onChange={(v) => onCalendar({ leap: whole(v, [0, cycle]) })}
      />
      <SliderField
        label={p("cycle")}
        unit=""
        value={cycle}
        min={CYCLE[0]}
        max={CYCLE[1]}
        step={1}
        digits={0}
        hint={p("cycle_hint")}
        onChange={(v) => {
          const next = whole(v, CYCLE);
          onCalendar({ cycle: next, leap: Math.min(leap, next) });
        }}
      />
    </>
  );
}

function LeapyearSliders({ calendar, onCalendar }: SettingProps) {
  const { p } = useWords();
  return (
    <>
      {calendar.rule === "own" && <OwnRule calendar={calendar} onCalendar={onCalendar} />}
      <SliderField
        label={p("years")}
        unit=""
        value={calendar.years}
        min={YEARS[0]}
        max={YEARS[1]}
        step={1}
        digits={0}
        onChange={(v) => onCalendar({ years: whole(v, YEARS) })}
      />
      <SliderField
        label={p("from")}
        unit=""
        value={calendar.from_year}
        min={FROM_YEAR[0]}
        max={FROM_YEAR[1]}
        step={1}
        digits={0}
        hint={p("from_hint")}
        onChange={(v) => onCalendar({ from_year: whole(v, FROM_YEAR) })}
      />
      <SliderField
        label={p("year_days")}
        unit="d"
        value={calendar.year_days}
        min={YEAR_DAYS[0]}
        max={YEAR_DAYS[1]}
        step={0.0001}
        digits={5}
        readoutClassName="w-40"
        marks={[365.2422, 365.25]}
        hint={p("year_days_hint")}
        onChange={(v) => onCalendar({ year_days: clamp(v, YEAR_DAYS) })}
      />
    </>
  );
}

function LeapyearTiles({ shown }: { shown: CalendarFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "drift", label: p("drift_tile"), value: shown.drift_days, digits: 1, unit: "d" },
        { key: "leaps", label: p("leaps_tile"), value: shown.leap_days, digits: 0 },
        { key: "mean", label: p("mean_tile"), value: shown.mean_days, digits: 5, unit: "d" },
        { key: "century", label: p("century_tile"), value: shown.century_days, digits: 2, unit: "d" },
        { key: "apart", label: p("apart_tile"), value: shown.years_a_day, digits: 0 },
      ]}
    />
  );
}

function LeapyearPlay({ start }: { start: Calendar }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const [rules, setRules] = useState<Calendar>(start);
  // The years gone by, with their fraction: the clock's own, the calendar counts whole ones.
  const [elapsed, setElapsed] = useState(start.years);
  const calendar = { ...rules, years: Math.floor(elapsed) };
  const shown = figures(calendar);
  // The clock stops by itself at the last year; the next run starts from the first.
  const over = elapsed >= YEARS[1];
  const running = wanted && !over;
  const status = useStatus(calendar, shown, running);

  useFrameLoop(running, (dt) => setElapsed((was) => Math.min(YEARS[1], was + (dt * stretchOf(was)) / STRETCH_S)));

  /** A setting moved. The years only if they were set, and then they stand still there to be looked at. */
  const change = (part: Partial<Calendar>) => {
    setRules((was) => ({ ...was, ...part }));
    if (part.years !== undefined) {
      setElapsed(part.years);
      setRunning(false);
    }
  };
  useCheckSetting("leapyear", (setting) => {
    change({
      rule: RULES.find((key) => key === setting.rule) ?? rules.rule,
      from_year: settingNumber(setting, "from_year", rules.from_year),
      years: settingNumber(setting, "years", calendar.years),
      year_days: settingNumber(setting, "year_days", rules.year_days),
    });
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) setElapsed(0);
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={elapsed > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => setElapsed(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <LeapyearChoices calendar={calendar} onCalendar={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView calendar={calendar} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <DriftChart calendar={calendar} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leapyear.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LeapyearSliders calendar={calendar} onCalendar={change} />
          <LeapyearTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
