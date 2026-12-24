/**
 * The burglar's two cards on the page of the padlock anyone can close: `RaceCard`, a lock of 4 to 15 digits he splits
 * by dividing, slowed down so that the waiting can be watched, and `LongCard`, locks too long for that, the owner's work
 * against his on a scale of powers of ten.
 *
 * Apart from `padlock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Each card keeps its own
 * setting and clock, so the race's frames draw the race alone. The numbers are the port's (`simulate/padlock.ts`).
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { settingNumber, useCheckSetting } from "./check-setting";
import { raised } from "./keys-views";
import { BURGLAR_HUE, BurglarView, PUBLIC_HUE, SECRET_HUE } from "./padlock-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { BROKEN, contest, LEAST_LENGTH, longLock, MOST_LENGTH, RACE_PER_S, RACE_PRIMES } from "./simulate/padlock";
import { SIDE } from "./stage";

const RACE_LENGTHS = Object.keys(RACE_PRIMES).map(Number);
const LEAST_RACE = Math.min(...RACE_LENGTHS);
const MOST_RACE = Math.max(...RACE_LENGTHS);
const HOURS_A_YEAR = 365.25 * 24;

const within = (v: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(v)));

/** Seconds as the reader needs them: two digits after the point from a tenth on, else as many as show something. */
function writeSeconds(seconds: number, locale: string): string {
  if (seconds >= 0.1) return formatNumber(seconds, 1, locale);
  return formatNumber(seconds, Math.min(6, 1 - Math.floor(Math.log10(seconds))), locale);
}

/** The burglar with a lock of a few digits: his divisions one after another, and what the owner needs. */
export function RaceCard({ digits: start }: { digits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [digits, setDigits] = useState(start);
  const [clock, setClock] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const lock = contest(digits);
  const end = lock.divisions / RACE_PER_S;
  const found = clock >= end;
  const active = running && !found;
  useFrameLoop(active, (dt) => setClock((c) => Math.min(end, c + dt)));
  useCheckSetting("padlock", (setting) => {
    if (!("digits" in setting)) return false;
    const next = within(settingNumber(setting, "digits", digits), LEAST_RACE, MOST_RACE);
    setDigits(next);
    setRunning(false);
    setClock(contest(next).divisions / RACE_PER_S);
    return true;
  });
  const done = found ? lock.divisions : Math.floor(clock * RACE_PER_S);
  // The divisors in their order: 2, then 3, 5, 7 …
  const divisor = done < 2 ? 2 : 2 * done - 1;
  const p = (key: string, values?: Record<string, string>) => t(`experiments.padlock.race.${key}`, values);
  const w = (value: number) => formatNumber(value, 0, locale);
  const status = found
    ? p("found", {
        divisions: w(lock.divisions),
        seconds: writeSeconds(end, locale),
        p: w(lock.p),
        q: w(lock.q),
        d: w(lock.d),
        steps: w(lock.steps),
      })
    : p(clock > 0 ? "busy" : "ready", { divisions: w(done), digits: w(digits) });
  const run = (on: boolean) => {
    if (on && found) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={active} onRunningChange={run} started={clock > 0 && !found} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BurglarView n={lock.n} p={lock.p} q={lock.q} divisor={divisor} found={found} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("digits")}
            unit=""
            value={digits}
            min={LEAST_RACE}
            max={MOST_RACE}
            step={1}
            digits={0}
            hint={p("digits_hint")}
            onChange={(v) => {
              setDigits(within(v, LEAST_RACE, MOST_RACE));
              setRunning(false);
              setClock(0);
            }}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              { key: "divisions", label: p("divisions"), value: done, digits: 0 },
              { key: "steps", label: p("steps"), value: lock.steps, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Ten to `log10`, as a figure and its power of ten once it is a million or more. */
function scientific(log10: number): { value: number; digits: number; unit: string | undefined } {
  if (log10 < 6) return { value: 10 ** log10, digits: 0, unit: undefined };
  const whole = Math.floor(log10);
  return { value: 10 ** (log10 - whole), digits: 1, unit: `· 10${raised(whole)}` };
}

/** The work against the lock's length: the owner's steps, the divisions, the best method of 1978. */
function WorkChart({ length }: { length: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.padlock.long.${key}`);
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_LENGTH - LEAST_LENGTH + 1 }, (_, i) => {
        const work = longLock(LEAST_LENGTH + i);
        return {
          x: LEAST_LENGTH + i,
          divisions: work.divisions_log10,
          paper: work.paper_log10,
          owner: Math.log10(work.most_steps),
        };
      }),
    [],
  );
  const series = [
    { key: "divisions", label: c("by_dividing"), color: hue(BURGLAR_HUE) },
    { key: "paper", label: c("by_1978"), color: hue(PUBLIC_HUE), dashed: true },
    { key: "owner", label: c("by_owner"), color: hue(SECRET_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("axis_steps"), format: (v) => `10${raised(Math.round(v))}` }]}
        x={{ key: "x", title: c("axis_digits"), format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "x", value: length }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** Locks too long for dividing: their length, the chart, what 1978 reckoned and what has happened since. */
export function LongCard({ length: start }: { length: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [length, setLength] = useState(start);
  useCheckSetting("padlock", (setting) => {
    if (!("length" in setting)) return false;
    setLength(within(settingNumber(setting, "length", length), LEAST_LENGTH, MOST_LENGTH));
    return true;
  });
  const p = (key: string, values?: Record<string, string>) => t(`experiments.padlock.long.${key}`, values);
  const work = longLock(length);
  const years = 10 ** work.paper_years_log10;
  const { value, digits, unit } = scientific(work.paper_years_log10);
  const time =
    years >= 1
      ? p("years", { value: [formatNumber(value, digits, locale), unit].filter(Boolean).join(" ") })
      : years * 365.25 >= 1
        ? p("days", { value: formatNumber(years * 365.25, 0, locale) })
        : p("hours", { value: formatNumber(years * HOURS_A_YEAR, 1, locale) });
  const broken = BROKEN.find(([most]) => length <= most);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1" data-no-dock>
            <WorkChart length={length} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("length")}
            unit=""
            value={length}
            min={LEAST_LENGTH}
            max={MOST_LENGTH}
            step={1}
            digits={0}
            marks={BROKEN.map(([most]) => most)}
            hint={p("length_hint")}
            onChange={(v) => setLength(within(v, LEAST_LENGTH, MOST_LENGTH))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {p("status", { time })}{" "}
            {broken ? p("broken", { digits: String(broken[0]), year: String(broken[1]) }) : p("whole")}
          </p>
          <Figures
            tiles={[
              { key: "owner", label: p("owner_most"), value: work.most_steps, digits: 0 },
              { key: "paper", label: p("paper_steps"), ...scientific(work.paper_log10) },
              { key: "divisions", label: p("divisions"), ...scientific(work.divisions_log10) },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
