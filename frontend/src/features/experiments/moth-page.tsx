import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MothRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moth";
import { ExhibitFrame } from "./exhibit-frame";
import { MothComputed, MothModel, MothTrick } from "./moth-sections";
import { BarkView, CourseView } from "./moth-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FIRST_YEAR,
  LAST_YEAR,
  LEAST_CLEAN,
  LEAST_START,
  MOST_NEWCOMERS,
  MOST_SOOTY,
  MOST_START,
  run,
  type MothFigures,
  type Place,
} from "./simulate/moth";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The years pass this fast, a second; faster in the preview, which ends in this year and begins again. */
const YEARS_S = 6;
const PREVIEW = { yearsS: 14, to: 2012 } as const;
/** Less than this a year, and less than this part of the dark ones, is hardly a change. */
const HARDLY = { points: 0.0005, part: 0.02 } as const;
/** Fewer dark moths than this are a rarity. */
const RARE = 0.01;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The moth that turned black (`experiments.moth`): a hundred moths on a trunk that
 * soot blackens and clean air clears, and the share of dark ones from 1848 to 2048
 * beside what was counted. From the browser port (`simulate/moth.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MothPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.moth as MothRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="moth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moth.at.black")}</p>
          <p>{t("experiments.moth.at.birds")}</p>
          <p>{t("experiments.moth.at.play")}</p>
        </>
      }
      whatHappens={<MothModel />}
      computed={<MothComputed />}
      sweetSpot={<MothTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MothPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two centuries over and over, for the overview. */
export function MothPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moth as MothRequest | undefined;
  if (!start) return <PreviewPending />;
  return <MothPlay start={start} preview paused={paused} />;
}

/** What the reader is told: which way it goes, in which air. */
function statusKey(place: Place, year: number, shown: MothFigures) {
  const clean = year >= place.clears;
  const { dark, trend } = shown;
  if ((clean ? place.clean : place.sooty) === 1 && place.newcomers === 0) return "still";
  if (clean && dark < RARE) return "gone";
  const hardly = Math.abs(trend) < HARDLY.points && Math.abs(trend) < HARDLY.part * dark;
  if (clean) return hardly && dark >= 0.5 ? "waiting" : "falling";
  if (hardly) return "level";
  return trend > 0 ? "rising" : "thinning";
}

/** The place's sliders, what is seen and the figures, beside the views. */
function MothControls({
  place,
  onPlace,
  year,
  onYear,
  reveal,
  onReveal,
}: {
  place: Place;
  onPlace: (next: Place) => void;
  year: number;
  onYear: (year: number) => void;
  reveal: boolean;
  onReveal: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.moth.play.${key}`, o);
  const shown = figures(place, year);
  const { half_year: half, back_year: back } = shown;
  const percent = (share: number) => formatNumber(100 * share, 1, locale);
  return (
    <>
      <Switch label={p("reveal")} description={p("reveal_hint")} checked={reveal} onCheckedChange={onReveal} />
      <SliderField
        label={p("year")}
        unit=""
        value={year}
        min={FIRST_YEAR}
        max={LAST_YEAR}
        step={1}
        digits={0}
        onChange={(v) => onYear(Math.round(v))}
      />
      <SliderField
        label={p("sooty")}
        unit=""
        value={100 * place.sooty}
        min={100}
        max={100 * MOST_SOOTY}
        step={1}
        digits={0}
        marks={[150]}
        hint={p("sooty_hint")}
        onChange={(v) => onPlace({ ...place, sooty: clamp(v / 100, 1, MOST_SOOTY) })}
      />
      <SliderField
        label={p("clean")}
        unit=""
        value={100 * place.clean}
        min={100 * LEAST_CLEAN}
        max={100}
        step={1}
        digits={0}
        hint={p("clean_hint")}
        onChange={(v) => onPlace({ ...place, clean: clamp(v / 100, LEAST_CLEAN, 1) })}
      />
      <SliderField
        label={p("newcomers")}
        unit="%"
        value={100 * place.newcomers}
        min={0}
        max={100 * MOST_NEWCOMERS}
        step={0.1}
        digits={1}
        hint={p("newcomers_hint")}
        onChange={(v) => onPlace({ ...place, newcomers: clamp(v / 100, 0, MOST_NEWCOMERS) })}
      />
      <SliderField
        label={p("clears")}
        unit=""
        value={place.clears}
        min={FIRST_YEAR}
        max={LAST_YEAR}
        step={1}
        digits={0}
        hint={p("clears_hint")}
        onChange={(v) => onPlace({ ...place, clears: Math.round(clamp(v, FIRST_YEAR, LAST_YEAR)) })}
      />
      <SliderField
        label={p("start")}
        unit="%"
        value={100 * place.start}
        min={100 * LEAST_START}
        max={100 * MOST_START}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("start_hint")}
        onChange={(v) => onPlace({ ...place, start: clamp(v / 100, LEAST_START, MOST_START) })}
      />
      <StatusLine>
        {p(`status.${statusKey(place, year, shown)}`, {
          year: String(year),
          dark: percent(shown.dark),
          pale: percent(1 - shown.dark),
          genes: percent(shown.pale_genes),
        })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "dark", label: p("dark_tile"), value: 100 * shown.dark, digits: 1, unit: "%" },
          { key: "genes", label: p("genes_tile"), value: 100 * shown.pale_genes, digits: 1, unit: "%" },
          { key: "hidden", label: p("hidden_tile"), value: 100 * shown.hidden, digits: 1, unit: "%" },
          { key: "peak", label: p("peak_tile"), value: 100 * shown.peak, digits: 1, unit: "%" },
          { key: "half", label: p("half_tile"), value: half === null ? null : half - FIRST_YEAR, digits: 0 },
          {
            key: "back",
            label: p("back_tile"),
            value: back === null || back < place.clears ? null : back - place.clears,
            digits: 0,
          },
          { key: "misfit", label: p("misfit_tile"), value: 100 * shown.misfit, digits: 1 },
        ]}
      />
    </>
  );
}

function MothPlay({ start, preview = false, paused = false }: { start: MothRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The years wait for Start: a rise run while the text above is read would be missed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [place, setPlace] = useState<Place>(start);
  const [clock, setClock] = useState<number>(FIRST_YEAR);
  const [reveal, setReveal] = useState(false);
  const course = useMemo(() => run(place), [place]);
  const year = Math.min(LAST_YEAR, Math.floor(clock));

  const goTo = (to: number) => {
    setClock(clamp(to, FIRST_YEAR, LAST_YEAR));
    if (to >= LAST_YEAR) setRunning(false);
  };

  useFrameLoop(running, (dt) => {
    const next = clock + dt * (preview ? PREVIEW.yearsS : YEARS_S);
    if (preview) setClock(next < PREVIEW.to ? next : FIRST_YEAR);
    else goTo(next);
  });

  // A check case's "Set it up": its place, in its year.
  useCheckSetting("moth", (setting) => {
    if (preview) return false;
    setRunning(false);
    setPlace({
      start: settingNumber(setting, "start", place.start),
      sooty: settingNumber(setting, "sooty", place.sooty),
      clean: settingNumber(setting, "clean", place.clean),
      newcomers: settingNumber(setting, "newcomers", place.newcomers),
      clears: settingNumber(setting, "clears", place.clears),
    });
    setClock(settingNumber(setting, "year", year));
    return true;
  });

  const scene = <BarkView genes={course[year - FIRST_YEAR]} year={year} place={place} reveal={reveal} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.moth.play.${key}`);
  const done = clock >= LAST_YEAR;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > FIRST_YEAR} disabled={done} />
          <RestartButton onClick={() => setClock(FIRST_YEAR)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={done} onClick={() => goTo(year + 1)}>
            {p("one")}
          </Button>
          <Button size="sm" disabled={done} onClick={() => goTo(year + 10)}>
            {p("ten")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption_bark")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CourseView course={course} year={year} place={place} />
            <figcaption className="text-center text-caption text-muted">{p("caption_course")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MothControls
            place={place}
            onPlace={setPlace}
            year={year}
            onYear={goTo}
            reveal={reveal}
            onReveal={setReveal}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
