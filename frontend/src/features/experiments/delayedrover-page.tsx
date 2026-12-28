import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DelayedroverRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/delayedrover";
import { DelayedroverComputed, DelayedroverModel, DelayedroverTrick } from "./delayedrover-sections";
import { DelayChart, SceneView, spell } from "./delayedrover-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  drive,
  figures,
  outcome,
  SIGHT_M,
  SPEED_CM_S,
  type DelayFigures,
  type Outcome,
  type Place,
  type Setup,
} from "./simulate/delayedrover";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview rests this long at the end of a drive, s. */
const PREVIEW_REST_S = 2;
/** The nearest and the furthest day of the ten years, counted from the first. */
const NEAREST = 3540;
const FURTHEST = 3152;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The drive a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    place: setting.place === "moon" ? "moon" : setting.place === "mars" ? "mars" : current.place,
    day: settingNumber(setting, "day", current.day),
    speed_cm_s: settingNumber(setting, "speed_cm_s", current.speed_cm_s),
    sight_m: settingNumber(setting, "sight_m", current.sight_m),
  };
}

/**
 * Steering eight minutes late (`experiments.delayedrover`): a rover on Mars, its old picture on the reader's screen and the stop that comes
 * too late, from the browser port (`simulate/delayedrover.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function DelayedroverPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.delayedrover as DelayedroverRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="delayedrover"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.delayedrover.at.rover")}</p>
          <p>{t("experiments.delayedrover.at.page")}</p>
        </>
      }
      whatHappens={<DelayedroverModel />}
      computed={<DelayedroverComputed />}
      sweetSpot={<DelayedroverTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DelayedroverPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drive again and again, stopped as the rock comes on the screen, for the overview. */
export function DelayedroverPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.delayedrover as DelayedroverRequest | undefined;
  return start ? <DelayedroverPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

interface Play {
  shown: DelayFigures;
  /** When stop was pressed, if it was, and how the drive ends with that. */
  stopAt: number | null;
  end: Outcome;
  clock: number;
}

/** Metres as one says them beside a rock: 14.9, and 0.04 where a tenth would say naught. */
const finely = (m: number) => (m < 0.1 ? 2 : 1);

/** What the reader is told, and the sentences of the way with the widest times they come to. */
function useStatus({ shown, stopAt, end, clock }: Play): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) =>
    t(`experiments.delayedrover.play.status.${key}`, values);
  const time = (s: number) => spell(Math.max(0, s), locale);
  const { one_way_s, seen_s, hit_s, rock_m } = shown;
  const widest = [
    say("blind", { t: time(seen_s) }),
    say("sent", { left: time(one_way_s) }),
    say("waiting", { left: time(one_way_s) }),
  ];
  const ended = () => {
    const m = rock_m - end.halt_m;
    if (!end.hit) {
      const key = stopAt !== null && stopAt < seen_s ? "guess" : "stopped";
      return say(key, { m: formatNumber(m, finely(m), locale) });
    }
    if (seen_s >= hit_s) return say("hit_unseen", { early: time(seen_s - hit_s) });
    return stopAt === null ? say("hit_none") : say("hit_late", { late: time(stopAt + one_way_s - hit_s) });
  };
  const status = () => {
    if (clock === 0) return say("ready", { m: formatNumber(rock_m, Number.isInteger(rock_m) ? 0 : 1, locale) });
    if (clock >= end.end_s) return ended();
    if (stopAt !== null) {
      const left = stopAt + one_way_s - clock;
      return left > 0 ? say("sent", { left: time(left) }) : say("waiting", { left: time(end.end_s - clock) });
    }
    return clock < seen_s ? say("blind", { t: time(clock) }) : say("seen");
  };
  return { status: status(), widest };
}

/** Where, on which day, how fast, and how far the camera sees. */
function Controls({ setup, easy, onChange }: { setup: Setup; easy: number; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.delayedrover.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.place}
        onChange={(place: Place) => onChange({ place })}
        options={[
          { value: "mars", label: p("place_mars") },
          { value: "moon", label: p("place_moon") },
        ]}
      />
      <SliderField
        label={p("day")}
        hint={p("day_hint")}
        unit="d"
        min={0}
        max={DAYS[1] - DAYS[0]}
        step={1}
        digits={0}
        marks={[FURTHEST, NEAREST]}
        disabled={setup.place === "moon"}
        value={setup.day - DAYS[0]}
        onChange={(v) => onChange({ day: clamp(DAYS[0] + Math.round(v), DAYS) })}
      />
      <SliderField
        label={p("speed_cm_s")}
        hint={p("speed_cm_s_hint")}
        unit="cm/s"
        min={SPEED_CM_S[0]}
        max={SPEED_CM_S[1]}
        step={0.1}
        digits={1}
        marks={[4.2]}
        value={setup.speed_cm_s}
        onChange={(v) => onChange({ speed_cm_s: clamp(v, SPEED_CM_S) })}
      />
      <Button size="sm" disabled={setup.speed_cm_s === easy} onClick={() => onChange({ speed_cm_s: easy })}>
        {p("slow")}
      </Button>
      <SliderField
        label={p("sight_m")}
        hint={p("sight_m_hint")}
        unit="m"
        min={SIGHT_M[0]}
        max={SIGHT_M[1]}
        step={1}
        digits={0}
        marks={[15, 30]}
        value={setup.sight_m}
        onChange={(v) => onChange({ sight_m: clamp(Math.round(v), SIGHT_M) })}
      />
    </>
  );
}

function Tiles({ place, shown }: { place: Place; shown: DelayFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.delayedrover.play.tiles.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  const metres = (m: number) => (m < 1 ? 2 : m < 10 ? 1 : 0);
  const mars = place === "mars";
  return (
    <Figures
      tiles={[
        tile("distance", shown.distance_mkm, mars ? 0 : 3, p("mkm")),
        tile("one_way", mars ? shown.one_way_s / 60 : shown.one_way_s, 1, mars ? "min" : "s"),
        tile("behind", shown.behind_m, metres(shown.behind_m), "m"),
        tile("blind", shown.blind_m, metres(shown.blind_m), "m"),
        tile("limit", shown.limit_cm_s, shown.limit_cm_s < 100 ? 1 : 0, "cm/s"),
        tile("creep", shown.ways.creep_m_h, 0, "m/h"),
        tile("stopgo", shown.ways.stopgo_m_h, 0, "m/h"),
        tile("auto", shown.ways.auto_m_h, 0, "m/h"),
      ]}
    />
  );
}

function DelayedroverPlay({ start, preview = false, paused = false }: { start: DelayedroverRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  /** Seconds since the start, there and here alike; the preview joins half-way to the rock's picture. */
  const begin = preview ? shown.seen_s / 2 : 0;
  const [clock, setClock] = useState(begin);
  const [pressed, setPressed] = useState<number | null>(null);
  const stopAt = preview ? shown.seen_s : pressed;
  const end = outcome(setup, stopAt);
  const { status, widest } = useStatus({ shown, stopAt, end, clock });

  useFrameLoop(running, (dt) => {
    const next = clock + dt * shown.pace;
    if (preview) {
      setClock(next >= end.end_s + PREVIEW_REST_S * shown.pace ? begin : next);
      return;
    }
    setClock(Math.min(end.end_s, next));
    if (next >= end.end_s) setRunning(false);
  });

  const reset = () => {
    setClock(0);
    setPressed(null);
  };
  /** Starts, runs on or halts the clock; from the end the drive begins anew. */
  const go = (on: boolean) => {
    if (on && clock >= end.end_s) reset();
    setRunning(on);
  };
  /** Another drive: not started yet. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    reset();
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its drive, stopped as the rock came on the screen and shown at its end.
  useCheckSetting("delayedrover", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    const { seen_s } = figures(next);
    setRunning(false);
    setSetup(next);
    setPressed(seen_s);
    setClock(outcome(next, seen_s).end_s);
    return true;
  });

  const shownAt = Math.min(clock, end.end_s);
  const scene = <SceneView setup={setup} shown={shown} now={drive(setup, shownAt, stopAt)} t={shownAt} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.delayedrover.play.${key}`, values);
  const driving = clock > 0 && clock < end.end_s;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={driving} onRunningChange={go} />
          <RestartButton onClick={reset} onRunningChange={go} />
          <Button size="sm" disabled={!driving || pressed !== null} onClick={() => setPressed(clock)}>
            {p("stop")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { pace: formatNumber(shown.pace, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <DelayChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Controls setup={setup} easy={shown.easy_cm_s} onChange={change} />
          <Tiles place={setup.place} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
