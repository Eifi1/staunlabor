import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HundredfloodRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hundredflood";
import { ExhibitFrame } from "./exhibit-frame";
import { HundredfloodComputed, HundredfloodModel, HundredfloodTrick } from "./hundredflood-sections";
import { RecordView, StreetView } from "./hundredflood-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DRIFT,
  MEASURED,
  PERIOD,
  RAREST,
  YEARS,
  band,
  level,
  outlook,
  record,
  street,
  type FloodRecord,
} from "./simulate/hundredflood";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.hundredflood.status",
  widest: {
    after: { year: "00", wet: "00", expected: "00" },
  },
};

type Setup = HundredfloodRequest;

/** A year passes in so many seconds: slower than three times a second, so that no water flickers. */
const YEAR_S = 0.36;

const whole = (value: number, [low, high]: readonly [number, number]) =>
  Math.min(high, Math.max(low, Math.round(value)));
/** Other rivers and another record: the next dice. */
const reseeded = (setup: Setup): Setup => ({ ...setup, seed: (setup.seed + 1) % 2 ** 32 });

/**
 * The hundred-year flood (`experiments.hundredflood`): a hundred houses on a hundred rivers, years passing, and who stands in water; and
 * a measured record from which the hundred-year flow is read, too high or too low. From the browser port (`simulate/hundredflood.ts`,
 * held to the engine by `simulate.test.ts`). No route; nothing stored or sent.
 */
export function HundredfloodPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hundredflood;
  return (
    <ExhibitFrame
      exhibit="hundredflood"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hundredflood.at.houses")}</p>
          <p>{t("experiments.hundredflood.at.do")}</p>
        </>
      }
      whatHappens={<HundredfloodModel />}
      computed={<HundredfloodComputed />}
      sweetSpot={<HundredfloodTrick />}
    >
      {start ? (
        <HundredfloodPlay start={start} />
      ) : (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      )}
    </ExhibitFrame>
  );
}

function HundredfloodPlay({ start }: { start: Setup }) {
  const [setup, setSetup] = useState(start);
  /** The dice of the record are its own, so that new rivers for the houses leave it alone. */
  const [recordSeed, setRecordSeed] = useState(start.seed);
  const { running, setRunning } = useRunning({ initially: false });
  const [year, setYear] = useState(0);

  /** A change shows all its years at once, and stops the run, so that no frame overwrites a number being typed. */
  const open = (next: Setup) => {
    setRunning(false);
    setSetup(next);
    setYear(next.years);
  };

  useCheckSetting("hundredflood", ({ period, years, drift, measured }) => {
    open({
      ...start,
      period: Number(period),
      years: Number(years),
      drift: Number(drift),
      measured: Number(measured),
    });
    setRecordSeed(start.seed);
    return true;
  });

  return (
    <>
      <StreetCard setup={setup} year={year} running={running} onRunning={setRunning} onYear={setYear} onOpen={open} />
      <RecordCard
        setup={{ ...setup, seed: recordSeed }}
        onMeasured={(measured) => setSetup((was) => ({ ...was, measured }))}
        onNext={() => setRecordSeed((was) => (was + 1) % 2 ** 32)}
      />
    </>
  );
}

function StreetCard({
  setup,
  year,
  running,
  onRunning,
  onYear,
  onOpen,
}: {
  setup: Setup;
  year: number;
  running: boolean;
  onRunning: (running: boolean) => void;
  onYear: (year: number) => void;
  onOpen: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hundredflood.play.${key}`);
  const waited = useRef(0);
  const floods = useMemo(() => street(setup), [setup]);
  const done = year >= setup.years;

  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < YEAR_S) return;
    waited.current = 0;
    onYear(year + 1);
    if (year + 1 >= setup.years) onRunning(false);
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} started={year > 0} disabled={done} onRunningChange={onRunning} />
          <RestartButton onClick={() => onYear(0)} onRunningChange={onRunning} />
          <IconAction icon={Dices} label={p("next")} onClick={() => onOpen(reseeded(setup))} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <StreetView floods={floods} year={year} years={setup.years} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status setup={setup} floods={floods} year={year} />
        </div>
        {/* A run would overwrite a number being typed. */}
        <div className={SIDE.column} onFocusCapture={() => onRunning(false)}>
          <StreetControls setup={setup} onOpen={onOpen} />
          <OutlookTiles setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line under the houses: how many have stood in water so far, and how many would on average after as many years. */
function Status({ setup, floods, year }: { setup: Setup; floods: readonly (readonly number[])[]; year: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.hundredflood.status.${key}`, values);
  const expected = (years: number) => formatNumber(100 * (1 - outlook({ ...setup, years }).never), 1, locale);
  const times = floods.map((found) => found.filter((one) => one <= year).length);
  return (
    <StatusLine room={ROOM}>
      {year === 0
        ? s("before", { years: String(setup.years), expected: expected(setup.years) })
        : s("after", {
            year: String(year),
            wet: String(times.filter((n) => n > 0).length),
            again: String(times.filter((n) => n > 1).length),
            expected: expected(year),
          })}
    </StatusLine>
  );
}

/** The flood the houses are safe up to, the years, and the river's drift. */
function StreetControls({ setup, onOpen }: { setup: Setup; onOpen: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hundredflood.play.${key}`);
  return (
    <>
      <SliderField
        label={p("years")}
        unit={p("years_unit")}
        value={setup.years}
        min={YEARS[0]}
        max={YEARS[1]}
        step={1}
        digits={0}
        onChange={(v) => onOpen({ ...setup, years: whole(v, YEARS) })}
      />
      <SliderField
        label={p("period")}
        unit={p("years_unit")}
        value={setup.period}
        min={PERIOD[0]}
        max={PERIOD[1]}
        step={1}
        digits={0}
        log
        hint={p("period_hint")}
        onChange={(v) => onOpen({ ...setup, period: whole(v, PERIOD) })}
      />
      <SliderField
        label={p("drift")}
        unit={p("drift_unit")}
        readoutClassName="w-48"
        value={setup.drift}
        min={DRIFT[0]}
        max={DRIFT[1]}
        step={0.01}
        digits={2}
        hint={p("drift_hint")}
        onChange={(v) => onOpen({ ...setup, drift: Math.min(DRIFT[1], Math.max(DRIFT[0], v)) })}
      />
    </>
  );
}

/** What the years hold for one house, and how high it stands. */
function OutlookTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.hundredflood.figures.${key}`);
  const { level: height, never, once, more, last_period: last } = outlook(setup);
  return (
    <Figures
      title={f("house_title")}
      tiles={[
        { key: "never", label: f("never"), value: 100 * never, digits: 1, unit: "%" },
        { key: "once", label: f("once"), value: 100 * once, digits: 1, unit: "%" },
        { key: "more", label: f("more"), value: 100 * more, digits: 1, unit: "%" },
        { key: "level", label: f("level"), value: height, digits: 0, unit: "m³/s" },
        { key: "last", label: f("last"), value: last, digits: 1, unit: f("years") },
      ]}
    />
  );
}

/** Where the number comes from: a record of some years, and the flow read off it. */
function RecordCard({
  setup,
  onMeasured,
  onNext,
}: {
  setup: Setup;
  onMeasured: (measured: number) => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const r = (key: string, values?: Record<string, string>) => t(`experiments.hundredflood.record.${key}`, values);
  const { period, measured } = setup;
  const found = useMemo(() => record(setup), [setup]);
  const range = useMemo(() => band(period, measured), [period, measured]);
  const truth = level(period);
  return (
    <WidgetCard
      title={r("title")}
      hint={r("hint")}
      actions={<IconAction icon={Dices} label={r("next")} onClick={onNext} />}
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <RecordView found={found} truth={truth} band={range} />
            <figcaption className="text-center text-caption text-muted">
              {r("caption", {
                measured: String(measured),
                low: formatNumber(range[0], 0, locale),
                high: formatNumber(range[1], 0, locale),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={r("slider")}
            unit={t("experiments.hundredflood.play.years_unit")}
            value={measured}
            min={MEASURED[0]}
            max={MEASURED[1]}
            step={1}
            digits={0}
            hint={r("slider_hint")}
            onChange={(v) => onMeasured(whole(v, MEASURED))}
          />
          <RecordTiles found={found} truth={truth} period={period} />
        </div>
      </div>
    </WidgetCard>
  );
}

function RecordTiles({ found, truth, period }: { found: FloodRecord; truth: number; period: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = (key: string, values?: Record<string, string>) => t(`experiments.hundredflood.figures.${key}`, values);
  const rare = found.period >= RAREST;
  return (
    <Figures
      title={f("record_title", { period: formatNumber(period, 0, locale) })}
      tiles={[
        { key: "estimate", label: f("estimate"), value: found.estimate, digits: 0, unit: "m³/s" },
        { key: "truth", label: f("truth"), value: truth, digits: 0, unit: "m³/s" },
        { key: "period", label: f(rare ? "rarer" : "period"), value: found.period, digits: 0, unit: f("years") },
        { key: "mean", label: f("mean"), value: found.mean, digits: 1, unit: "m³/s" },
        { key: "spread", label: f("spread"), value: found.spread, digits: 1, unit: "m³/s" },
      ]}
    />
  );
}

/** The houses, thirty years after thirty years, for the overview. */
export function HundredfloodPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hundredflood;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The preview opens in this year, when some houses have had water, and stands still for so many years at the end. */
const PREVIEW_FROM = 20;
const PREVIEW_REST = 10;

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [{ setup, year }, setPlay] = useState({ setup: start, year: PREVIEW_FROM });
  const waited = useRef(0);
  const floods = useMemo(() => street(setup), [setup]);
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < YEAR_S) return;
    waited.current = 0;
    setPlay((was) =>
      was.year < was.setup.years + PREVIEW_REST
        ? { ...was, year: was.year + 1 }
        : { setup: reseeded(was.setup), year: 0 },
    );
  });
  return <StreetView floods={floods} year={Math.min(year, setup.years)} years={setup.years} />;
}
