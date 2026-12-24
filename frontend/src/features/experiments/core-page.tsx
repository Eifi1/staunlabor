import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoreRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CoreComputed, CoreModel, CoreTrick } from "./core-sections";
import { EarthView, TimesChart } from "./core-views";
import { CHECKS } from "./checks/core";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  arrivals,
  branches,
  EARTHS,
  figures,
  globeOf,
  LEAST_DEG,
  MOST_DEG,
  WAVES,
  type Arrival,
  type CoreFigures,
  type Listening,
} from "./simulate/core";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A minute of the waves takes a second. */
const SPEED = 60;
/** The preview runs twice as fast as the page, and starts with the waves under way. */
const PREVIEW_SPEED = 120;
const PREVIEW_FROM_S = 240;
/** The clock runs on after the last wave, s. */
const AFTER_S = 30;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The shadow of the earth's core (`experiments.core`): one quake, the rays of
 * its waves through an earth without a core, with a liquid one, with the inner
 * core in it, and through Lehmann's sketch; the reader's station hears them, or
 * stands in the shadow. From the browser port (`simulate/core.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CorePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.core as CoreRequest | undefined) ?? null;
  const [chosen, setAsked] = useState<Listening | null>(null);
  const asked = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="core"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.core.at.quake")}</p>
          <p>{t("experiments.core.at.ring")}</p>
          <p>{t("experiments.core.at.try")}</p>
        </>
      }
      whatHappens={<CoreModel />}
      computed={<CoreComputed />}
      sweetSpot={<CoreTrick asked={asked} />}
    >
      {defaults.isPending || !asked ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CorePlay asked={asked} onAsked={setAsked} />
      )}
    </ExhibitFrame>
  );
}

/** The page's quake again and again, for the overview. */
export function CorePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.core as CoreRequest | undefined;
  return start ? <CorePlay asked={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** Which words tell the wave's way: by what turned it. */
const WAY: Record<Arrival["kind"], string> = { mantle: "mantle", core: "core", inner: "inner", bounce: "inner" };

/** What the reader is told: before the quake, while nothing has come, once a wave has, or that none ever will. */
function statusOf(
  say: Say,
  {
    asked,
    f,
    first,
    seconds,
    end,
  }: { asked: Listening; f: CoreFigures; first?: Arrival; seconds: number; end: number },
  locale: string,
): string {
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  if (seconds <= 0) return say("ready", { d: n(asked.station_deg), km: n(f.surface_km) });
  if (first && seconds >= first.t_s) {
    return say(`${asked.wave}_${WAY[first.kind]}`, { min: n(first.t_s / 60, 1), km: n(f.depth_km) });
  }
  if (first || seconds < end) return say("waiting");
  return say(`${asked.wave}_dark`, { from: n(f.shadow_from), to: n(f.shadow_to) });
}

/** The figures as tiles; what no wave brings has no time and no depth. */
function tilesOf(p: (key: string) => string, f: CoreFigures): Tile[] {
  const tile = (key: string, value: number | null, digits: number, unit?: string): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  const [heard, dark] = [f.waves > 0, f.shadow_to > 0];
  return [
    tile("first", heard ? f.first_s / 60 : null, 1, "min"),
    tile("depth", heard ? f.depth_km : null, 0, "km"),
    tile("ways", f.waves, 0),
    tile("surface", f.surface_km, 0, "km"),
    tile("from", dark ? f.shadow_from : null, 0, "°"),
    tile("to", dark ? f.shadow_to : null, 0, "°"),
  ];
}

/** Which earth and which wave, with a line on the earth chosen. */
function Choices({ asked, onAsked }: { asked: Listening; onAsked: (next: Listening) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.core.play.${key}`);
  return (
    <div className={`${SIDE.top} space-y-3`}>
      <ToggleGroup
        label={p("earth")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={asked.earth}
        // Lehmann's sketch has no speed for shear waves.
        onChange={(earth) => onAsked({ ...asked, earth, wave: earth === "sketch" ? "p" : asked.wave })}
        options={EARTHS.map((earth) => ({ value: earth, label: p(`earths.${earth}`) }))}
      />
      <ToggleGroup
        label={p("wave")}
        labelPlacement="above"
        size="sm"
        disabled={asked.earth === "sketch"}
        value={asked.wave}
        onChange={(wave) => onAsked({ ...asked, wave })}
        options={WAVES.map((wave) => ({ value: wave, label: p(`waves.${wave}`) }))}
      />
      <p className="text-sm text-muted">{p(`notes.${asked.earth}`)}</p>
    </div>
  );
}

/** The clock and the station, what the station hears, and the figures. */
function Controls({
  asked,
  onAsked,
  clock,
  status,
  f,
}: {
  asked: Listening;
  onAsked: (next: Listening) => void;
  clock: { seconds: number; end: number; set: (seconds: number) => void };
  status: string;
  f: CoreFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.core.play.${key}`);
  return (
    <>
      <SliderField
        label={p("station")}
        unit="°"
        value={asked.station_deg}
        min={LEAST_DEG}
        max={MOST_DEG}
        step={1}
        digits={0}
        marks={[90, 120, 180]}
        hint={p("station_hint")}
        onChange={(v) => onAsked({ ...asked, station_deg: clamp(v, LEAST_DEG, MOST_DEG) })}
      />
      <SliderField
        label={p("clock")}
        unit="min"
        value={clock.seconds / 60}
        min={0}
        max={clock.end / 60}
        step={0.1}
        digits={1}
        hint={p("clock_hint")}
        onChange={(v) => clock.set(clamp(v * 60, 0, clock.end))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

/** What one setting gives: the figures, the station's first wave, and when the last wave of all is up. */
function useWaves(asked: Listening) {
  return useMemo(() => {
    const globe = globeOf(asked.earth, asked.wave);
    const last = Math.max(...branches(globe).flatMap((run) => run.map((up) => up.t_s)));
    // Tenths of a minute, the clock slider's step, so that it reaches the end.
    const end = Math.ceil((last + AFTER_S) / 6) * 6;
    return { f: figures(asked), first: arrivals(globe, asked.station_deg).at(0), end };
  }, [asked]);
}

function CorePlay({
  asked,
  onAsked,
  preview = false,
  paused = false,
}: { asked: Listening; onAsked?: (next: Listening) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(preview ? PREVIEW_FROM_S : 0);
  const { f, first, end } = useWaves(asked);
  // Another earth may be through sooner: the clock stands at its end then.
  const seconds = Math.min(clock, end);
  const done = seconds >= end;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((s) => (s + PREVIEW_SPEED * dt) % (end + 2 * PREVIEW_SPEED));
      return;
    }
    const next = Math.min(seconds + SPEED * dt, end);
    setClock(next);
    if (next >= end) setRunning(false);
  });

  /** Another earth or wave: from the quake on, or, with every wave up already, all of its waves at once. */
  const choose = (next: Listening) => {
    onAsked?.(next);
    if (next.earth === asked.earth && next.wave === asked.wave) return;
    setClock(done ? Infinity : 0);
  };
  // A check case's "Set it up": its earth, wave and station, every wave up.
  useCheckSetting("core", (setting) => {
    if (preview || !onAsked) return false;
    onAsked({
      earth: EARTHS.find((earth) => earth === setting.earth) ?? asked.earth,
      wave: WAVES.find((wave) => wave === setting.wave) ?? asked.wave,
      station_deg: settingNumber(setting, "station_deg", asked.station_deg),
    });
    setRunning(false);
    setClock(Infinity);
    return true;
  });

  if (preview || !onAsked) return <EarthView asked={asked} seconds={seconds} done={done} />;

  const p = (key: string) => t(`experiments.core.play.${key}`);
  const say: Say = (key, o) => t(`experiments.core.play.status.${key}`, o);
  /** Shakes again once every wave is up. */
  const go = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={seconds > 0 && !done} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button
            size="sm"
            disabled={done}
            onClick={() => {
              setRunning(false);
              setClock(Infinity);
            }}
          >
            {p("all")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <Choices asked={asked} onAsked={choose} />
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <EarthView
              asked={asked}
              seconds={seconds}
              done={done}
              onStation={(deg) => choose({ ...asked, station_deg: deg })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TimesChart asked={asked} seconds={seconds} end={end} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.core.times.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls
            asked={asked}
            onAsked={choose}
            clock={{
              seconds,
              end,
              set: (s) => {
                setRunning(false);
                setClock(s);
              },
            }}
            status={statusOf(say, { asked, f, first, seconds, end }, locale)}
            f={f}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
