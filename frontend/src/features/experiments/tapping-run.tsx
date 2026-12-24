/**
 * The visitor's own run on the page "The beat in the head": sixteen beats with the metronome's flash, and its click
 * if the sound is on, then thirty beats alone; at the end how far he has strayed.
 *
 * Apart from `tapping-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The taps stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so. Nothing flashes before the
 * visitor starts it, never more than two and a half times a second, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useClicks } from "@/shared/lib/use-clicks";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { SoundSwitch } from "./play-controls";
import { ALONE, WITH_CLICK, read, type Place, type Reading, type Tapper } from "./simulate/tapping";
import { SIDE } from "./stage";
import { RunView } from "./tapping-views";

/** The beats one can choose, ms: those of Baer et al.'s study. */
const BEATS_MS = [400, 550, 700, 850] as const;
const START_MS = 700;
/** The rest between Start and the first click, ms. */
const LEAD_IN_MS = 1200;
/** How long the lamp stays lit at a click, ms, and how loud and high the click is. */
const FLASH_MS = 100;
const CLICK = { level: 1, hz: 1000 } as const;
/** A slow tapper is given this much more time alone than the beats would take. */
const PATIENCE = 1.25;
/** How long the pad stays after the last tap, ms: the finger is still on it, and its click must not land on the
 *  choices that take its place. */
const CLOSING_MS = 600;

interface Run {
  phase: "idle" | "on" | "closing" | "done";
  /** The run's clock, ms after the first click. */
  into_ms: number;
  ended_ms: number;
  /** The visitor's taps on that clock. */
  taps: number[];
}

const IDLE: Run = { phase: "idle", into_ms: -LEAD_IN_MS, ended_ms: 0, taps: [] };

/** How many of the taps fell after the last click's beat. */
const aloneIn = (taps: readonly number[], beatMs: number) =>
  taps.filter((tap) => tap >= (WITH_CLICK - 0.5) * beatMs).length;

/** The run `into_ms` after the first click: it closes after the last beat alone, or when the time is up. */
function stepped(run: Run, into_ms: number, beatMs: number): Run {
  if (run.phase === "closing") {
    return into_ms >= run.ended_ms + CLOSING_MS ? { ...run, phase: "done" } : run;
  }
  if (run.phase !== "on") return run;
  const over = aloneIn(run.taps, beatMs) >= ALONE || into_ms > (WITH_CLICK + PATIENCE * ALONE) * beatMs;
  return over ? { ...run, phase: "closing", into_ms, ended_ms: into_ms } : { ...run, into_ms };
}

/** The run's clock, its clicks and its taps. */
function useRun(beatMs: number, click: (level: number, pitchHz: number) => void) {
  const [run, setRun] = useState<Run>(IDLE);
  /** The first click's moment on the browser's clock, and the last beat that sounded. */
  const clock = useRef<{ zero: number | null; heard: number }>({ zero: null, heard: -1 });
  const on = run.phase === "on" || run.phase === "closing";

  useFrameLoop(on, (_dt, now) => {
    const at = clock.current;
    at.zero ??= now + LEAD_IN_MS;
    const into = now - at.zero;
    const beat = Math.floor(into / beatMs);
    if (beat > at.heard && beat < WITH_CLICK) {
      at.heard = beat;
      click(CLICK.level, CLICK.hz);
    }
    setRun((r) => stepped(r, into, beatMs));
  });

  const tap = useCallback(() => {
    const { zero } = clock.current;
    if (zero === null) return;
    const at = performance.now() - zero;
    setRun((r) => (r.phase === "on" ? { ...r, taps: [...r.taps, at] } : r));
  }, []);

  // Space and Enter tap wherever the focus is, but on another button they still press that button.
  useEffect(() => {
    if (!on) return;
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (button && !button.hasAttribute("data-pad")) return;
      event.preventDefault();
      if (!event.repeat) tap();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [on, tap]);

  const reset = useCallback((phase: "idle" | "on") => {
    clock.current = { zero: null, heard: -1 };
    setRun({ ...IDLE, phase });
  }, []);

  return { run, on, tap, start: () => reset("on"), stop: () => reset("idle") };
}

/** The taps as they are drawn: from the visitor's own mean with the click, so that a late screen does not show. */
function drawnFrom({ places, lead_ms }: Reading): Place[] {
  return places.map((place) => ({ ...place, off_ms: place.off_ms - (lead_ms ?? 0) }));
}

/** What the reader is told: how to begin, that a run is on, or what it found. */
function useStatus(run: Run, reading: Reading | null, beatMs: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tapping.run.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (!reading) return s(run.into_ms < (WITH_CLICK - 0.5) * beatMs ? "with_click" : "alone");
  if (reading.pace_ms === null) return s("few");
  if (reading.drift_ms === null) return s("no_click");
  const drift = Math.round(reading.drift_ms);
  return s(drift === 0 ? "even" : drift < 0 ? "ahead" : "behind", {
    beats: String(reading.beats),
    ms: formatNumber(Math.abs(drift), 0, locale),
    share: formatNumber((100 * Math.abs(drift)) / beatMs, 0, locale),
  });
}

/** Where the run is, beside the lamp. */
function useProgress(run: Run, beatMs: number): string {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.tapping.run.${key}`, values);
  if (run.phase === "idle" || run.phase === "done") return "";
  if (run.into_ms < 0) return p("ready");
  const beat = Math.floor(run.into_ms / beatMs) + 1;
  if (beat <= WITH_CLICK) return p("progress_click", { k: String(beat), all: String(WITH_CLICK) });
  return p("progress_alone", { k: String(Math.min(ALONE, aloneIn(run.taps, beatMs))), all: String(ALONE) });
}

/** The visitor's numbers. */
function FoundFigures({ reading, beatMs }: { reading: Reading; beatMs: number }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.tapping.run.${key}`, values);
  const ms = { digits: 0, unit: "ms" };
  return (
    <Figures
      tiles={[
        { key: "lead", label: p("lead_tile"), value: reading.lead_ms, ...ms, note: p("lead_note") },
        { key: "together", label: p("together_tile"), value: reading.together_ms, ...ms },
        {
          key: "pace",
          label: p("pace_tile"),
          value: reading.pace_ms,
          ...ms,
          note: p("pace_note", { ms: String(beatMs) }),
        },
        { key: "interval", label: p("interval_tile"), value: reading.interval_ms, ...ms },
        {
          key: "missed",
          label: p("missed_tile"),
          value: reading.missed,
          digits: 0,
          note: p("double_note", { n: String(reading.double) }),
        },
      ]}
    />
  );
}

/** The pad to tap on. A tap counts as the finger comes down. */
function Pad({ onTap }: { onTap: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      className="h-24 w-full touch-manipulation text-lg select-none"
      data-pad=""
      onPointerDown={(event) => {
        if (event.button === 0) onTap();
      }}
    >
      {t("experiments.tapping.run.pad")}
    </Button>
  );
}

/** The card with the run, over the band of the model of the card below, its tempo kept rightly. */
export function TappingRun({ tapper }: { tapper: Tapper }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tapping.run.${key}`);
  const [beatMs, setBeatMs] = useState<number>(START_MS);
  const [sound, setSound] = useState(false);
  const { available, click } = useClicks(sound);
  const { run, on, tap, start, stop } = useRun(beatMs, click);
  const { phase, taps, into_ms } = run;
  const reading = useMemo(() => (phase === "done" ? read(beatMs, taps) : null), [phase, beatMs, taps]);
  const status = useStatus(run, reading, beatMs);
  const progress = useProgress(run, beatMs);
  const lit = on && into_ms >= 0 && into_ms < WITH_CLICK * beatMs && into_ms % beatMs < FLASH_MS;
  const model = { ...tapper, beat_ms: beatMs, tempo_pct: 0 };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        on ? (
          <Button size="sm" variant="secondary" onClick={stop}>
            {p("stop")}
          </Button>
        ) : (
          <Button size="sm" onClick={start}>
            {p("start")}
          </Button>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {on ? (
            <Pad onTap={tap} />
          ) : (
            <div className="space-y-3">
              <ToggleGroup
                label={p("beat")}
                labelPlacement="above"
                size="sm"
                value={String(beatMs)}
                onChange={(v: string) => {
                  setBeatMs(Number(v));
                  stop();
                }}
                options={BEATS_MS.map((ms) => ({ value: String(ms), label: String(ms) }))}
              />
              <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
            </div>
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView lit={lit} progress={progress} tapper={model} places={reading ? drawnFrom(reading) : []} />
            {/* While a run is on, only the pad stands under the lamp. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {reading && <FoundFigures reading={reading} beatMs={beatMs} />}
        </div>
      </div>
    </WidgetCard>
  );
}
