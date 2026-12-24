import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Slider, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WaggleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/waggle";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FIRST_CLOCK_H,
  FIRST_DAY,
  LAST_CLOCK_H,
  LAST_DAY,
  LEAST_M,
  miss,
  MOST_M,
  YEAR,
  type DanceFigures,
  type Flowers,
} from "./simulate/waggle";
import { SIDE } from "./stage";
import { clockText, dateText } from "./sundial-views";
import { useExperimentsDefaults } from "./use-experiments";
import { WaggleComputed, WaggleModel, WaggleTrick } from "./waggle-sections";
import { DanceView, RunChart, type Spot } from "./waggle-views";

type Mode = "set" | "read";

/** In the preview an hour goes by in so many seconds, and the day between these hours. */
const PREVIEW = { hourS: 2.5, from: 8, to: 19 } as const;
/** Within so many degrees of the sun, or of its opposite, the run counts as straight up or down. */
const STRAIGHT_DEG = 5;
/** The flag's place before the reader has moved it, and between which distances new flowers grow. */
const FLAG_START: Spot = { distance_m: 2000, bearing_deg: 0 };
const NEW = { least: 400, most: 4000, clock: 11 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The dance that shows the way (`experiments.waggle`): flowers set on a map and the bee's
 * dance for them on the dark comb beside it, or a dance to read and a flag to plant. From
 * the browser port (`simulate/waggle.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function WagglePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.waggle as WaggleRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="waggle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.waggle.at.home")}</p>
          <p>{t("experiments.waggle.at.code")}</p>
          <p>{t("experiments.waggle.at.play")}</p>
        </>
      }
      whatHappens={<WaggleModel />}
      computed={<WaggleComputed />}
      sweetSpot={<WaggleTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WagglePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The dance turning through the day, for the overview. */
export function WagglePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.waggle as WaggleRequest | undefined;
  if (!start) return <PreviewPending />;
  return <WagglePlay start={start} preview paused={paused} />;
}

type Words = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what the dance says, or how good the reader's flag is. */
function statusOf(p: Words, locale: string, flowers: Flowers, shown: DanceFigures, mode: Mode, flag: Spot | null) {
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  if (shown.altitude_deg <= 0) return p("status.night", { clock: clockText(flowers.clock_h) });
  if (mode === "read") {
    if (!flag) return p("status.reading");
    const off = miss(flowers, flag.distance_m, flag.bearing_deg);
    return p(off.inside ? "status.inside" : "status.outside", {
      apart: n(off.apart_m),
      aside: n(Math.abs(off.aside_deg)),
      beyond: n(Math.abs(off.beyond_m)),
    });
  }
  const angle = Math.abs(shown.dance_deg);
  const way =
    angle < STRAIGHT_DEG ? "up" : angle > 180 - STRAIGHT_DEG ? "down" : shown.dance_deg > 0 ? "right" : "left";
  return p(`status.${way}`, { angle: n(angle), distance: n(flowers.distance_m), run: n(shown.run_s, 1) });
}

/** The day and the hour: the sun they set moves the dance. */
function MomentSliders({ flowers, onFlowers }: { flowers: Flowers; onFlowers: (next: Flowers) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.waggle.play.${key}`);
  const date = (day: number) => dateText(YEAR, Math.round(day), locale, false);
  return (
    <>
      <Slider
        label={p("clock")}
        hint={p("clock_hint")}
        readout={<span className="text-sm tabular-nums text-primary">{clockText(flowers.clock_h)}</span>}
        value={flowers.clock_h}
        min={FIRST_CLOCK_H}
        max={LAST_CLOCK_H}
        step={0.25}
        formatValue={clockText}
        onChange={(v) => onFlowers({ ...flowers, clock_h: clamp(v, FIRST_CLOCK_H, LAST_CLOCK_H) })}
        className="space-y-1"
      />
      <Slider
        label={p("day")}
        readout={<span className="text-sm tabular-nums text-primary">{date(flowers.day)}</span>}
        value={flowers.day}
        min={FIRST_DAY}
        max={LAST_DAY}
        step={1}
        formatValue={date}
        onChange={(v) => onFlowers({ ...flowers, day: Math.round(clamp(v, FIRST_DAY, LAST_DAY)) })}
        className="space-y-1"
      />
    </>
  );
}

/** The place the reader moves, the flowers or the flag, by two sliders beside the map. */
function SpotSliders({ spot, onSpot, mode }: { spot: Spot; onSpot: (next: Spot) => void; mode: Mode }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waggle.play.${key}`);
  return (
    <>
      <SliderField
        label={p(`distance_${mode}`)}
        unit="m"
        value={spot.distance_m}
        min={LEAST_M}
        max={MOST_M}
        step={10}
        digits={0}
        onChange={(v) => onSpot({ ...spot, distance_m: clamp(v, LEAST_M, MOST_M) })}
      />
      <SliderField
        label={p(`bearing_${mode}`)}
        unit="°"
        value={spot.bearing_deg}
        min={0}
        max={360}
        step={1}
        digits={0}
        marks={[90, 180, 270]}
        hint={p("bearing_hint")}
        onChange={(v) => onSpot({ ...spot, bearing_deg: clamp(v, 0, 360) })}
      />
    </>
  );
}

/** What can be read of the dance; while the flowers are to be found, only what a watcher sees. */
function DanceTiles({ shown, told }: { shown: DanceFigures; told: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waggle.play.${key}`);
  const up = shown.altitude_deg > 0;
  const tile = (key: string, value: number, digits: number, unit: string, known = told) => ({
    key,
    label: p(`${key}_tile`),
    value: known && up ? value : null,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("sun", shown.azimuth_deg, 0, "°", true),
        tile("angle", shown.dance_deg, 0, "°"),
        tile("run", shown.run_s, 2, "s", true),
        tile("turn", -shown.turn_deg, 0, "°", true),
        tile("stale", shown.stale_m, 0, "m"),
        tile("aside", shown.aside_m, 0, "m"),
      ]}
    />
  );
}

/** New flowers anywhere round the hive, as chance has them. */
function anywhere(): Spot {
  return {
    distance_m: NEW.least + 10 * Math.round((Math.random() * (NEW.most - NEW.least)) / 10),
    bearing_deg: Math.floor(360 * Math.random()),
  };
}

/** The state of the play: the flowers, the flag, what is asked and whether the answer is out. */
function useDance(start: WaggleRequest) {
  const [flowers, setFlowers] = useState<Flowers>(start);
  const [mode, setMode] = useState<Mode>("set");
  const [flag, setFlag] = useState<Spot>(FLAG_START);
  const [checked, setChecked] = useState(false);
  const shown = figures(flowers);
  return {
    flowers,
    setFlowers,
    mode,
    flag,
    checked,
    shown,
    /** Whether the page shows where the flowers are. */
    told: mode === "set" || checked,
    check: () => setChecked(true),
    set: (next: Flowers) => {
      setMode("set");
      setFlowers(next);
    },
    /** New flowers to find, by daylight. */
    ask: () => {
      setMode("read");
      setFlag(FLAG_START);
      setChecked(false);
      setFlowers({ ...flowers, ...anywhere(), clock_h: shown.altitude_deg > 0 ? flowers.clock_h : NEW.clock });
    },
    /** The reader's press on the map or a slider moves the flowers, or the flag until it is checked. */
    move: (spot: Spot) => {
      if (mode === "set") setFlowers({ ...flowers, ...spot });
      else if (!checked) setFlag(spot);
    },
  };
}

function WagglePlay({ start, preview = false, paused = false }: { start: WaggleRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const { flowers, mode, flag, checked, shown, told, ...dance } = useDance(start);
  const [beat, setBeat] = useState(0);
  const [patch, setPatch] = useState(false);
  const [sunUp, setSunUp] = useState(false);

  useFrameLoop(running, (dt) => {
    setBeat(beat + dt / (shown.run_s + shown.back_s));
    if (!preview) return;
    const next = flowers.clock_h + dt / PREVIEW.hourS;
    dance.setFlowers({ ...flowers, clock_h: next < PREVIEW.to ? next : PREVIEW.from });
  });

  // A check case's "Set it up": its flowers, on its day at its hour.
  useCheckSetting("waggle", (setting) => {
    if (preview) return false;
    dance.set({
      distance_m: settingNumber(setting, "distance_m", flowers.distance_m),
      bearing_deg: settingNumber(setting, "bearing_deg", flowers.bearing_deg),
      day: settingNumber(setting, "day", flowers.day),
      clock_h: settingNumber(setting, "clock_h", flowers.clock_h),
    });
    return true;
  });

  if (preview) return <DanceView shown={shown} beat={beat} running={running} flowers={flowers} />;

  const p: Words = (key, o) => t(`experiments.waggle.play.${key}`, o);
  const scene = (
    <DanceView
      shown={shown}
      beat={beat}
      running={running}
      flowers={told ? flowers : null}
      flag={mode === "read" ? flag : null}
      patch={patch && told}
      sunUp={sunUp}
      onSpot={dance.move}
    />
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={beat > 0} />
          {mode === "set" ? (
            <Button
              size="sm"
              disabled={flowers.clock_h >= LAST_CLOCK_H}
              onClick={() =>
                dance.setFlowers({ ...flowers, clock_h: clamp(flowers.clock_h + 1, FIRST_CLOCK_H, LAST_CLOCK_H) })
              }
            >
              {p("hour")}
            </Button>
          ) : (
            <>
              <IconAction icon={Shuffle} label={p("another")} variant="secondary" onClick={dance.ask} />
              <Button size="sm" disabled={checked} onClick={dance.check}>
                {p("check")}
              </Button>
            </>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            value={mode}
            onChange={(v: Mode) => (v === "read" ? dance.ask() : dance.set(flowers))}
            options={[
              { value: "set", label: p("mode_set") },
              { value: "read", label: p("mode_read") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption_dance")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RunChart run={shown.run_s} told={told ? flowers.distance_m : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption_run")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, locale, flowers, shown, mode, checked ? flag : null)}
          </p>
          <SpotSliders spot={mode === "set" ? flowers : flag} onSpot={dance.move} mode={mode} />
          <MomentSliders flowers={flowers} onFlowers={dance.setFlowers} />
          <Switch label={p("sun_up")} description={p("sun_up_hint")} checked={sunUp} onCheckedChange={setSunUp} />
          <Switch label={p("patch")} description={p("patch_hint")} checked={patch} onCheckedChange={setPatch} />
          <DanceTiles shown={shown} told={told} />
        </div>
      </div>
    </WidgetCard>
  );
}
