/**
 * The visitor's own minute on the page "The cube that flips by itself": he looks at the twelve lines and presses at
 * every flip; at the end how often, and his waits as bars.
 *
 * Apart from `neckercube-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The presses stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so. The drawing never changes, so nothing
 * moves or flashes; Stop ends the minute at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CubeView, WaitsView } from "./neckercube-views";
import { FEWEST, LOOK_S, PEOPLE, read, waits, type Reading } from "./simulate/neckercube";
import { SIDE } from "./stage";

/** What the visitor is asked to do, as the twelve people of the study were. */
type Task = keyof typeof PEOPLE;
const TASKS: readonly Task[] = ["look", "hold", "hurry"];
/** How long the key stays after the minute, s: the finger is still on it, and its click must not land on what follows. */
const CLOSING_S = 0.6;

interface Minute {
  phase: "idle" | "on" | "closing" | "done";
  /** Since the start, s. */
  into_s: number;
  /** When the visitor pressed, s, each later than the one before. */
  presses: number[];
}

const IDLE: Minute = { phase: "idle", into_s: 0, presses: [] };

function stepped(minute: Minute, into_s: number): Minute {
  if (into_s >= LOOK_S + CLOSING_S) return { ...minute, phase: "done", into_s: LOOK_S };
  return { ...minute, phase: into_s >= LOOK_S ? "closing" : "on", into_s };
}

/** The minute's clock and its presses. */
function useMinute() {
  const [minute, setMinute] = useState<Minute>(IDLE);
  /** The start on the browser's clock, ms. */
  const zero = useRef<number | null>(null);
  const on = minute.phase === "on" || minute.phase === "closing";

  useFrameLoop(on, (_dt, now) => {
    zero.current ??= now;
    const into = (now - zero.current) / 1000;
    setMinute((m) => (m.phase === "on" || m.phase === "closing" ? stepped(m, into) : m));
  });

  const press = useCallback(() => {
    if (zero.current === null) return;
    const at = (performance.now() - zero.current) / 1000;
    setMinute((m) => {
      const last = m.presses.at(-1) ?? 0;
      return m.phase === "on" && at < LOOK_S && at > last ? { ...m, presses: [...m.presses, at] } : m;
    });
  }, []);

  // Space and Enter press wherever the focus is, but on another button they still press that button.
  useEffect(() => {
    if (!on) return;
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (button && !button.hasAttribute("data-pad")) return;
      event.preventDefault();
      if (!event.repeat) press();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [on, press]);

  const reset = useCallback((phase: "idle" | "on") => {
    zero.current = null;
    setMinute({ ...IDLE, phase });
  }, []);

  return { minute, on, press, start: () => reset("on"), stop: () => reset("idle") };
}

/** What the reader is told: how to begin, that the minute runs, or what it found. */
function useStatus({ phase, presses }: Minute, reading: Reading | null, task: Task): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.neckercube.run.status.${key}`, values);
  if (phase !== "done" || !reading) return s(phase === "idle" ? "idle" : `on_${task}`);
  const values = { n: String(presses.length), people: formatNumber(PEOPLE[task], 1, locale) };
  if (presses.length === 0) return s("none", values);
  if (reading.mean_s === null) return s("few", { ...values, needed: String(FEWEST + 1) });
  return s("found", { ...values, mean: formatNumber(reading.mean_s, 1, locale) });
}

/** The key to press at every flip. A press counts as the finger comes down. */
function Pad({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      className="h-24 w-full touch-manipulation text-lg select-none"
      data-pad=""
      onPointerDown={(event) => {
        if (event.button === 0) onPress();
      }}
    >
      {t("experiments.neckercube.run.pad")}
    </Button>
  );
}

/** The visitor's waits, once there are enough of them: the bars and what they say. */
function Found({ row, reading }: { row: readonly number[]; reading: Reading }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neckercube.play.${key}`);
  return (
    <>
      <figure className="space-y-1">
        <WaitsView waits={row} reading={reading} label={t("experiments.neckercube.view_yours")} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.neckercube.run.waits_caption")}
        </figcaption>
      </figure>
      <Figures
        tiles={[
          { key: "mean", label: p("mean_tile"), value: reading.mean_s, digits: 1, unit: "s" },
          { key: "scatter", label: p("scatter_tile"), value: reading.scatter_s, digits: 1, unit: "s" },
          { key: "shape", label: p("shape_tile"), value: reading.shape, digits: 1, note: p("shape_note") },
        ]}
      />
    </>
  );
}

/** The card with the visitor's minute. */
export function NeckercubeRun() {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.neckercube.run.${key}`, values);
  const [task, setTask] = useState<Task>("look");
  const { minute, on, press, start, stop } = useMinute();
  const { phase, presses, into_s } = minute;
  const row = useMemo(() => (phase === "done" ? waits(presses) : []), [phase, presses]);
  const reading = useMemo(() => (phase === "done" ? read(row) : null), [phase, row]);
  const status = useStatus(minute, reading, task);
  const left = Math.ceil(Math.max(0, LOOK_S - into_s));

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
            <Pad onPress={press} />
          ) : (
            <ToggleGroup
              label={p("task")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={task}
              onChange={(v: Task) => {
                setTask(v);
                stop();
              }}
              options={TASKS.map((key) => ({ value: key, label: p(`task_${key}`) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CubeView progress={on ? p("left", { s: formatNumber(left, 0, locale) }) : ""} />
            {/* While the minute runs, only the key stands under the drawing. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
          {reading && reading.mean_s !== null && <Found row={row} reading={reading} />}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
