import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PrecessionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/precession";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PrecessionComputed, PrecessionModel, PrecessionTrick } from "./precession-sections";
import { SkyScene, yearText } from "./precession-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIRST_YEAR,
  LAST_YEAR,
  MOST_BULGE,
  PULLS,
  START_YEAR,
  figures,
  passage,
  type PrecessionFigures,
  type Pull,
  type Setup,
} from "./simulate/precession";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many years pass a second, on the page and in the preview. */
const YEARS_A_SECOND = 1200;
const PREVIEW_YEARS_A_SECOND = 2500;
/** The slider's step, years. */
const STEP = 10;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toStep = (year: number) => clamp(STEP * Math.round(year / STEP), FIRST_YEAR, LAST_YEAR);

/** The buttons' two moments, at today's bulge and both pulls: Thuban's last passage and Vega's next. */
const THUBAN_YEAR = toStep(passage("thuban").years[0]);
const VEGA_YEAR = toStep(passage("vega").years[1]);

/**
 * The pole star that will not stay (`experiments.precession`): the earth's axis
 * going round its cone, and the pole's circle among the northern stars, over
 * forty thousand years, from the browser port (`simulate/precession.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PrecessionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.precession as PrecessionRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="precession"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.precession.at.sky")}</p>
          <p>{t("experiments.precession.at.page")}</p>
        </>
      }
      whatHappens={<PrecessionModel />}
      computed={<PrecessionComputed />}
      sweetSpot={<PrecessionTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PrecessionPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The axis going round, from the year 2000 on, again and again, for the overview. */
export function PrecessionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.precession as PrecessionRequest | undefined;
  return start ? <PrecessionPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when it is, and which of the nine stars stands at the pole, if one does. */
function useStatus(setup: Setup, shown: PrecessionFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = shown.period_years === null ? "still" : shown.marks ? "marks" : "open";
  return t(`experiments.precession.play.status.${key}`, {
    when: yearText(setup.year, t, locale),
    star: t(`experiments.precession.stars.${shown.nearest}`),
    deg: formatNumber(shown.nearest_deg, 1, locale),
  });
}

function PrecessionControls({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.precession.play.${key}`);
  return (
    <>
      <SliderField
        label={p("year")}
        unit=""
        value={now.year}
        min={FIRST_YEAR}
        max={LAST_YEAR}
        step={STEP}
        digits={0}
        marks={[START_YEAR]}
        hint={p("year_hint")}
        onChange={(v) => onChange({ ...now, year: clamp(Math.round(v), FIRST_YEAR, LAST_YEAR) })}
      />
      <SliderField
        label={p("bulge")}
        unit="%"
        value={100 * now.bulge}
        min={0}
        max={100 * MOST_BULGE}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("bulge_hint")}
        onChange={(v) => onChange({ ...now, bulge: clamp(Math.round(v) / 100, 0, MOST_BULGE) })}
      />
      <ToggleGroup
        label={p("pull")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={now.pull}
        onChange={(v: string) => onChange({ ...now, pull: v as Pull })}
        options={PULLS.map((pull) => ({ value: pull, label: p(`pulls.${pull}`) }))}
      />
    </>
  );
}

function PrecessionTiles({ shown }: { shown: PrecessionFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.precession.play.${key}`);
  const period = shown.period_years;
  return (
    <Figures
      tiles={[
        {
          key: "period",
          label: p("period_tile"),
          value: period === null ? null : 100 * Math.round(period / 100),
          digits: 0,
          unit: p("years"),
          note: period === null ? p("period_never") : undefined,
        },
        { key: "rate", label: p("rate_tile"), value: shown.rate_arcsec, digits: 1, unit: p("arcsec_a_year") },
        { key: "polaris", label: p("polaris_tile"), value: shown.polaris_deg, digits: 1, unit: "°" },
        { key: "turned", label: p("turned_tile"), value: Math.abs(shown.turned_deg), digits: 0, unit: "°" },
        { key: "shorter", label: p("shorter_tile"), value: shown.shorter_min, digits: 1, unit: "min" },
      ]}
    />
  );
}

function PrecessionPlay({ start, preview = false, paused = false }: { start: PrecessionRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is the pole star as it stands.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Setup>(() => ({ year: start.year, bulge: start.bulge, pull: start.pull }));
  const shown = useMemo(() => figures(now), [now]);
  const status = useStatus(now, shown);

  useFrameLoop(running, (dt) => {
    const year = now.year + (preview ? PREVIEW_YEARS_A_SECOND : YEARS_A_SECOND) * dt;
    if (year < LAST_YEAR) setNow({ ...now, year });
    else if (preview) setNow({ ...now, year: START_YEAR });
    else {
      setNow({ ...now, year: LAST_YEAR });
      setRunning(false);
    }
  });

  /** Another year, bulge or pull: the clock stands. */
  const set = (next: Setup) => {
    setRunning(false);
    setNow(next);
  };

  // A check case's "Set it up": its year, bulge and pull.
  useCheckSetting("precession", (setting) => {
    if (preview) return false;
    set({
      year: settingNumber(setting, "year", now.year),
      bulge: settingNumber(setting, "bulge", now.bulge),
      pull: PULLS.find((pull) => pull === setting.pull) ?? now.pull,
    });
    return true;
  });

  const scene = <SkyScene setup={now} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.precession.play.${key}`);
  const goTo = (year: number) => set({ year, bulge: 1, pull: "both" });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setNow({ ...now, year: START_YEAR })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => goTo(THUBAN_YEAR)}>
            {t("experiments.precession.stars.thuban")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => goTo(VEGA_YEAR)}>
            {t("experiments.precession.stars.vega")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PrecessionControls now={now} onChange={set} />
          {/* Not read out while the years run by, sixty a second. */}
          <p className="text-sm font-medium text-primary" role="status" aria-live={running ? "off" : "polite"}>
            {status}
          </p>
          <PrecessionTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
