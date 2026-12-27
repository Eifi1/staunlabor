import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { EasterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/easter";
import { EasterComputed, EasterModel, EasterTrick } from "./easter-sections";
import { CycleChart, dateText, OftenChart, SceneKey, SceneView } from "./easter-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CYCLE, figures, nextApart, YEARS, type Easter, type EasterFigures } from "./simulate/easter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The years go by so many a second: slowly enough to find the egg in each. */
const PACE = 0.8;
/** The preview goes through one cycle of the moon. */
const PREVIEW_YEARS = CYCLE;

const wholeYear = (year: number) => Math.round(Math.min(YEARS[1], Math.max(YEARS[0], year)));

/** The page's words, and a day so many days after 21 March in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.easter.play.${key}`, o),
    date: (year: number, day: number) => dateText(year, day, locale, { day: "numeric", month: "long" }),
    moment: (year: number, day: number) =>
      dateText(year, day, locale, {
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
  };
}

/**
 * When Easter is (`experiments.easter`): the calendar's full moon and the Sunday after it for any year, beside the real
 * moon's, from the browser port (`simulate/easter.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function EasterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.easter as EasterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="easter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.easter.at.sheet")}</p>
          <p>{t("experiments.easter.at.try")}</p>
        </>
      }
      whatHappens={<EasterModel />}
      computed={<EasterComputed />}
      sweetSpot={<EasterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EasterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The years going by on the calendar sheet, for the overview. */
export function EasterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.easter as EasterRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Easter } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [elapsed, setElapsed] = useState(0);
  useFrameLoop(running, (dt) => setElapsed((was) => (was + dt * PACE) % PREVIEW_YEARS));
  return <SceneView easter={{ year: start.year + Math.floor(elapsed) }} />;
}

/** Which of the five sentences says how the rule's Easter stands to the sky's. */
function verdictOf(weeks: number): string {
  if (weeks === 0) return "same";
  if (Math.abs(weeks) === 1) return "week";
  return weeks > 0 ? "month_later" : "month_earlier";
}

/** What the reader is told once the year stands still: full moon and Easter by the rule, and by the sky if it differs. */
function useStatus(year: number, shown: EasterFigures, running: boolean): string {
  const { p, date } = useWords();
  if (running) return p("status.running");
  const rule = p("status.rule", {
    year: String(year),
    moon: date(year, shown.moon_day),
    easter: date(year, shown.easter_day),
  });
  const verdict = p(`status.${verdictOf(shown.weeks_apart)}`, {
    sky: date(year, shown.sky_easter),
    weeks: String(Math.abs(shown.weeks_apart)),
  });
  return `${rule} ${verdict}`;
}

function EasterTiles({ shown }: { shown: EasterFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "place", label: p("place_tile"), value: shown.place, digits: 0 },
        { key: "moon", label: p("moon_tile"), value: shown.moon_day, digits: 0, unit: "d" },
        { key: "wait", label: p("wait_tile"), value: shown.wait_days, digits: 0, unit: "d" },
        { key: "share", label: p("share_tile"), value: shown.share_percent, digits: 2, unit: "%" },
      ]}
    />
  );
}

function EasterPlay({ start }: { start: Easter }) {
  const { t } = useTranslation();
  const { p, moment } = useWords();
  const { running: wanted, setRunning } = useRunning({ initially: false });
  // The year with its fraction: the clock's own, the calendar knows whole ones.
  const [clock, setClock] = useState(start.year);
  const year = Math.floor(clock);
  const easter = { year };
  const shown = figures(easter);
  // The clock stops by itself at the last year; the next run starts from the page's first.
  const over = clock >= YEARS[1];
  const running = wanted && !over;
  const status = useStatus(year, shown, running);

  useFrameLoop(running, (dt) => setClock((was) => Math.min(YEARS[1], was + dt * PACE)));

  /** A year chosen stands still, to be looked at. */
  const choose = (next: number) => {
    setClock(wholeYear(next));
    setRunning(false);
  };
  useCheckSetting("easter", (setting) => {
    choose(settingNumber(setting, "year", year));
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) setClock(start.year);
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > start.year && !over} onRunningChange={run} />
          <RestartButton onClick={() => setClock(start.year)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView easter={easter} />
            <figcaption className="space-y-2">
              <SceneKey />
              <p className="text-center text-caption text-muted">{p("caption")}</p>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <CycleChart easter={easter} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.easter.chart.cycle_caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <OftenChart easter={easter} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.easter.chart.often_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("year")}
            unit=""
            value={year}
            min={YEARS[0]}
            max={YEARS[1]}
            step={1}
            digits={0}
            hint={p("year_hint")}
            onChange={choose}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => choose(nextApart(year))}>
              {p("apart")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={year + CYCLE > YEARS[1]}
              onClick={() => choose(year + CYCLE)}
            >
              {p("again")}
            </Button>
          </div>
          <EasterTiles shown={shown} />
          <p className="text-sm text-muted">
            {p("sky", { spring: moment(year, shown.sky_equinox), moon: moment(year, shown.sky_moon) })}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
