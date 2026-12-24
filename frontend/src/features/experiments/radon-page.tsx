import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, TextLink, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RadonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/radon";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { airAt, begin, changed, opened, passed, type Course } from "./radon-course";
import { RadonComputed, RadonModel, RadonTrick } from "./radon-sections";
import { CourseChart, SceneView } from "./radon-views";
import { reading, type Cellar, type CellarReading } from "./simulate/radon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: Bq/(m³·h), and air changes an hour, naught at the left end. */
const INFLOW = { lowest: 0, highest: 300 } as const;
const AIR = { lowest: 0.01, highest: 5 } as const;
/** Hours that pass in a second; with the window open, so that the hour is seen. */
const RATE = 8;
const OPEN_RATE = 0.7;
const MONTH_H = 30 * 24;
/** As good as there: this share of the end level off it. */
const THERE = 0.005;
/** The preview airs every so many hours, and starts again after so many. */
const PREVIEW = { every: 42, loop: 168 } as const;
/** The Federal Office of Public Health's radon page, in the languages it has it. */
const BAG_URL = "https://www.bag.admin.ch";
const BAG_PAGES: Readonly<Record<string, string>> = { de: "de/radon", fr: "fr/radon-2", it: "it/radon-3" };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Becquerels as a page writes them: a decimal under a hundred. */
const digitsOf = (level: number) => (level < 99.5 ? 1 : 0);

/**
 * The gas in the cellar (`experiments.radon`): radon comes up out of the ground
 * through a crack, falls apart in the cellar's air and is aired out of it; the
 * reader sets the inflow and the leak, opens the window for an hour and lets the
 * days run. From the browser port (`simulate/radon.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RadonPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.radon as RadonRequest | undefined) ?? null;
  const official = `${BAG_URL}/${BAG_PAGES[locale.slice(0, 2)] ?? "en/radon-4"}`;
  return (
    <ExhibitFrame
      exhibit="radon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.radon.at.stone")}</p>
          <p>{t("experiments.radon.at.cellar")}</p>
          <p>
            {t("experiments.radon.at.official")} <TextLink href={official}>bag.admin.ch/radon</TextLink>
          </p>
        </>
      }
      whatHappens={<RadonModel />}
      computed={<RadonComputed />}
      sweetSpot={<RadonTrick cellar={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RadonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cellar filling and aired every other day, again and again, for the overview. */
export function RadonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.radon as RadonRequest | undefined;
  return start ? <RadonPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the level now and where it is going. */
function statusOf(s: Say, cellar: Cellar, course: Course, f: CellarReading, locale: string) {
  const level = (v: number) => formatNumber(v, digitsOf(v), locale);
  const values = {
    radon: level(f.radon),
    final: level(f.final),
    days: formatNumber(course.hours / 24, 1, locale),
  };
  if (course.closes !== null) return s("open", values);
  if (cellar.inflow_bq_m3_h === 0 && cellar.air_per_h === 0) return s("only_decay", values);
  if (Math.abs(f.radon - f.final) <= THERE * f.final) return s("settled", values);
  return s(f.radon < f.final ? "rising" : "falling", values);
}

/** The inflow and the leak, what is seen and the figures, beside the views. */
function RadonControls({
  cellar,
  onCellar,
  course,
  shown,
}: {
  cellar: Cellar;
  onCellar: (next: Cellar) => void;
  course: Course;
  shown: CellarReading;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.radon.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("inflow")}
        unit="Bq/(m³·h)"
        value={cellar.inflow_bq_m3_h}
        min={INFLOW.lowest}
        max={INFLOW.highest}
        step={1}
        digits={0}
        marks={[46, 87]}
        readoutClassName="w-44"
        hint={p("inflow_hint")}
        onChange={(v) => onCellar({ ...cellar, inflow_bq_m3_h: clamp(v, INFLOW.lowest, INFLOW.highest) })}
      />
      <SliderField
        label={p("air")}
        unit={p("air_unit")}
        value={cellar.air_per_h}
        min={AIR.lowest}
        max={AIR.highest}
        step={0.01}
        digits={2}
        log
        zeroStop
        marks={[0.1, 0.5, 1]}
        readoutClassName="w-44"
        hint={p("air_hint")}
        onChange={(v) => onCellar({ ...cellar, air_per_h: v <= 0 ? 0 : clamp(v, AIR.lowest, AIR.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), cellar, course, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "radon", label: p("radon_tile"), value: shown.radon, digits: digitsOf(shown.radon), unit: "Bq/m³" },
          { key: "final", label: p("final_tile"), value: shown.final, digits: digitsOf(shown.final), unit: "Bq/m³" },
          { key: "decays", label: p("decays_tile"), value: shown.decays, digits: digitsOf(shown.decays) },
          { key: "atoms", label: p("atoms_tile"), value: shown.atoms_m3 / 1e6, digits: 1, unit: p("million") },
          { key: "here", label: p("here_tile"), value: 100 * shown.decays_here, digits: 1, unit: "%" },
          { key: "half", label: p("half_tile"), value: shown.half_way_h, digits: 1, unit: "h" },
        ]}
      />
    </>
  );
}

function RadonPlay({ start, preview = false, paused = false }: { start: Cellar } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [cellar, setCellar] = useState<Cellar>(start);
  const [course, setCourse] = useState<Course>(() => begin(preview ? { ...start, days: 1 } : start));
  const open = course.closes !== null;
  // The figures follow what blows through the cellar now, the open window too.
  const shown = reading(course.legs[course.legs.length - 1].cellar, airAt(course, course.hours));

  useFrameLoop(running, (dt) => {
    const next = passed(course, cellar, dt * (open ? OPEN_RATE : RATE));
    if (!preview || open) return setCourse(next);
    if (next.hours > PREVIEW.loop) return setCourse(begin({ ...start, days: 1 }));
    const due = Math.floor(next.hours / PREVIEW.every) > Math.floor(course.hours / PREVIEW.every);
    setCourse(due ? opened(next, cellar) : next);
  });

  const change = (next: Cellar) => {
    setCellar(next);
    setCourse(changed(course, next));
  };
  /** The window open for an hour: run through, or, for a reader who asked for reduced motion, at once. */
  const air = () => {
    const wide = opened(course, cellar);
    if (startsRunning()) {
      setCourse(wide);
      setRunning(true);
    } else setCourse(passed(wide, cellar, 1));
  };

  // A check case's "Set it up": its cellar, so many days after it was full of outdoor air.
  useCheckSetting("radon", (setting) => {
    if (preview) return false;
    const n = (key: keyof Cellar) => settingNumber(setting, key, start[key]);
    const next = { inflow_bq_m3_h: n("inflow_bq_m3_h"), air_per_h: n("air_per_h"), days: n("days") };
    setCellar(next);
    setCourse(begin(next));
    setRunning(false);
    return true;
  });

  const scene = <SceneView cellar={cellar} course={course} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.radon.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={course.hours > 0} />
          <RestartButton onClick={() => setCourse(begin({ ...cellar, days: 0 }))} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setCourse(passed(course, cellar, MONTH_H))}>
            {p("month")}
          </Button>
          <Button size="sm" disabled={open} onClick={air}>
            {p("open")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CourseChart course={course} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.radon.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RadonControls cellar={cellar} onCellar={change} course={course} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
