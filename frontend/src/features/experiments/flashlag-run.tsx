/**
 * The reader's own run on the page of the flash that lags: passes of the bar one by one, "the flash was left" or
 * "right" after each, the next flash put further ahead or back by the answer, and at the end how far the bar seemed
 * ahead.
 *
 * Apart from `flashlag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Nothing moves or flashes
 * until the reader starts it, whatever his browser says of motion; Stop is always there; a pass holds one flash and a
 * second goes by before it, however fast one answers. The answers stay in the page's state: nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Cpu, Repeat } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { SceneView, StairChart } from "./flashlag-views";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import {
  AFTERS,
  AFTER_MS,
  CHANGES_MS,
  FLASH_MS,
  LEAD_IN_MS,
  RUN_SCATTER_MS,
  SPEEDS,
  answers,
  course,
  figures,
  offMiddlePct,
  wayMs,
  type After,
  type Course,
  type Pass,
} from "./simulate/flashlag";
import { SIDE } from "./stage";

/** What a run found, and whether the reader or the model answered. */
export interface Found {
  found_ms: number;
  by: "you" | "model";
}

/** A run: the answers so far and the pass under way. */
export interface Run {
  /** A pass goes by, its answer is awaited, or neither: not begun, stopped, or at its end. */
  phase: "rest" | "pass" | "ask";
  by: "you" | "model";
  behind: readonly boolean[];
  /** When the pass's first frame came, how far into it this one is, and how late after its due time the flash was
   *  first shown, ms: flash and bar are put where they belong in that very picture. */
  began: number | null;
  into_ms: number;
  slip_ms: number | null;
}
const PASS = { began: null, into_ms: 0, slip_ms: null } as const;
export const NEW_RUN: Run = { phase: "rest", by: "you", behind: [], ...PASS };

/** The run at the frame `now`. */
function stepped(run: Run, now: number): Run {
  if (run.phase !== "pass") return run;
  if (run.began === null) return { ...run, began: now };
  const into_ms = now - run.began;
  if (into_ms > LEAD_IN_MS + AFTER_MS) return { ...run, ...PASS, phase: "ask" };
  const slip_ms = run.slip_ms ?? (into_ms >= LEAD_IN_MS ? into_ms - LEAD_IN_MS : null);
  return { ...run, into_ms, slip_ms };
}

/** To the right in the passes 1, 3, 5 …, to the left in the others. */
const heading = (index: number) => (index % 2 === 0 ? 1 : -1);

/** Where the bar and the flash stand in this picture, percent of its width; null for what is not there. */
function standing(run: Run, pass: Pass, lead_ms: number): { bar: number | null; flash: number | null } {
  // Nothing under way: both level, as they stand when the flash's lead is naught.
  if (run.phase === "rest") return { bar: 50, flash: 50 };
  if (run.phase === "ask" || run.began === null) return { bar: null, flash: null };
  const index = run.behind.length;
  const place = (ms: number) => 50 + offMiddlePct(index) + (heading(index) * pass.speed_pct_s * ms) / 1000;
  const since = run.into_ms - LEAD_IN_MS;
  const slip = run.slip_ms;
  const way = wayMs(pass, slip === null ? since : since - slip);
  return {
    bar: way === null ? null : place(way + (slip ?? 0)),
    flash: slip !== null && since - slip < FLASH_MS ? place(slip + lead_ms) : null,
  };
}

/** What the reader is told: how to begin, what to look at, what to answer, or what came out. */
function useStatus(run: Run, now: Course, pass: Pass): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.flashlag.run.status.${key}`, values);
  if (now.found_ms !== null) {
    const ms = now.found_ms;
    const key = Math.abs(ms) < RUN_SCATTER_MS ? "level" : ms > 0 ? "ahead" : "back";
    const values = {
      ms: formatNumber(Math.abs(ms), 0, locale),
      pct: formatNumber((Math.abs(ms) * pass.speed_pct_s) / 1000, 1, locale),
    };
    return `${s(run.by)} ${s(key, values)}`;
  }
  if (run.phase === "rest") return s(run.behind.length > 0 ? "stopped" : "idle");
  return run.phase === "ask" ? s("ask") : s("look", { n: String(run.behind.length + 1) });
}

/** What the bar does after the flash, how fast it goes, and how long after the flash it stops or turns. */
function PassControls({ pass, onChange }: { pass: Pass; onChange: (next: Partial<Pass>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashlag.run.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="%/s"
        value={pass.speed_pct_s}
        min={SPEEDS[0]}
        max={SPEEDS[1]}
        step={1}
        digits={0}
        marks={[20, 40]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_pct_s: Math.min(SPEEDS[1], Math.max(SPEEDS[0], v)) })}
      />
      <SliderField
        label={p("change")}
        unit="ms"
        value={pass.change_ms}
        min={CHANGES_MS[0]}
        max={CHANGES_MS[1]}
        step={1}
        digits={0}
        marks={[26, 80]}
        disabled={pass.after === "on" || pass.after === "starts"}
        hint={p("change_hint")}
        onChange={(v) => onChange({ change_ms: Math.min(CHANGES_MS[1], Math.max(CHANGES_MS[0], v)) })}
      />
    </>
  );
}

/** The two answers. Not `disabled` while a pass goes by: a button that greys and comes back loses the focus. */
function Answers({ waiting, onAnswer }: { waiting: boolean; onAnswer: (left: boolean) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashlag.run.${key}`);
  return (
    <div role="group" aria-label={p("answers")} className="grid grid-cols-2 gap-2">
      {["left", "right"].map((which) => (
        <Button key={which} variant="secondary" aria-disabled={!waiting} onClick={() => onAnswer(which === "left")}>
          {p(which)}
        </Button>
      ))}
    </div>
  );
}

/** The card with the run. The page keeps the pass, the run and what was found, since the second card shows them too. */
export function FlashlagRun({
  pass,
  run,
  onPass,
  onRun,
  onFound,
}: {
  pass: Pass;
  run: Run;
  onPass: (next: Partial<Pass>) => void;
  onRun: (next: Run | ((run: Run) => Run)) => void;
  onFound: (found: Found) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashlag.run.${key}`);
  const [seed, setSeed] = useState(1);
  useFrameLoop(run.phase === "pass", (_dt, now) => onRun((r) => stepped(r, now)));
  const now = course(run.behind);
  const done = now.found_ms !== null;
  const status = useStatus(run, now, pass);

  const begin = () => onRun({ ...(done ? NEW_RUN : run), ...PASS, phase: "pass" });
  const answer = (left: boolean) => {
    if (run.phase !== "ask") return;
    // To the left of a bar that goes to the right is behind it.
    const behind = [...run.behind, left === (heading(run.behind.length) === 1)];
    const { found_ms } = course(behind);
    onRun({ ...run, ...PASS, behind, phase: found_ms === null ? "pass" : "rest" });
    if (found_ms !== null) onFound({ found_ms, by: "you" });
  };
  const model = () => {
    const behind = answers(figures(pass).expected.averaged, pass.scatter_ms, seed);
    const { found_ms } = course(behind);
    setSeed(seed + 1);
    onRun({ ...NEW_RUN, by: "model", behind });
    if (found_ms !== null) onFound({ found_ms, by: "model" });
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
          {run.phase === "ask" && <IconAction icon={Repeat} variant="secondary" label={p("again")} onClick={begin} />}
          {run.behind.length > 0 && <RestartButton onClick={() => onRun(NEW_RUN)} />}
          {run.phase === "rest" && <IconAction icon={Cpu} variant="secondary" label={p("model")} onClick={model} />}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Answers waiting={run.phase === "ask"} onAnswer={answer} />
          <ToggleGroup
            label={p("after")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pass.after}
            onChange={(v: string) => onPass({ after: v as After })}
            options={AFTERS.map((after) => ({ value: after, label: p(`afters.${after}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView {...standing(run, pass, now.next_ms)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <StairChart behind={run.behind} course={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flashlag.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <p className="text-sm text-muted">{p("safety")}</p>
          <PassControls pass={pass} onChange={onPass} />
        </div>
      </div>
    </WidgetCard>
  );
}
