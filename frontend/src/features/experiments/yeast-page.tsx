import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { YeastRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/yeast";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { amount, figures, growth, type Flask, type YeastFigures } from "./simulate/yeast";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { YeastComputed, YeastModel, YeastTrick } from "./yeast-sections";
import { CourseView, FlaskView, PaceView } from "./yeast-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.yeast",
  widest: {
    "flask.amount": { n: "00.0" },
    "play.status.growing": { n: "000", grown: "00" },
    "play.status.slowing": { hour: "00.0", grown: "00" },
    "play.status.full": { share: "000.0" },
  },
};

/** The sliders' ends: the pace an hour, the flask's most, the yeast sown, the harvest an hour, its first hour. */
const RATE = { lowest: 0.1, highest: 1.5 } as const;
const CAPACITY = { lowest: 100, highest: 1000 } as const;
const START = { lowest: 1, highest: 1000 } as const;
const HARVEST = { lowest: 0, highest: 150 } as const;
const FROM = { lowest: 0, highest: 24 } as const;
/** How fast the hours run: one, three and ten a second. */
const SPEEDS = [1, 3, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's loop: a day in the flask at four hours a second. */
const PREVIEW = { rate: 4, loop: 24 } as const;
/** From this share of what the flask holds on, the status calls it full. */
const FULL = 0.99;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The flask a check case asks for, over the reader's. */
function setupFrom(current: Flask, setting: CheckSetting): Flask {
  const n = (key: keyof Flask) => settingNumber(setting, key, current[key]);
  return {
    r_per_h: n("r_per_h"),
    capacity: n("capacity"),
    start: n("start"),
    harvest_per_h: n("harvest_per_h"),
    harvest_from_h: n("harvest_from_h"),
  };
}

/** Where the hours stop: a day, longer where the yeast grows slowly or a harvest
 *  is still to show where it leads, in whole quarters of a day. */
function endOf(f: Flask, shown: YeastFigures): number {
  const level = (shown.turn_h ?? 0) + 5 / f.r_per_h;
  const wanted =
    f.harvest_per_h === 0
      ? clamp(level, 24, 96)
      : clamp(shown.empty_h === null ? f.harvest_from_h + 30 : shown.empty_h + 3, 42, 144);
  return 6 * Math.ceil(wanted / 6);
}

/**
 * Growth that levels off (`experiments.yeast`): Carlson's yeast of 1913 in its
 * flask, growing ever faster, then ever more slowly, until it stays level; and a
 * steady harvest that lasts or empties it. From the browser port
 * (`simulate/yeast.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function YeastPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.yeast as YeastRequest | undefined) ?? null;
  const [chosen, setFlask] = useState<Flask | null>(null);
  const flask = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="yeast"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.yeast.at.flask")}</p>
          <p>{t("experiments.yeast.at.play")}</p>
          <p>{t("experiments.yeast.at.end")}</p>
        </>
      }
      whatHappens={<YeastModel />}
      computed={<YeastComputed />}
      sweetSpot={<YeastTrick f={flask} />}
    >
      {defaults.isPending || !start || !flask ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <YeastPlay flask={flask} carlson={start} onFlask={setFlask} />
      )}
    </ExhibitFrame>
  );
}

/** Carlson's flask filling with yeast, again and again, for the overview. */
export function YeastPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.yeast as YeastRequest | undefined;
  return start ? <YeastPlay flask={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told while the harvest is taken: it lasts, or when the flask is empty. */
function harvestStatus(s: Say, f: Flask, shown: YeastFigures, hour: number, n: (v: number, d: number) => string) {
  const now = amount(f, hour);
  const empty = shown.empty_h === null ? null : n(shown.empty_h, 1);
  if (now <= 0) return s("empty", { empty: empty ?? "" });
  const values = { hour: n(hour, 1), n: n(now, 0), taken: n(f.harvest_per_h, 0), grown: n(growth(f, now), 0) };
  if (empty !== null) return s("emptying", { ...values, empty });
  return s("lasting", { ...values, settles: n(shown.settles ?? 0, 0) });
}

/** What the reader is told: how much yeast there is and which way its growth goes. */
function statusOf(s: Say, f: Flask, shown: YeastFigures, hour: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (f.harvest_per_h > 0 && hour >= f.harvest_from_h) return harvestStatus(s, f, shown, hour, n);
  const now = amount(f, hour);
  const values = { hour: n(hour, 1), n: n(now, 0), grown: n(growth(f, now), 0), k: n(f.capacity, 0) };
  if (now > f.capacity * 1.005) return s("above", values);
  if (now >= FULL * f.capacity) return s("full", { ...values, share: n((100 * now) / f.capacity, 1) });
  if (now >= f.capacity / 2) return s("slowing", values);
  if (hour === 0) return s("start", { n: n(now, 1), doubled: n(shown.doubled_h ?? 0, 2) });
  return s("growing", values);
}

/** The flask's three sliders: the pace, the most and the yeast sown. */
function FlaskSliders({ flask, onFlask }: { flask: Flask; onFlask: (next: Flask) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.yeast.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="/h"
        value={flask.r_per_h}
        min={RATE.lowest}
        max={RATE.highest}
        step={0.01}
        digits={4}
        marks={[0.5355]}
        hint={p("rate_hint")}
        onChange={(v) => onFlask({ ...flask, r_per_h: clamp(v, RATE.lowest, RATE.highest) })}
      />
      <SliderField
        label={p("capacity")}
        unit=""
        value={flask.capacity}
        min={CAPACITY.lowest}
        max={CAPACITY.highest}
        step={1}
        digits={0}
        marks={[432, 665]}
        hint={p("capacity_hint")}
        onChange={(v) => onFlask({ ...flask, capacity: clamp(v, CAPACITY.lowest, CAPACITY.highest) })}
      />
      <SliderField
        label={p("start")}
        unit=""
        value={flask.start}
        min={START.lowest}
        max={START.highest}
        step={0.1}
        digits={1}
        log
        marks={[9.9]}
        hint={p("start_hint")}
        onChange={(v) => onFlask({ ...flask, start: clamp(v, START.lowest, START.highest) })}
      />
    </>
  );
}

/** The flask's and the harvest's sliders, the status and the figures, beside the views. */
function YeastControls({
  flask,
  onFlask,
  shown,
  status,
}: {
  flask: Flask;
  onFlask: (next: Flask) => void;
  shown: YeastFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.yeast.play.${key}`);
  const lasts = shown.empty_h === null;
  return (
    <>
      <FlaskSliders flask={flask} onFlask={onFlask} />
      <SliderField
        label={p("harvest")}
        unit={p("per_hour")}
        value={flask.harvest_per_h}
        min={HARVEST.lowest}
        max={HARVEST.highest}
        step={1}
        digits={0}
        hint={p("harvest_hint")}
        onChange={(v) => onFlask({ ...flask, harvest_per_h: clamp(v, HARVEST.lowest, HARVEST.highest) })}
      />
      <SliderField
        label={p("from")}
        unit="h"
        value={flask.harvest_from_h}
        min={FROM.lowest}
        max={FROM.highest}
        step={0.5}
        digits={1}
        disabled={flask.harvest_per_h === 0}
        marks={[18]}
        hint={p("from_hint")}
        onChange={(v) => onFlask({ ...flask, harvest_from_h: clamp(v, FROM.lowest, FROM.highest) })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "doubled", label: p("doubled_tile"), value: shown.doubled_h, digits: 2, unit: "h" },
          { key: "turn", label: p("turn_tile"), value: shown.turn_h, digits: 1, unit: "h" },
          { key: "most", label: p("most_tile"), value: shown.most_growth, digits: 1, unit: p("per_hour") },
          { key: "settles", label: p("settles_tile"), value: lasts ? shown.settles : null, digits: 1 },
          { key: "empty", label: p("empty_tile"), value: shown.empty_h, digits: 1, unit: "h" },
          { key: "misses", label: p("misses_tile"), value: shown.misses, digits: 1 },
          { key: "free", label: p("free_tile"), value: shown.free_18h / flask.capacity, digits: 0 },
        ]}
      />
    </>
  );
}

function YeastPlay({
  flask,
  carlson,
  onFlask,
  preview = false,
  paused = false,
}: { flask: Flask; carlson?: Flask; onFlask?: (next: Flask) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setHour] = useState(0);
  const [speed, setSpeed] = useState<Speed>(3);
  const shown = figures(flask);
  const end = endOf(flask, shown);
  // A change of the flask may bring the end before the hour reached.
  const hour = Math.min(clock, end);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setHour((h) => (h + dt * PREVIEW.rate) % PREVIEW.loop);
      return;
    }
    const next = hour + dt * speed;
    setHour(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its flask, stopped at the hour the case reads.
  useCheckSetting("yeast", (setting) => {
    if (preview || !onFlask) return false;
    onFlask(setupFrom(flask, setting));
    setHour(settingNumber(setting, "hour", 0));
    setRunning(false);
    return true;
  });

  const scene = <FlaskView f={flask} hour={hour} />;
  if (preview || !onFlask) return scene;

  const p = (key: string) => t(`experiments.yeast.play.${key}`);
  const done = hour >= end;
  /** Run from the sowing again where the hours are over. */
  const go = (on: boolean) => {
    if (on && done) setHour(0);
    setRunning(on);
  };
  const toEnd = () => {
    setRunning(false);
    setHour(end);
  };
  /** Carlson's flask with Pearl's fit, from the sowing; the clock left as it is. */
  const as1913 = () => {
    if (carlson) onFlask(carlson);
    setHour(0);
  };
  const say: Say = (key, o) => t(`experiments.yeast.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={hour > 0} />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={as1913}>
            {p("as_1913")}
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
            labelOf={(s) => t(`experiments.yeast.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-md space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CourseView f={flask} shown={shown} hour={hour} end={end} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.yeast.course.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PaceView f={flask} shown={shown} hour={hour} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.yeast.pace.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <YeastControls
            flask={flask}
            onFlask={onFlask}
            shown={shown}
            status={statusOf(say, flask, shown, hour, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
