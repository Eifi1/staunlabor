/**
 * The reader's own run on the page of the dot that runs on: twelve passes of a dot, each going out somewhere; the reader
 * points at the place, and at the end sees how far ahead he pointed, by speed.
 *
 * Apart from `overshootdot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Nothing moves until the
 * reader starts it, whatever his browser says of motion, and Stop is always there. No pass tells its result: whoever
 * hears "too far" aims differently. The answers stay in the page's state: nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Cpu, Repeat } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { SceneView, TriesView, type BySpeed } from "./overshootdot-views";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import {
  AFTER_MS,
  BEFORE_MS,
  RUN_SPEEDS,
  WAY_PCT,
  answers,
  plan,
  shiftPct,
  tally,
  wayMs,
  type Pass,
  type Setup,
} from "./simulate/overshootdot";
import { SIDE } from "./stage";

/** A run: its passes, how far ahead was pointed so far, and the pass under way. */
export interface Run {
  /** A pass goes by, a place is awaited, or neither: not begun, stopped, or at its end. */
  phase: "rest" | "pass" | "ask";
  by: "you" | "model";
  seed: number;
  passes: readonly Pass[];
  shifts: readonly number[];
  /** When the pass's first frame came and how far into it this one is, ms. */
  began: number | null;
  into_ms: number;
  /** Where the dot was last drawn: there it went out, not where the way would have ended between two pictures. */
  gone_pct: number | null;
}
const PASS = { began: null, into_ms: 0, gone_pct: null } as const;
const runOf = (seed: number): Run => ({ phase: "rest", by: "you", seed, passes: plan(seed), shifts: [], ...PASS });
export const NEW_RUN: Run = runOf(1);

const isDone = (run: Run) => run.shifts.length === run.passes.length;

/** A whole run's pointings by speed; none before its end. */
export function bySpeed(run: Run): BySpeed[] {
  if (!isDone(run)) return [];
  return RUN_SPEEDS.map((speed_pct_s) => {
    const shifts = run.shifts.filter((_, i) => run.passes[i].speed_pct_s === speed_pct_s);
    return { speed_pct_s, shifts, ...tally(shifts) };
  });
}

/** Where the dot stands so long into its pass; null before it comes and after it is out. */
function dotAt(pass: Pass, into_ms: number): number | null {
  const since = into_ms - BEFORE_MS;
  if (since < 0 || since >= wayMs(WAY_PCT, pass.speed_pct_s)) return null;
  return pass.end_pct + pass.heading * ((pass.speed_pct_s * since) / 1000 - WAY_PCT);
}

/** The run at the frame `now`. */
function stepped(run: Run, now: number): Run {
  if (run.phase !== "pass") return run;
  if (run.began === null) return { ...run, began: now };
  const pass = run.passes[run.shifts.length];
  const into_ms = now - run.began;
  const gone_pct = dotAt(pass, into_ms) ?? run.gone_pct;
  if (into_ms < BEFORE_MS + wayMs(WAY_PCT, pass.speed_pct_s) + AFTER_MS) return { ...run, into_ms, gone_pct };
  // The browser drew no picture of the dot (another tab was open): the same pass again.
  return gone_pct === null ? { ...run, ...PASS } : { ...run, into_ms, gone_pct, phase: "ask" };
}

/** What the reader is told: how to begin, what to do now, or what came out. */
function useStatus(run: Run): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.overshootdot.run.status.${key}`, values);
  if (isDone(run)) {
    const { mean, band } = tally(run.shifts);
    const key = Math.abs(mean) <= band ? "open" : mean > 0 ? "ahead" : "back";
    const shown = key === "open" ? mean : Math.abs(mean);
    return `${s(run.by)} ${s(key, { pct: formatNumber(shown, 2, locale), band: formatNumber(band, 2, locale) })}`;
  }
  if (run.phase === "rest") return s(run.shifts.length > 0 ? "stopped" : "idle");
  return s(run.phase === "ask" ? "ask" : "look", {
    n: String(run.shifts.length + 1),
    all: String(run.passes.length),
  });
}

/** Pointing without a pointer: a slider for the cross and a button that takes its place. */
function CrossControls({
  cross,
  waiting,
  onCross,
  onTake,
}: {
  cross: number | null;
  waiting: boolean;
  onCross: (pct: number) => void;
  onTake: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.overshootdot.run.${key}`);
  return (
    <div className="space-y-2">
      <SliderField
        label={p("cross")}
        unit="%"
        value={cross ?? 50}
        min={0}
        max={100}
        step={0.5}
        digits={1}
        hint={p("cross_hint")}
        onChange={(v) => onCross(Math.min(100, Math.max(0, v)))}
      />
      {/* Not `disabled` while a dot goes by: a button that greys and comes back loses the focus. */}
      <Button variant="secondary" size="sm" aria-disabled={!waiting || cross === null} onClick={onTake}>
        {p("take")}
      </Button>
    </div>
  );
}

/** The card with the run. The page keeps the run, since the second card's chart shows its means. */
export function OvershootdotRun({
  setup,
  run,
  onRun,
}: {
  setup: Setup;
  run: Run;
  onRun: (next: Run | ((run: Run) => Run)) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.overshootdot.run.${key}`);
  const [cross, setCross] = useState<number | null>(null);
  useFrameLoop(run.phase === "pass", (_dt, now) => onRun((r) => stepped(r, now)));
  const done = isDone(run);
  const means = bySpeed(run);
  const status = useStatus(run);
  const waiting = run.phase === "ask";

  const begin = () => {
    setCross(null);
    onRun({ ...(done ? runOf(run.seed + 1) : run), ...PASS, phase: "pass" });
  };
  const point = (pct: number) => {
    if (!waiting || run.gone_pct === null) return;
    const shifts = [...run.shifts, shiftPct(run.passes[run.shifts.length].heading, run.gone_pct, pct)];
    setCross(null);
    onRun({ ...run, ...PASS, shifts, phase: shifts.length === run.passes.length ? "rest" : "pass" });
  };
  const model = () => {
    const next = runOf(run.seed + 1);
    const pointed = answers(setup, next.passes, next.seed);
    const shifts = next.passes.map((pass, i) => shiftPct(pass.heading, pass.end_pct, pointed[i]));
    onRun({ ...next, by: "model", shifts });
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={run.phase !== "rest"}
            onRunningChange={(on) => (on ? begin() : onRun({ ...run, ...PASS, phase: "rest" }))}
            started={false}
            labels={{ start: p("start"), pause: p("stop") }}
          />
          {waiting && <IconAction icon={Repeat} variant="secondary" label={p("again")} onClick={begin} />}
          {run.shifts.length > 0 && <RestartButton onClick={() => onRun(runOf(run.seed + 1))} />}
          {run.phase === "rest" && <IconAction icon={Cpu} variant="secondary" label={p("model")} onClick={model} />}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView
              dot={run.phase === "pass" ? dotAt(run.passes[run.shifts.length], run.into_ms) : null}
              cross={waiting ? cross : null}
              onPoint={waiting ? point : undefined}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <TriesView means={means} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.overshootdot.tries.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CrossControls
            cross={cross}
            waiting={waiting}
            onCross={setCross}
            onTake={() => {
              if (cross !== null) point(cross);
            }}
          />
          <Figures
            title={p("tiles")}
            tiles={RUN_SPEEDS.map((speed, i) => ({
              key: String(speed),
              label: p(`speeds.${speed}`),
              value: means[i]?.mean ?? null,
              digits: 2,
              unit: "%",
            }))}
          />
          <p className="text-sm text-muted">{p("private")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
