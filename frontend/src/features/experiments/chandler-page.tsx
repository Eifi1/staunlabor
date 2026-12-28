import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChandlerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ChandlerComputed, ChandlerModel, ChandlerTrick } from "./chandler-sections";
import { DistanceView, PoleView } from "./chandler-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chandler";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FIRST_YEAR,
  LAST_YEAR,
  MOST_CHANDLER_M,
  MOST_YEARLY_M,
  MOST_YIELDING_PCT,
  pole,
  type ChandlerFigures,
  type Setup,
} from "./simulate/chandler";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The moment the page opens at, its circle at its widest; years that go by in a second. */
const OPENING_YEAR = 1990.5;
const PACE = 1;
const DAY_MS = 86_400_000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A year with its fraction as a date. */
function dateOf(year: number): number {
  const whole = Math.floor(year + 1e-9);
  return Date.UTC(whole, 0, 1) + Math.max(0, year - whole) * 365 * DAY_MS;
}

/**
 * The pole goes for a walk (`experiments.chandler`): the Earth's free wobble and its yearly swing beside the path the IERS measured from
 * 1985 to 2005, from the browser port (`simulate/chandler.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function ChandlerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chandler as ChandlerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="chandler"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chandler.at.pole")}</p>
          <p>{t("experiments.chandler.at.here")}</p>
        </>
      }
      whatHappens={<ChandlerModel />}
      computed={<ChandlerComputed />}
      sweetSpot={<ChandlerTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChandlerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pole on its way, for the overview. */
export function ChandlerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chandler as ChandlerRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [year, setYear] = useState(OPENING_YEAR);
  useFrameLoop(running, (dt) => setYear((was) => (was + dt * PACE > LAST_YEAR ? FIRST_YEAR : was + dt * PACE)));
  return <PoleView setup={start} year={year} />;
}

/** Which of the status line's sentences on the round and the swelling hold for these figures. */
function roundsOf(setup: Setup, shown: ChandlerFigures): "beat" | "slow" | "alone" | "yearly" | "still" {
  if (setup.chandler_m === 0) return setup.yearly_m === 0 ? "still" : "yearly";
  if (setup.yearly_m === 0) return "alone";
  return shown.beat_y === null ? "slow" : "beat";
}

/** What the reader is told: where the pole is, how long a round takes, whether the circle swells, and how well it fits. */
function Status({ setup, shown, year }: { setup: Setup; shown: ChandlerFigures; year: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.chandler.play.status.${key}`, values);
  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const metres = (value: number) => formatNumber(value, 1, locale);
  return (
    <StatusLine>
      {s("place", { month: month.format(dateOf(year)), distance: metres(pole(setup, year).distance_m) })}{" "}
      {s(roundsOf(setup, shown), {
        days: formatNumber(shown.period_d, 0, locale),
        beat: metres(shown.beat_y ?? 0),
        widest: metres(shown.widest_m),
        narrowest: metres(shown.narrowest_m),
      })}{" "}
      {s("miss", { miss: metres(shown.miss_m) })}
    </StatusLine>
  );
}

function SwingSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chandler.play.${key}`);
  return (
    <>
      <SliderField
        label={p("yielding")}
        unit="%"
        value={setup.yielding_pct}
        min={0}
        max={MOST_YIELDING_PCT}
        step={0.5}
        digits={1}
        marks={[0, 30]}
        hint={p("yielding_hint")}
        onChange={(v) => onChange({ yielding_pct: clamp(v, 0, MOST_YIELDING_PCT) })}
      />
      <SliderField
        label={p("chandler")}
        unit="m"
        value={setup.chandler_m}
        min={0}
        max={MOST_CHANDLER_M}
        step={0.1}
        digits={1}
        marks={[5.2]}
        hint={p("chandler_hint")}
        onChange={(v) => onChange({ chandler_m: clamp(v, 0, MOST_CHANDLER_M) })}
      />
      <SliderField
        label={p("yearly")}
        unit="m"
        value={setup.yearly_m}
        min={0}
        max={MOST_YEARLY_M}
        step={0.1}
        digits={1}
        marks={[2.3]}
        hint={p("yearly_hint")}
        onChange={(v) => onChange({ yearly_m: clamp(v, 0, MOST_YEARLY_M) })}
      />
    </>
  );
}

function ChandlerTiles({ shown }: { shown: ChandlerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.chandler.play.${key}`, values);
  const months = formatNumber(shown.period_months, 1, locale);
  const rigid = formatNumber(shown.rigid_d, 1, locale);
  return (
    <Figures
      tiles={[
        {
          key: "period",
          label: p("period"),
          value: shown.period_d,
          digits: 0,
          unit: "d",
          note: p("period_note", { months, rigid }),
        },
        {
          key: "beat",
          label: p("beat"),
          value: shown.beat_y,
          digits: 1,
          unit: p("years"),
          note: shown.beat_y === null ? p("beat_none") : undefined,
        },
        { key: "widest", label: p("widest"), value: shown.widest_m, digits: 1, unit: "m" },
        { key: "narrowest", label: p("narrowest"), value: shown.narrowest_m, digits: 1, unit: "m" },
        { key: "angle", label: p("angle"), value: shown.widest_arcsec, digits: 2, unit: "″" },
        { key: "miss", label: p("miss"), value: shown.miss_m, digits: 1, unit: "m" },
      ]}
    />
  );
}

function ChandlerPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chandler.play.${key}`);
  // At rest at first, three years of the way drawn: the widest circle.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [year, setYear] = useState(OPENING_YEAR);
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (some: Partial<Setup>) => setSetup((was) => ({ ...was, ...some }));
  const atEnd = year >= LAST_YEAR;
  const rigid = setup.yielding_pct === 0;

  useFrameLoop(running && !atEnd, (dt) => setYear((was) => Math.min(LAST_YEAR, was + dt * PACE)));

  // A check case's "Set it up": its Earth and its two swings; the year stays the reader's.
  useCheckSetting("chandler", (setting) => {
    setSetup({
      yielding_pct: settingNumber(setting, "yielding_pct", setup.yielding_pct),
      chandler_m: settingNumber(setting, "chandler_m", setup.chandler_m),
      yearly_m: settingNumber(setting, "yearly_m", setup.yearly_m),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !atEnd}
            onRunningChange={setRunning}
            started={year !== OPENING_YEAR}
            disabled={atEnd}
          />
          <RestartButton onClick={() => setYear(FIRST_YEAR)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ yielding_pct: rigid ? start.yielding_pct : 0 })}
          >
            {p(rigid ? "make_real" : "make_rigid")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <PoleView setup={setup} year={year} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <DistanceView setup={setup} year={year} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chandler.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} year={year} />
          <SwingSliders setup={setup} onChange={change} />
          {/* The time moves with the frames: it stands as soon as the reader is in its field, or his number would be lost. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("time")}
              unit={p("years")}
              value={year - FIRST_YEAR}
              min={0}
              max={LAST_YEAR - FIRST_YEAR}
              step={0.1}
              digits={1}
              marks={[0, 5, 10, 15, 20]}
              hint={p("time_hint")}
              onChange={(v) => setYear(clamp(FIRST_YEAR + v, FIRST_YEAR, LAST_YEAR))}
            />
          </div>
          <ChandlerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
