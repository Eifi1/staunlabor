/**
 * The reader's own run on the page of the vanishing dots: thirty seconds of looking at the middle, a button held down (or the
 * space bar) while a dot is gone, and what that comes to.
 *
 * Apart from `vanishingdots-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Nothing moves until the reader
 * starts it, and Stop is always there. While it runs, nothing on the page changes but the pattern: a counter or a bar would
 * draw the eye. The results stay in the page's state: nothing is stored or sent.
 */

import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { settingNumber, useCheckSetting } from "./check-setting";
import { RestartButton, RunPauseButton } from "./play-controls";
import {
  DOT_DEG,
  LEAST_S,
  LENGTH_S,
  PATTERNS,
  STEPS,
  TURNS_PER_S,
  WIDE_CM,
  figures,
  read,
  type Pattern,
  type Reading,
  type Setup,
  type Span,
} from "./simulate/vanishingdots";
import { SIDE } from "./stage";
import { SceneView } from "./vanishingdots-views";

/** A run that was long enough to tell something. */
export interface Done {
  setup: Setup;
  length_s: number;
  spans: readonly Span[];
  reading: Reading;
}

interface Run {
  /** Not begun, under way, ended with a result, or stopped too soon for one. */
  phase: "idle" | "on" | "done" | "short";
  elapsed_s: number;
  spans: readonly Span[];
  /** Since when the button is held; null while it is not. */
  since: number | null;
}
const NEW_RUN: Run = { phase: "idle", elapsed_s: 0, spans: [], since: null };

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The run with the button let go. */
function released(run: Run): Run {
  if (run.since === null) return run;
  return { ...run, since: null, spans: [...run.spans, [run.since, run.elapsed_s]] };
}

/** What the reader is told: how to begin, what to do now, or what came out. */
function useStatus(run: Run, last: Done | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.vanishingdots.run.status.${key}`, values);
  if (run.phase !== "done" || !last) return s(run.phase === "done" ? "idle" : run.phase);
  const seconds = formatNumber(last.length_s, 0, locale);
  const { count, share, gone_s } = last.reading;
  if (gone_s === null) return s("none", { seconds });
  return s("done", {
    seconds,
    pct: formatNumber(100 * share, 0, locale),
    times: formatNumber(count, 0, locale),
    gone: formatNumber(gone_s, 1, locale),
  });
}

/** Keeps a space bar still held at a run's end from pressing Start again, until it is let go. */
function swallowSpace(event: KeyboardEvent) {
  if (event.key !== " ") return;
  event.preventDefault();
  event.stopPropagation();
  if (event.type !== "keyup") return;
  window.removeEventListener("keydown", swallowSpace, true);
  window.removeEventListener("keyup", swallowSpace, true);
}

/** The space bar as the button, wherever the focus is: Start keeps it, and pressing there would stop the run. */
function useSpaceBar(on: boolean, hold: (down: boolean) => void) {
  const told = useEffectEvent(hold);
  useEffect(() => {
    if (!on) return;
    let down = false;
    const heard = (event: KeyboardEvent) => {
      if (event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      down = event.type === "keydown";
      if (!event.repeat) told(down);
    };
    const letGo = () => {
      down = false;
      told(false);
    };
    window.addEventListener("keydown", heard, true);
    window.addEventListener("keyup", heard, true);
    window.addEventListener("blur", letGo);
    return () => {
      window.removeEventListener("keydown", heard, true);
      window.removeEventListener("keyup", heard, true);
      window.removeEventListener("blur", letGo);
      if (!down) return;
      window.addEventListener("keydown", swallowSpace, true);
      window.addEventListener("keyup", swallowSpace, true);
    };
  }, [on]);
}

/** What stands before the reader: the pattern, the dots and how he sits. */
function Choices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vanishingdots.run.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("pattern")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pattern}
        onChange={(v: string) => onChange({ pattern: v as Pattern })}
        options={PATTERNS.map((key) => ({ value: key, label: p(`patterns.${key}`) }))}
      />
      <ToggleGroup
        label={p("dots")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.dots)}
        onChange={(v: string) => onChange({ dots: Number(v) })}
        options={["3", "1"].map((key) => ({ value: key, label: p(`dot_counts.${key}`) }))}
      />
      <SliderField
        label={p("step")}
        unit=""
        value={setup.step}
        min={STEPS[0]}
        max={STEPS[1]}
        step={1}
        digits={0}
        hint={p("step_hint")}
        onChange={(v) => onChange({ step: Math.round(clamp(v, STEPS)) })}
      />
      <SliderField
        label={p("size")}
        unit="°"
        value={setup.dot_deg}
        min={DOT_DEG[0]}
        max={DOT_DEG[1]}
        step={0.1}
        digits={1}
        hint={p("size_hint")}
        onChange={(v) => onChange({ dot_deg: clamp(v, DOT_DEG) })}
      />
      <SliderField
        label={p("wide")}
        unit="cm"
        value={setup.wide_cm}
        min={WIDE_CM[0]}
        max={WIDE_CM[1]}
        step={0.5}
        digits={1}
        hint={p("wide_hint")}
        onChange={(v) => onChange({ wide_cm: clamp(v, WIDE_CM) })}
      />
    </>
  );
}

/** The card with the picture and the run. The page keeps the results, since the second card draws them. */
export function VanishingdotsRun({
  setup,
  done,
  onSetup,
  onDone,
}: {
  setup: Setup;
  done: readonly Done[];
  onSetup: (next: Setup) => void;
  onDone: (next: readonly Done[]) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vanishingdots.run.${key}`);
  const [run, setRun] = useState<Run>(NEW_RUN);
  const last = done.at(-1) ?? null;
  const on = run.phase === "on";
  const status = useStatus(run, last);
  const shown = figures(setup);

  /** The run's end, by the clock or by the reader. */
  const end = (at: Run) => {
    const { spans, elapsed_s } = released(at);
    if (elapsed_s < LEAST_S) {
      setRun({ ...NEW_RUN, phase: "short" });
      return;
    }
    onDone([...done, { setup, length_s: elapsed_s, spans, reading: read(spans, elapsed_s) }]);
    setRun({ ...NEW_RUN, phase: "done", elapsed_s });
  };
  useFrameLoop(on, (dt) => {
    if (run.elapsed_s + dt >= LENGTH_S) end({ ...run, elapsed_s: LENGTH_S });
    // The state's own latest, or a press between two frames would be lost.
    else setRun((r) => (r.phase === "on" ? { ...r, elapsed_s: r.elapsed_s + dt } : r));
  });
  const hold = (down: boolean) =>
    setRun((r) => {
      if (r.phase !== "on") return r;
      return down ? { ...r, since: r.since ?? r.elapsed_s } : released(r);
    });
  useSpaceBar(on, hold);

  /** Another picture is another run: the one under way ends without a result, those before it stay. */
  const change = (next: Partial<Setup>) => {
    setRun(NEW_RUN);
    onSetup({ ...setup, ...next });
  };
  // A check case's "Set it up": the pattern, the dots and the picture's width.
  useCheckSetting("vanishingdots", (setting) => {
    change({
      pattern: PATTERNS.find((key) => key === setting.pattern) ?? setup.pattern,
      step: settingNumber(setting, "step", setup.step),
      dots: settingNumber(setting, "dots", setup.dots),
      wide_cm: settingNumber(setting, "wide_cm", setup.wide_cm),
      dot_deg: settingNumber(setting, "dot_deg", setup.dot_deg),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={on}
            onRunningChange={(start) => (start ? setRun({ ...NEW_RUN, phase: "on" }) : end(run))}
            started={false}
            labels={{ start: p("start"), pause: p("stop") }}
          />
          {/* Not `disabled` while nothing runs: a button that greys and comes back loses the focus. */}
          <Button
            size="sm"
            variant="secondary"
            className="touch-none select-none"
            aria-disabled={!on}
            aria-pressed={run.since !== null}
            onPointerDown={(event) => {
              // The hold goes on if the finger slides off the button.
              event.currentTarget.setPointerCapture?.(event.pointerId);
              hold(true);
            }}
            onPointerUp={() => hold(false)}
            onPointerCancel={() => hold(false)}
            onContextMenu={(event) => event.preventDefault()}
          >
            {p(setup.dots === 1 ? "gone_one" : "gone")}
          </Button>
          {done.length > 0 && !on && (
            <RestartButton
              onClick={() => {
                onDone([]);
                setRun(NEW_RUN);
              }}
            />
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} angle_deg={360 * TURNS_PER_S[setup.pattern] * run.elapsed_s} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Choices setup={setup} onChange={change} />
          <Figures
            tiles={[
              { key: "away", label: p("away_tile"), value: shown.away_cm, digits: 0, unit: "cm" },
              { key: "turn", label: p("turn_tile"), value: shown.turn_s, digits: 1, unit: "s" },
              { key: "past", label: p("past_tile"), value: shown.past_deg_s, digits: 1, unit: "°/s" },
            ]}
          />
          <p className="text-sm text-muted">{p("private")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
