import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Clock, Sun } from "lucide-react";
import { Button, LoadingState, Slider, StatTile, StatTileGrid, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sundial";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIRST_YEAR,
  LAST_YEAR,
  clockForH,
  daysInYear,
  makeDial,
  makeMoment,
  momentAt,
  reading,
  yearCurve,
  type DayPoint,
  type Dial,
  type Moment,
  type Reading,
} from "./simulate/sundial";
import { SIDE } from "./stage";
import { EquationChart, SundialComputed, SundialModel, SundialTrick } from "./sundial-sections";
import { DialView, clockText, dateText, spanText } from "./sundial-views";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The run: an hour of the day a second on the page, two in the preview,
 *  through the true local times from 4 to 20 h. */
const RUN_H_S = 1;
const PREVIEW_H_S = 2;
const RUN_FROM_H = 4;
const RUN_TO_H = 20;
/** The clock slider's step: a minute. */
const MINUTE_H = 1 / 60;

/** The page's dial and its first moment, as the defaults bring them. */
function startOf(data: { half_width_m: number; hand_m: number; latitude_deg: number; longitude_deg: number } & Moment) {
  const { year, day, clock_h, ...dial } = data;
  return { dial: makeDial(dial), moment: makeMoment({ year, day, clock_h }) };
}

const clampClock = (h: number) => Math.min(24, Math.max(0, h));

/**
 * The sundial you stand in (`experiments.sundial`): the dial in Winterthur from above,
 * the person on the day's date and the shadow reading the true local time,
 * from the browser port (`simulate/sundial.ts`, held to the engine by
 * `simulate.test.ts`). No route: the dial comes with the defaults.
 */
export function SundialPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.sundial;
  const start = useMemo(() => (data ? startOf(data) : null), [data]);
  const [chosen, setChosen] = useState<Moment | null>(null);
  const moment = chosen ?? start?.moment ?? null;
  const year = moment?.year;
  const curve = useMemo(() => (start && year ? yearCurve(start.dial, year) : null), [start, year]);
  // A check case's "Set it up": the case's year, day and clock.
  useCheckSetting("sundial", (setting) => {
    if (!moment) return false;
    setChosen(
      makeMoment({
        year: settingNumber(setting, "year", moment.year),
        day: settingNumber(setting, "day", moment.day),
        clock_h: clampClock(settingNumber(setting, "clock_h", moment.clock_h)),
      }),
    );
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="sundial"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sundial.at.dial")}</p>
          <p>{t("experiments.sundial.at.read")}</p>
          <p>{t("experiments.sundial.at.here")}</p>
        </>
      }
      whatHappens={<SundialModel />}
      computed={<SundialComputed />}
      sweetSpot={
        curve && moment ? (
          <SundialTrick curve={curve} year={moment.year} day={moment.day} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !start || !moment || !curve ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SundialPlay dial={start.dial} moment={moment} curve={curve} onMoment={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The page's day run through at two hours a second, the shadow going round. */
export function SundialPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.sundial;
  const start = useMemo(() => (data ? startOf(data) : null), [data]);
  const curve = useMemo(() => (start ? yearCurve(start.dial, start.moment.year) : null), [start]);
  return start && curve ? (
    <SundialPlay dial={start.dial} moment={start.moment} curve={curve} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The day's clock run on: on through the true local times from 4 to 20 h,
 *  back to 4 h at the end. The preview keeps its own moment. */
function useDayRun(dial: Dial, moment: Moment, onMoment: (next: Moment) => void, preview: boolean, paused: boolean) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [own, setOwn] = useState(moment);
  const shown = preview ? own : moment;
  const set = preview ? setOwn : onMoment;
  useFrameLoop(running, (dt) => {
    const next = shown.clock_h + dt * (preview ? PREVIEW_H_S : RUN_H_S);
    const late = next > 24 || reading(dial, { ...shown, clock_h: next }).true_local_h >= RUN_TO_H;
    set({ ...shown, clock_h: late ? clampClock(clockForH(dial, shown.year, shown.day, RUN_FROM_H)) : next });
  });
  return { shown, running, setRunning };
}

function SundialPlay({
  dial,
  moment,
  curve,
  onMoment = () => undefined,
  preview = false,
  paused = false,
}: {
  dial: Dial;
  moment: Moment;
  curve: DayPoint[];
  onMoment?: (next: Moment) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const run = useDayRun(dial, moment, onMoment, preview, paused);
  const shown = run.shown;
  const r = reading(dial, shown);
  const view = <DialView dial={dial} reading={r} curve={curve} year={shown.year} />;
  if (preview) return view;

  const now = () => {
    const at = momentAt(Date.now());
    if (at.year >= FIRST_YEAR && at.year <= LAST_YEAR) onMoment(makeMoment(at));
  };
  const noon = () => onMoment({ ...shown, clock_h: clampClock(clockForH(dial, shown.year, shown.day, 12)) });
  return (
    <WidgetCard
      title={t("experiments.sundial.play.title")}
      hint={t("experiments.sundial.play.hint")}
      actions={
        <>
          <RunPauseButton running={run.running} onRunningChange={run.setRunning} />
          <Button size="sm" variant="secondary" onClick={now}>
            <Clock className="size-4" aria-hidden />
            {t("experiments.sundial.play.now")}
          </Button>
          <Button size="sm" onClick={noon}>
            <Sun className="size-4" aria-hidden />
            {t("experiments.sundial.play.noon")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        {/* The date and the clock as the card's choices: on a phone right
            under the dial and its row of buttons (`phone-stage.ts`). */}
        <div className={`${SIDE.top} space-y-4`}>
          <MomentSliders moment={shown} summer={r.summer} onMoment={onMoment} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sundial.play.caption", {
                width: formatNumber(2 * dial.half_width_m, 0, locale),
                depth: formatNumber(2 * dial.half_width_m * Math.sin((dial.latitude_deg * Math.PI) / 180), 2, locale),
                hand: formatNumber(dial.hand_m, 1, locale),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, r)}
          </p>
          <SundialFigures r={r} />
        </div>
      </div>
      {/* The year under it all, as wide as the card: after the figures the
          sliders move, not between them. */}
      <EquationChart curve={curve} year={shown.year} day={shown.day} />
    </WidgetCard>
  );
}

type T = ReturnType<typeof useTranslation>["t"];

/** What the shadow says and how far the clock is from it. */
function statusOf(t: T, r: Reading): string {
  const zone = t(`experiments.sundial.zone.${r.summer ? "summer" : "winter"}`);
  if (r.time_read_h === null) {
    return t("experiments.sundial.status.down", { true: clockText(r.true_local_h) });
  }
  return t(`experiments.sundial.status.${r.lead_min >= 0 ? "ahead" : "behind"}`, {
    read: clockText(r.time_read_h),
    clock: clockText(r.clock_h),
    zone,
    lead: spanText(r.lead_min),
  });
}

/** The date and the clock, each a slider with its words beside it. */
function MomentSliders({
  moment,
  summer,
  onMoment,
}: {
  moment: Moment;
  summer: boolean;
  onMoment: (next: Moment) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const date = (day: number) => dateText(moment.year, Math.round(day), locale);
  const zone = t(`experiments.sundial.zone.${summer ? "summer" : "winter"}`);
  const clock = (h: number) => `${clockText(h)} ${zone}`;
  return (
    <>
      <Slider
        label={t("experiments.sundial.play.date")}
        readout={<span className="text-sm tabular-nums text-primary">{date(moment.day)}</span>}
        value={moment.day}
        min={1}
        max={daysInYear(moment.year)}
        step={1}
        formatValue={date}
        onChange={(v) => onMoment({ ...moment, day: Math.round(v) })}
        className="space-y-1"
      />
      <Slider
        label={t("experiments.sundial.play.clock")}
        hint={t("experiments.sundial.play.clock_hint")}
        readout={<span className="text-sm tabular-nums text-primary">{clock(moment.clock_h)}</span>}
        value={moment.clock_h}
        min={0}
        max={24}
        step={MINUTE_H}
        formatValue={clock}
        onChange={(v) => onMoment({ ...moment, clock_h: clampClock(v) })}
        className="space-y-1"
      />
    </>
  );
}

/** The two times as a clock shows them, then the Sun and the shadow. */
function SundialFigures({ r }: { r: Reading }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.sundial.figures.${key}`);
  const zone = t(`experiments.sundial.zone.${r.summer ? "summer" : "winter"}`);
  return (
    <>
      <StatTileGrid minTileWidth="8rem" className="gap-2">
        <StatTile size="sm" label={f("true")} labelCase="as-written" value={clockText(r.true_local_h)} />
        <StatTile size="sm" label={f("clock")} labelCase="as-written" value={`${clockText(r.clock_h)} ${zone}`} />
      </StatTileGrid>
      <Figures
        tiles={[
          { key: "lead", label: f("lead"), value: r.lead_min, digits: 1, unit: "min" },
          { key: "eot", label: f("eot"), value: r.equation_of_time_min, digits: 1, unit: "min" },
          { key: "declination", label: f("declination"), value: r.declination_deg, digits: 2, unit: "°" },
          { key: "altitude", label: f("altitude"), value: r.altitude_deg, digits: 1, unit: "°" },
          { key: "azimuth", label: f("azimuth"), value: r.azimuth_deg, digits: 1, unit: "°" },
          { key: "shadow", label: f("shadow"), value: r.shadow_m, digits: 2, unit: "m" },
          { key: "foot", label: f("foot"), value: 100 * r.foot_m, digits: 0, unit: "cm" },
        ]}
      />
    </>
  );
}
