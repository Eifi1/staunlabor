import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ValleyfogRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/valleyfog";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  air as airOf,
  ALBEDO,
  course,
  figures,
  FLOOR_SHARE,
  GAP_K,
  heatAt,
  HOURS,
  HUT_M,
  MONTHS,
  type Air,
  type Setup,
  type ValleyFigures,
} from "./simulate/valleyfog";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { ValleyfogComputed, ValleyfogModel, ValleyfogTrick } from "./valleyfog-sections";
import { DaysChart, ProfileChart, ValleyView, type Time } from "./valleyfog-views";

/** The page's clock: so many hours of the valley's in a second. */
const HOURS_PER_S = 2;
/** The preview runs from deep in the first night into the afternoon after it, h. */
const SHOWN_H = [8, 23] as const;
/** The days' chart: a point every half hour. */
const POINTS = 2 * HOURS[1];

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * Grey below, sun above (`experiments.valleyfog`): cold air and fog in a valley over three nights and days, from the browser port
 * (`simulate/valleyfog.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ValleyfogPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.valleyfog as ValleyfogRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="valleyfog"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.valleyfog.at.valley")}</p>
          <p>{t("experiments.valleyfog.at.page")}</p>
        </>
      }
      whatHappens={<ValleyfogModel />}
      computed={<ValleyfogComputed />}
      sweetSpot={<ValleyfogTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ValleyfogPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The first night's fog growing and going, over and over, for the overview. */
export function ValleyfogPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.valleyfog as ValleyfogRequest | undefined;
  return start ? <ValleyfogLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ValleyfogLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [hours, setHours] = useState<number>(SHOWN_H[0]);
  const lacks = useMemo(() => course(start), [start]);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setHours((h) => (h >= SHOWN_H[1] ? SHOWN_H[0] : h + dt * HOURS_PER_S)));
  const when = useWhen(shown, hours);
  return <ValleyView setup={start} air={airOf(start, heatAt(lacks, hours))} time={when.time} when={when.text} />;
}

/** Which night or day it is `hours` after the first sunset, how far on, and in words. The very end is still the third day. */
function useWhen(shown: ValleyFigures, hours: number): { time: Time; text: string } {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = Math.min(3, Math.trunc(hours / 24) + 1);
  const since = hours - 24 * (number - 1);
  const day = since >= shown.night_h;
  const h = day ? since - shown.night_h : since;
  return {
    time: { day, way: Math.min(1, h / (day ? shown.day_h : shown.night_h)) },
    text: t(`experiments.valleyfog.scene.${day ? "day" : "night"}`, {
      number: String(number),
      h: formatNumber(h, 1, locale),
    }),
  };
}

/** Which sentence fits the valley's air. */
function statusOf(air: Air, day: boolean): string {
  if (air.depth_m < 0.5) return "none";
  if (air.fog_m < 0.5) return "pool";
  if (air.fog_m >= HUT_M) return "hut_in_fog";
  return day ? "fog_day" : "fog_night";
}

function Status({ air, day, running }: { air: Air; day: boolean; running: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const wide = { lid: n(888, 0), fog: n(888, 0), floor: n(-8.8, 1), hut: n(-8.8, 1) };
  return (
    <StatusLine
      aria-live={running ? "off" : "polite"}
      room={{
        at: "experiments.valleyfog.play.status",
        widest: { none: wide, pool: wide, fog_day: wide, fog_night: wide, hut_in_fog: wide },
      }}
    >
      {t(`experiments.valleyfog.play.status.${statusOf(air, day)}`, {
        lid: n(air.depth_m, 0),
        fog: n(air.fog_m, 0),
        floor: n(air.floor_c, 1),
        hut: n(air.hut_c, 1),
      })}
    </StatusLine>
  );
}

/** When the first fog came and went, in a sentence under the days' chart. */
function FirstFog({ shown }: { shown: ValleyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const from = shown.fog_from_h;
  const until = shown.fog_until_h;
  const lasting = until === null ? "stays" : "gone";
  return (
    <p className="text-center text-sm">
      {t(`experiments.valleyfog.play.first_fog.${from === null ? "none" : lasting}`, {
        from: formatNumber(from ?? 0, 1, locale),
        until: formatNumber(until ?? 0, 1, locale),
      })}
    </p>
  );
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.valleyfog.play.${key}`);
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  return (
    <>
      <ToggleGroup
        label={p("month")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.month)}
        onChange={(v: string) => onChange({ month: Number(v) })}
        options={MONTHS.map((m) => ({ value: String(m), label: month.format(new Date(Date.UTC(2026, m - 1, 15))) }))}
      />
      <SliderField
        label={p("gap")}
        unit="K"
        value={setup.gap_k}
        min={GAP_K[0]}
        max={GAP_K[1]}
        step={0.5}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_k: clamp(v, GAP_K) })}
      />
      <SliderField
        label={p("albedo")}
        unit="%"
        value={Math.round(100 * setup.albedo)}
        min={100 * ALBEDO[0]}
        max={100 * ALBEDO[1]}
        step={5}
        digits={0}
        hint={p("albedo_hint")}
        onChange={(v) => onChange({ albedo: clamp(Math.round(v) / 100, ALBEDO) })}
      />
      <SliderField
        label={p("floor")}
        unit="%"
        value={Math.round(100 * setup.floor_share)}
        min={100 * FLOOR_SHARE[0]}
        max={100 * FLOOR_SHARE[1]}
        step={5}
        digits={0}
        hint={p("floor_hint")}
        onChange={(v) => onChange({ floor_share: clamp(Math.round(v) / 100, FLOOR_SHARE) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: ValleyFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.valleyfog.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("night", shown.night_h, 1, "h"),
        tile("lid", shown.dawn.depth_m, 0, "m"),
        tile("floor", shown.dawn.floor_c, 1, "°C"),
        tile("plain", shown.plain.floor_c, 1, "°C"),
        tile("loss", shown.loss_mj_m2, 1, "MJ/m²"),
        tile("sun", shown.sun_mj_m2, 1, "MJ/m²"),
      ]}
    />
  );
}

/** The setting with its three days worked out once, and the clock running through them. */
function useDays(start: Setup) {
  const [setup, setSetup] = useState<Setup>({ ...start, hours: 0 });
  const [hours, setHours] = useState(start.hours);
  const { running, setRunning } = useRunning({ initially: false });
  const lacks = useMemo(() => course(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);
  const airs = useMemo(
    () => Array.from({ length: POINTS + 1 }, (_, i) => airOf(setup, heatAt(lacks, (HOURS[1] * i) / POINTS))),
    [setup, lacks],
  );
  useFrameLoop(running, (dt) => {
    const next = Math.min(HOURS[1], hours + dt * HOURS_PER_S);
    setHours(next);
    if (next >= HOURS[1]) setRunning(false);
  });
  /** Starts or stops; from the end it begins anew. For a reader who asked for reduced motion it goes on to the next sunrise. */
  const go = (on: boolean, from = hours) => {
    if (on && !startsRunning()) {
      const sunrise = [0, 24, 48].map((sunset) => sunset + shown.night_h).find((h) => h > from + 0.01);
      setHours(sunrise ?? HOURS[1]);
      return;
    }
    if (on && from >= HOURS[1]) setHours(0);
    setRunning(on);
  };
  return {
    setup,
    hours,
    running,
    shown,
    airs,
    air: airOf(setup, heatAt(lacks, hours)),
    go,
    hold: () => setRunning(false),
    restart: () => setHours(0),
    change: (next: Partial<Setup>) => setSetup({ ...setup, ...next }),
    place: (to: number) => {
      setRunning(false);
      setHours(to);
    },
  };
}

function ValleyfogPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.valleyfog.play.${key}`);
  const { setup, hours, running, shown, airs, air, go, hold, restart, change, place } = useDays(start);
  const when = useWhen(shown, hours);

  // A check case's "Set it up": its valley at its hour, at rest.
  useCheckSetting("valleyfog", (setting) => {
    const n = (key: keyof Setup & string) => settingNumber(setting, key, setup[key]);
    change({ month: n("month"), gap_k: n("gap_k"), albedo: n("albedo"), floor_share: n("floor_share") });
    place(settingNumber(setting, "hours", hours));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={hours > 0 && hours < HOURS[1]} onRunningChange={(on) => go(on)} />
          <RestartButton onClick={restart} onRunningChange={(on) => go(on, 0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ValleyView setup={setup} air={air} time={when.time} when={when.text} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ProfileChart setup={setup} air={air} />
            <figcaption className="text-center text-caption text-muted">{p("profile_caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <DaysChart airs={airs} nightH={shown.night_h} hours={hours} />
            <figcaption className="text-center text-caption text-muted">{p("days_caption")}</figcaption>
          </figure>
          <FirstFog shown={shown} />
        </div>
        <div className={SIDE.column}>
          <Status air={air} day={when.time.day} running={running} />
          {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
          <div onFocusCapture={hold}>
            <SliderField
              label={p("hours")}
              unit="h"
              value={hours}
              min={HOURS[0]}
              max={HOURS[1]}
              step={0.5}
              digits={1}
              onChange={(v) => place(clamp(v, HOURS))}
            />
          </div>
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
