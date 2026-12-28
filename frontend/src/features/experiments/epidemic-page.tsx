import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EpidemicRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EpidemicComputed, EpidemicModel, EpidemicTrick } from "./epidemic-sections";
import { CourseView, SchoolView } from "./epidemic-views";
import { CHECKS } from "./checks/epidemic";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOYS,
  COUNTED_ILL,
  SCHOOL_D,
  SCHOOL_DAYS,
  SCHOOL_R0,
  figures,
  moment,
  run,
  type EpidemicFigures,
  type EpidemicRun,
  type Moment,
  type Outbreak,
} from "./simulate/epidemic";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.epidemic.play.status",
  widest: {
    growing: { i: "000" },
    falling: { day: "00.0", i: "000", s: "000" },
  },
};

/** The sliders' ends: R₀, the days a boy is infectious, the vaccinated in %. */
const R0 = { lowest: 0.5, highest: 10 } as const;
const DAYS = { lowest: 0.5, highest: 10 } as const;
const VACCINATED = { lowest: 0, highest: 95 } as const;
/** How fast the days run: one, three and ten a second. */
const SPEEDS = [1, 3, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's loop: the school's flu at two days a second, over in its 26 days. */
const PREVIEW = { rate: 2, loop: 26 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The outbreak a check case asks for, over the reader's. */
function setupFrom(current: Outbreak, setting: CheckSetting): Outbreak {
  const n = (key: keyof Outbreak) => settingNumber(setting, key, current[key]);
  return { r0: n("r0"), days_ill: n("days_ill"), vaccinated: n("vaccinated") };
}

/** Where the days stop: the wave over, or a year on if it is not. */
const endOf = (r: EpidemicRun) => r.over_d ?? r.end_d;

/**
 * The flu in the boarding school (`experiments.epidemic`): one boy in 763 brings
 * it, the SIR model carries it through the school, and it stops with some boys
 * never ill; against the boys in bed of January 1978. From the browser port
 * (`simulate/epidemic.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function EpidemicPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.epidemic as EpidemicRequest | undefined) ?? null;
  const [chosen, setOutbreak] = useState<Outbreak | null>(null);
  const outbreak = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="epidemic"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.epidemic.at.school")}</p>
          <p>{t("experiments.epidemic.at.board")}</p>
          <p>{t("experiments.epidemic.at.end")}</p>
        </>
      }
      whatHappens={<EpidemicModel />}
      computed={<EpidemicComputed />}
      sweetSpot={<EpidemicTrick outbreak={outbreak} />}
    >
      {defaults.isPending || !outbreak ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EpidemicPlay outbreak={outbreak} onOutbreak={setOutbreak} />
      )}
    </ExhibitFrame>
  );
}

/** The school's flu, again and again, for the overview. */
export function EpidemicPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.epidemic as EpidemicRequest | undefined;
  return start ? <EpidemicPlay outbreak={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the day's state of the wave, or how it ended. */
function statusOf(
  s: Say,
  o: Outbreak,
  shown: EpidemicFigures,
  now: Moment,
  day: number,
  done: boolean,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const reff = n((o.r0 * now.susceptible) / BOYS, 2);
  if (!shown.wave) return s("none", { r: reff, herd: n(100 * shown.herd_vaccinated, 1) });
  if (done && shown.over_d === null) return s("year", { i: n(now.ill, 0) });
  if (done) return s("over", { over: n(shown.over_d ?? 0, 1), caught: n(shown.caught, 0), never: n(shown.never, 0) });
  if (day === 0) return s("start", { s: n(now.susceptible, 0), r: reff });
  const values = { day: n(day, 1), i: n(now.ill, 0), s: n(now.susceptible, 0), r: reff };
  if (now.susceptible > shown.threshold) return s("growing", values);
  return s("falling", { ...values, rho: n(shown.threshold, 0) });
}

/** R₀, the days infectious and the vaccinated, the status and the figures, beside the views. */
function EpidemicControls({
  outbreak,
  onOutbreak,
  shown,
  status,
}: {
  outbreak: Outbreak;
  onOutbreak: (next: Outbreak) => void;
  shown: EpidemicFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.epidemic.play.${key}`);
  return (
    <>
      <SliderField
        label={p("r0")}
        unit=""
        value={outbreak.r0}
        min={R0.lowest}
        max={R0.highest}
        step={0.01}
        digits={2}
        marks={[1, SCHOOL_R0]}
        hint={p("r0_hint")}
        onChange={(v) => onOutbreak({ ...outbreak, r0: clamp(v, R0.lowest, R0.highest) })}
      />
      <SliderField
        label={p("days")}
        unit={p("days_unit")}
        value={outbreak.days_ill}
        min={DAYS.lowest}
        max={DAYS.highest}
        step={0.01}
        digits={2}
        marks={[SCHOOL_DAYS]}
        hint={p("days_hint")}
        onChange={(v) => onOutbreak({ ...outbreak, days_ill: clamp(v, DAYS.lowest, DAYS.highest) })}
      />
      <SliderField
        label={p("vaccinated")}
        unit="%"
        value={100 * outbreak.vaccinated}
        min={VACCINATED.lowest}
        max={VACCINATED.highest}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("vaccinated_hint")}
        onChange={(v) => onOutbreak({ ...outbreak, vaccinated: clamp(v, VACCINATED.lowest, VACCINATED.highest) / 100 })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "peak", label: p("peak_tile"), value: shown.peak.ill, digits: 0 },
          { key: "peak_day", label: p("peak_day_tile"), value: shown.peak.day, digits: 1, unit: p("days_unit") },
          { key: "caught", label: p("caught_tile"), value: shown.caught, digits: 0 },
          { key: "never", label: p("never_tile"), value: shown.never, digits: 0 },
          { key: "counted", label: p("counted_tile"), value: COUNTED_ILL, digits: 0 },
          { key: "herd", label: p("herd_tile"), value: 100 * shown.herd_share, digits: 1, unit: "%" },
          { key: "beds", label: p("beds_tile"), value: shown.bed_rmse, digits: 1 },
        ]}
      />
    </>
  );
}

function EpidemicPlay({
  outbreak,
  onOutbreak,
  preview = false,
  paused = false,
}: { outbreak: Outbreak; onOutbreak?: (next: Outbreak) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [day, setDay] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const course = useMemo(() => run(outbreak), [outbreak]);
  const shown = figures(outbreak, course);
  const end = endOf(course);
  const chartEnd = Math.max(SCHOOL_D, Math.ceil(end));
  const now = moment(course, day);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setDay((d) => (d + dt * PREVIEW.rate) % PREVIEW.loop);
      return;
    }
    // The days stop where the wave is over.
    const next = day + dt * speed;
    setDay(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** A new outbreak starts again at day naught, waiting. */
  const change = (next: Outbreak) => {
    onOutbreak?.(next);
    setDay(0);
    setRunning(false);
  };

  // A check case's "Set it up": its outbreak, from the first boy, running.
  useCheckSetting("epidemic", (setting) => {
    if (preview || !onOutbreak) return false;
    onOutbreak(setupFrom(outbreak, setting));
    setDay(0);
    setRunning(true);
    return true;
  });

  const school = <SchoolView now={now} day={day} vaccinated={shown.vaccinated} />;
  if (preview || !onOutbreak) return school;

  const p = (key: string) => t(`experiments.epidemic.play.${key}`);
  const done = day >= end;
  /** Run from the first boy again where the wave is over. */
  const go = (on: boolean) => {
    if (on && done) setDay(0);
    setRunning(on);
  };
  /** Straight to the wave's end, the days stopped there. */
  const toEnd = () => {
    setRunning(false);
    setDay(end);
  };
  const say: Say = (key, o) => t(`experiments.epidemic.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={day > 0} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ r0: SCHOOL_R0, days_ill: SCHOOL_DAYS, vaccinated: 0 })}
          >
            {p("school")}
          </Button>
          <Button variant="secondary" size="sm" disabled={done} onClick={toEnd}>
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.epidemic.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-md space-y-2">
            {school}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CourseView r={course} shown={shown} day={day} end={chartEnd} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.epidemic.course.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EpidemicControls
            outbreak={outbreak}
            onOutbreak={change}
            shown={shown}
            status={statusOf(say, outbreak, shown, now, day, done, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
