import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AntikytheraRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AntikytheraComputed, AntikytheraModel, AntikytheraTrick } from "./antikythera-sections";
import { DialView, SarosView, TrainView, WobbleChart } from "./antikythera-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/antikythera";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, SAROS_MONTHS, YEAR_D, type MoonFigures, type Setup } from "./simulate/antikythera";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const YEARS = { lowest: 0, highest: 500 } as const;
const DAYS = { lowest: 0, highest: 365 } as const;
const TEETH = { lowest: 120, highest: 134 } as const;
const OFFSET = { lowest: 0, highest: 2 } as const;
/** How many days the crank turns on in a second: a round of the Moon takes five and a half. */
const PACE = 5;
/** Meton's cycle, years. */
const METONIC_Y = 19;
/** A Saros on the machine, in years: 223 of the 235 months that go on 19 years. */
const SAROS_Y = (SAROS_MONTHS * METONIC_Y) / 235;
/** Off by less than half an hour the machine is called right. */
const RIGHT_D = 0.5 / 24;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `setup` cranked on by whole years and some days, at most to the end of the last year. */
function cranked(setup: Setup, years: number, days: number): Setup {
  const day = setup.day + days;
  const over = Math.floor(day / YEAR_D);
  const to = setup.years + years + over;
  if (to > YEARS.highest) return { ...setup, years: YEARS.highest, day: DAYS.highest };
  return { ...setup, years: to, day: day - over * YEAR_D };
}

const isAtEnd = (setup: Setup) => setup.years === YEARS.highest && setup.day >= DAYS.highest;

/** The time, the teeth and the axles a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    years: settingNumber(setting, "years", now.years),
    day: settingNumber(setting, "day", now.day),
    teeth: settingNumber(setting, "teeth", now.teeth),
    offset_mm: settingNumber(setting, "offset_mm", now.offset_mm),
  };
}

/**
 * The gears that know eclipses (`experiments.antikythera`): the front dial of the Antikythera Mechanism, the wheels between
 * the year and the Moon, the dial of the eclipses and the uneven Moon, from the browser port (`simulate/antikythera.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AntikytheraPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antikythera as AntikytheraRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="antikythera"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.antikythera.at.found")}</p>
          <p>{t("experiments.antikythera.at.here")}</p>
        </>
      }
      whatHappens={<AntikytheraModel />}
      computed={<AntikytheraComputed />}
      sweetSpot={<AntikytheraTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AntikytheraPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The front dial, the crank turning, for the overview. */
export function AntikytheraPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antikythera as AntikytheraRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState(start);
  useFrameLoop(running, (dt) => setSetup((was) => cranked(was, 0, dt * PACE)));
  return <DialView setup={setup} shown={figures(setup)} />;
}

/** Which of the page's sentences holds for the machine's Moon against the mean real one. */
function verdict(shown: MoonFigures): string {
  const off = Math.abs(shown.drift_d);
  if (shown.months === 0) return "start";
  if (off < RIGHT_D) return "right";
  if (off >= shown.synodic_d / 2) return "lost";
  const side = shown.drift_d > 0 ? "ahead" : "behind";
  return off < 1 ? `hours_${side}` : `days_${side}`;
}

function Status({ setup, shown }: { setup: Setup; shown: MoonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.antikythera.play.status.${key}`, values);
  const n = (value: number) => formatNumber(value, 1, locale);
  const off = Math.abs(shown.drift_d);
  // For the whole first month, as the dial counts it: the page starts some days in, and so "+1 Saros" ends some days in.
  const anew = shown.saros_over >= 1 && shown.saros_month === 1;
  const said = verdict(shown);
  return (
    <StatusLine>
      {said !== "start" &&
        `${s("so_far", {
          years: String(setup.years),
          days: formatNumber(setup.day, 0, locale),
          rounds: n(shown.rounds),
          months: n(shown.months),
        })} `}
      {s(said, { hours: n(24 * off), days: n(off) })}
      {anew && ` ${s("anew")}`}
    </StatusLine>
  );
}

function TimeSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antikythera.play.${key}`);
  return (
    <>
      <SliderField
        label={p("years")}
        unit=""
        value={setup.years}
        min={YEARS.lowest}
        max={YEARS.highest}
        step={1}
        digits={0}
        marks={[METONIC_Y, 219]}
        hint={p("years_hint")}
        onChange={(v) => onChange({ years: Math.round(clamp(v, YEARS.lowest, YEARS.highest)) })}
      />
      <SliderField
        label={p("days")}
        unit=""
        value={Math.min(DAYS.highest, setup.day)}
        min={DAYS.lowest}
        max={DAYS.highest}
        step={1}
        digits={0}
        hint={p("days_hint")}
        onChange={(v) => onChange({ day: clamp(v, DAYS.lowest, DAYS.highest) })}
      />
    </>
  );
}

function WheelSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antikythera.play.${key}`);
  return (
    <>
      <SliderField
        label={p("teeth")}
        unit=""
        value={setup.teeth}
        min={TEETH.lowest}
        max={TEETH.highest}
        step={1}
        digits={0}
        marks={[127]}
        hint={p("teeth_hint")}
        onChange={(v) => onChange({ teeth: Math.round(clamp(v, TEETH.lowest, TEETH.highest)) })}
      />
      <SliderField
        label={p("offset")}
        unit="mm"
        value={setup.offset_mm}
        min={OFFSET.lowest}
        max={OFFSET.highest}
        step={0.1}
        digits={1}
        marks={[1.1]}
        hint={p("offset_hint")}
        onChange={(v) => onChange({ offset_mm: clamp(v, OFFSET.lowest, OFFSET.highest) })}
      />
    </>
  );
}

function MoonTiles({ shown }: { shown: MoonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antikythera.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "turns", label: p("turns"), value: shown.turns, digits: 3 },
        { key: "sidereal", label: p("sidereal"), value: shown.sidereal_d, digits: 3, unit: "d" },
        { key: "synodic", label: p("synodic"), value: shown.synodic_d, digits: 4, unit: "d", note: p("synodic_note") },
        { key: "day_off", label: p("day_off"), value: shown.day_off_y, digits: shown.day_off_y < 10 ? 2 : 0 },
        { key: "lit", label: p("lit"), value: 100 * shown.lit, digits: 0, unit: "%" },
        { key: "wobble", label: p("wobble"), value: shown.wobble_deg, digits: 1, unit: "°" },
        { key: "most", label: p("most"), value: shown.most_deg, digits: 1, unit: "°" },
      ]}
    />
  );
}

function AntikytheraPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antikythera.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (some: Partial<Setup>) => setSetup((was) => ({ ...was, ...some }));
  const atEnd = isAtEnd(setup);

  useFrameLoop(running && !atEnd, (dt) => setSetup((was) => cranked(was, 0, dt * PACE)));

  /** On by whole years and days, the crank then at rest, so that the reader sees where it stands. */
  const jump = (years: number, days: number) => {
    setRunning(false);
    setSetup((was) => cranked(was, years, days));
  };

  // A check case's "Set it up": its time, teeth and axles.
  useCheckSetting("antikythera", (setting) => {
    setRunning(false);
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  const sarosYears = Math.floor(SAROS_Y);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !atEnd}
            onRunningChange={setRunning}
            started={setup !== start}
            disabled={atEnd}
          />
          <RestartButton onClick={() => change({ years: 0, day: 0 })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.years + METONIC_Y > YEARS.highest}
            onClick={() => jump(METONIC_Y, 0)}
          >
            {p("metonic")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.years + METONIC_Y > YEARS.highest}
            onClick={() => jump(sarosYears, (SAROS_Y - sarosYears) * YEAR_D)}
          >
            {p("saros")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <DialView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TrainView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.antikythera.train.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <SarosView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.antikythera.saros.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <WobbleChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.antikythera.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          {/* The time moves with the frames: it stands as soon as the reader is in its fields, or his number would be lost. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <TimeSliders setup={setup} onChange={change} />
          </div>
          <WheelSliders setup={setup} onChange={change} />
          <MoonTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
