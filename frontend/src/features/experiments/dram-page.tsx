import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { DramRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dram";
import { DramComputed, DramModel, DramTrick } from "./dram-sections";
import { duration, LeakChart, MemoryView } from "./dram-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, INTERVAL_S, TEMPERATURE_C, type DramFigures, type Memory } from "./simulate/dram";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.dram.play.status",
  widest: {
    on_keeps: { time: "00.0" },
  },
};

/** A run goes on for so many holding times of the middle cell, or so many refreshes where those take longer. */
const RUN = { middles: 5, refreshes: 2.5 } as const;
/** On the screen every run takes this long, seconds. */
const SCREEN_S = 12.5;
/** Refreshes that follow each other faster than this on the screen, seconds, are not drawn one by one: nothing flickers. */
const FOLLOWED_S = 1;
/** The preview begins at this share of its run and rests at the end for this one. */
const PREVIEW = { from: 0.1, rest: 0.08 } as const;
/** What two of the buttons change: a refresh far too rare, and a memory cooled as in the measurement. */
const LATE_S = 10;
const COLD_C = -50;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How long a run lasts in the memory's own time, seconds. */
function runS(memory: Memory): number {
  const { middle_s } = figures(memory, 0);
  return Math.max(RUN.middles * middle_s, memory.power ? RUN.refreshes * memory.interval_s : 0);
}

/** Whether the refreshes come slowly enough on the screen to be drawn one by one. */
const followed = (memory: Memory) => (memory.interval_s / runS(memory)) * SCREEN_S >= FOLLOWED_S;

/** The moment drawn: where the refreshes are too quick to follow, always at the same point between two of them. */
function drawnAt(memory: Memory, now: number): number {
  if (!memory.power || followed(memory)) return now;
  return Math.floor(now / memory.interval_s) * memory.interval_s;
}

/**
 * The memory that keeps forgetting (`experiments.dram`): a heart kept as charges in leaking cells, with power refreshed and
 * without it fading, from the browser port (`simulate/dram.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function DramPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dram as DramRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dram"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dram.at.memory")}</p>
          <p>{t("experiments.dram.at.you")}</p>
        </>
      }
      whatHappens={<DramModel />}
      computed={<DramComputed />}
      sweetSpot={<DramTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DramPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The heart fading without power, again and again, for the overview. */
export function DramPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dram as DramRequest | undefined;
  return start ? <DramPlay start={{ ...start, power: false }} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at this moment. */
function statusKind(memory: Memory, shown: DramFigures, now: number): string {
  const { power } = memory;
  if (now === 0) return power ? "start_on" : "start_off";
  if (shown.wrong === shown.full && !power) return "off_gone";
  if (shown.wrong > 0) return power ? "on_lost" : "off_lost";
  if (!power) return "off_fine";
  return shown.keeps ? "on_keeps" : "on_fine";
}

function Status({ memory, shown, now }: { memory: Memory; shown: DramFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <StatusLine room={ROOM}>
      {t(`experiments.dram.play.status.${statusKind(memory, shown, now)}`, {
        time: duration(now, locale),
        full: formatNumber(shown.full, 0, locale),
        wrong: formatNumber(shown.wrong, 0, locale),
        weakest: duration(shown.weakest_s, locale),
        interval: duration(memory.interval_s, locale),
      })}
    </StatusLine>
  );
}

/** The power switch, the three cases to choose from, and the moment of the run. */
function Choices({
  start,
  memory,
  onPlay,
  now,
  onTime,
  onHold,
}: {
  start: Memory;
  memory: Memory;
  onPlay: (next: Memory) => void;
  now: number;
  onTime: (t: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dram.play.${key}`);
  const cases: [string, Memory][] = [
    ["case_standard", start],
    ["case_late", { ...start, interval_s: LATE_S }],
    ["case_cold", { ...start, power: false, temperature_c: COLD_C }],
  ];
  const total = runS(memory);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("power")}
        labelPlacement="above"
        size="sm"
        value={memory.power ? "on" : "off"}
        onChange={(v: string) => onPlay({ ...memory, power: v === "on" })}
        options={[
          { value: "on", label: p("power_on") },
          { value: "off", label: p("power_off") },
        ]}
      />
      <div className="flex flex-wrap gap-2">
        {cases.map(([key, next]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onPlay(next)}>
            {p(key)}
          </Button>
        ))}
      </div>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("time")}
          unit="s"
          value={now}
          min={0}
          max={total}
          step={total / 200}
          digits={1}
          hint={p("time_hint")}
          onChange={(v) => onTime(clamp(v, [0, total]))}
        />
      </div>
    </div>
  );
}

function Sliders({ memory, onChange }: { memory: Memory; onChange: (next: Memory) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dram.play.${key}`);
  return (
    <>
      <SliderField
        label={p("interval")}
        unit="s"
        value={memory.interval_s}
        min={INTERVAL_S[0]}
        max={INTERVAL_S[1]}
        step={0.001}
        digits={3}
        log
        marks={[LATE_S]}
        hint={p("interval_hint")}
        onChange={(v) => onChange({ ...memory, interval_s: clamp(v, INTERVAL_S) })}
      />
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={memory.temperature_c}
        min={TEMPERATURE_C[0]}
        max={TEMPERATURE_C[1]}
        step={1}
        digits={0}
        marks={[0, 45]}
        hint={p("temperature_hint")}
        onChange={(v) => onChange({ ...memory, temperature_c: clamp(v, TEMPERATURE_C) })}
      />
    </>
  );
}

function Tiles({ memory, shown }: { memory: Memory; shown: DramFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dram.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "wrong",
          label: p("wrong"),
          value: shown.wrong,
          digits: 0,
          note: p("wrong_note", { full: formatNumber(shown.full, 0, locale) }),
        },
        {
          key: "weakest",
          label: p("weakest"),
          value: shown.weakest_s,
          digits: 1,
          unit: "s",
          note: p("weakest_note", { middle: duration(shown.middle_s, locale) }),
        },
        {
          key: "nudge",
          label: p("nudge"),
          value: shown.nudge_mv,
          digits: 1,
          unit: "mV",
          note: p("nudge_note", { charge: formatNumber(100 * shown.weakest_level, 0, locale) }),
        },
        {
          key: "row",
          label: p("row"),
          value: memory.power ? shown.row_us : null,
          digits: 1,
          unit: "µs",
          note: memory.power ? p("row_note", { busy: formatSig(100 * shown.busy, locale, 2) }) : p("row_off"),
        },
        { key: "tested", label: p("tested"), value: shown.tested_s, digits: 3, unit: "s", note: p("tested_note") },
      ]}
    />
  );
}

function DramPlay({ start, preview = false, paused = false }: { start: Memory } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The visitor cuts the power, so on the page nothing runs until a button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [memory, setMemory] = useState<Memory>(start);
  const total = runS(memory);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from * total : 0);
  const now = Math.min(clock, total);
  const over = now >= total;
  const drawn = drawnAt(memory, now);
  const shown = figures(memory, drawn);

  useFrameLoop(running && (preview || !over), (dt) =>
    setClock((was) => {
      const next = was + (dt / SCREEN_S) * total;
      if (!preview) return Math.min(total, next);
      return next > (1 + PREVIEW.rest) * total ? PREVIEW.from * total : next;
    }),
  );

  const show = (next: Memory, time: number, run: boolean) => {
    setMemory(next);
    setClock(time);
    setRunning(run);
  };

  // A check case's "Set it up": its memory, just written.
  useCheckSetting("dram", (setting) => {
    if (preview) return false;
    const next: Memory = {
      power: setting.power !== "off",
      interval_s: clamp(settingNumber(setting, "interval_s", memory.interval_s), INTERVAL_S),
      temperature_c: clamp(settingNumber(setting, "temperature_c", memory.temperature_c), TEMPERATURE_C),
    };
    show(next, 0, false);
    return true;
  });

  const scene = <MemoryView memory={memory} t={drawn} clock={duration(now, locale, total)} sweep={followed(memory)} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.dram.${key}`, o);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setClock(0);
              setRunning(on);
            }}
            started={now > 0 && !over}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices
            start={start}
            memory={memory}
            onPlay={(next) => show(next, 0, true)}
            now={now}
            onHold={() => setRunning(false)}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("play.caption", { each: duration(total / SCREEN_S, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LeakChart memory={memory} without={total} />
            <figcaption className="text-center text-caption text-muted">
              {p(memory.power ? "chart.caption_on" : "chart.caption_off")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status memory={memory} shown={shown} now={now} />
          <Sliders memory={memory} onChange={(next) => show(next, runS(next), false)} />
          <Tiles memory={memory} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
