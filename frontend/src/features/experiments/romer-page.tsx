import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RomerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/romer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RomerComputed, RomerModel, RomerTrick } from "./romer-sections";
import { OrbitView, TimetableChart } from "./romer-views";
import {
  MOST_MINUTES,
  ROEMER_MINUTES,
  SYNODIC_DAYS,
  VISIBLE_DAYS,
  figures,
  type RoemerFigures,
  type Setup,
} from "./simulate/romer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.romer",
  widest: {
    "scene.late": { late: "000" },
    "play.status.seen": { day: "000", n: "000", late: "00.0" },
  },
};

/** How many days pass in a second. */
const DAYS_A_SECOND = 25;
/** A timetable that is never further off than this, seconds, over the four months fits. */
const FITS_S = 3;

/** Whether the earth is as good as at the nearest place: under a day after one opposition or before the next. */
const nearest = (day: number) => day < 1 || day > SYNODIC_DAYS - 1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The moon that comes late (`experiments.romer`): the earth goes from one opposition of Jupiter to
 * the next, Io's eclipses are seen later the further away it is, and the reader looks for the time
 * light needs, from the browser port (`simulate/romer.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function RomerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.romer as RomerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="romer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.romer.at.clock")}</p>
          <p>{t("experiments.romer.at.page")}</p>
        </>
      }
      whatHappens={<RomerModel />}
      computed={<RomerComputed />}
      sweetSpot={<RomerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RomerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The earth going round, again and again, for the overview. */
export function RomerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.romer as RomerRequest | undefined;
  return start ? <RomerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how late the eclipse is, or that it cannot be seen, and how his timetable does. */
function useStatus(setup: Setup, shown: RoemerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const minutes = (seconds: number) => formatNumber(Math.abs(seconds) / 60, 1, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.romer.play.status.${key}`, o);
  const where = nearest(setup.day) ? "nearest" : shown.visible ? "seen" : "hidden";
  const seen = s(where, {
    day: formatNumber(setup.day, 0, locale),
    n: String(shown.eclipses),
    late: minutes(shown.late_s),
  });
  const how =
    setup.minutes === 0 ? "none" : Math.abs(shown.worst_s) < FITS_S ? "fits" : shown.worst_s > 0 ? "short" : "long";
  const plan = s(how, { minutes: formatNumber(setup.minutes, 1, locale), worst: minutes(shown.worst_s) });
  return `${seen} ${plan}`;
}

function RomerSliders({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.romer.play.${key}`);
  return (
    <>
      <SliderField
        label={p("minutes")}
        unit="min"
        value={setup.minutes}
        min={0}
        max={MOST_MINUTES}
        step={0.1}
        digits={1}
        marks={[ROEMER_MINUTES]}
        hint={p("minutes_hint")}
        onChange={(v) => onChange({ minutes: clamp(v, 0, MOST_MINUTES) })}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("day")}
          unit="d"
          value={setup.day}
          min={0}
          max={Math.ceil(SYNODIC_DAYS)}
          step={1}
          digits={0}
          marks={[VISIBLE_DAYS]}
          hint={p("day_hint")}
          onChange={(v) => {
            onHold();
            onChange({ day: clamp(v, 0, SYNODIC_DAYS) });
          }}
        />
      </div>
    </>
  );
}

function RomerTiles({ shown }: { shown: RoemerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.romer.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: p("speed"),
          value: shown.speed_m_s === null ? null : shown.speed_m_s / 1000,
          digits: 0,
          unit: "km/s",
          note: shown.speed_m_s === null ? p("speed_none") : undefined,
        },
        { key: "late", label: p("late"), value: shown.late_s / 60, digits: 1, unit: "min" },
        { key: "way", label: p("way"), value: shown.extra_way_m / 1e9, digits: 0, unit: p("million_km") },
        { key: "interval", label: p("interval"), value: shown.interval_h, digits: 3, unit: "h" },
        { key: "seen", label: p("seen"), value: shown.seen_h, digits: 3, unit: "h" },
        { key: "gain", label: p("gain"), value: shown.gain_s, digits: 1, unit: "s" },
      ]}
    />
  );
}

function RomerPlay({ start, preview = false, paused = false }: { start: RomerRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const round = setup.day >= SYNODIC_DAYS;

  useFrameLoop(running, (dt) => {
    if (!round) setSetup({ ...setup, day: Math.min(SYNODIC_DAYS, setup.day + dt * DAYS_A_SECOND) });
    else if (preview) setSetup({ ...setup, day: 0 });
    else setRunning(false);
  });

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  /** Run at the next opposition starts again from the last. */
  const run = (on: boolean) => {
    if (on && round) change({ day: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its day and the minutes its timetable allows.
  useCheckSetting("romer", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      day: settingNumber(setting, "day", setup.day),
      minutes: settingNumber(setting, "minutes", setup.minutes),
    });
    return true;
  });

  const scene = <OrbitView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.romer.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => change({ day: 0 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => change({ minutes: ROEMER_MINUTES })}>
            {p("roemer", { minutes: formatNumber(ROEMER_MINUTES, 0, locale) })}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ minutes: shown.crossing_s / 60 })}>
            {p("fit")}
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
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimetableChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.romer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <RomerSliders setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <RomerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
