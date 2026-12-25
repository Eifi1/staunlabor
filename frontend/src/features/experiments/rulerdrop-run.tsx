/**
 * The visitor's card on the page "Catch the ruler": the stick, the one button that begins a try and catches, and what the
 * five tries come to.
 *
 * Apart from `rulerdrop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11); the clock and the run's rules
 * are `rulerdrop-catch.ts`'s, the drawing `rulerdrop-views.tsx`'s.
 */

import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { RestartButton } from "./play-controls";
import type { Catching, Run } from "./rulerdrop-catch";
import { StickView } from "./rulerdrop-views";
import { TRIES, fallenMm, type Outcome } from "./simulate/rulerdrop";
import { SIDE } from "./stage";

/** Whether the next press is to catch the stick, and not to begin a try. */
const catching = (run: Run) => run.phase === "wait" || run.phase === "fall" || run.phase === "rest";

/** What the reader is told: how to begin, to watch, what became of the press, or what the five tries come to. */
function useStatus(run: Run, found: Outcome | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.rulerdrop.run.status.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (found) {
    if (found.middle_ms === null || found.middle_mm === null) return s("mostly_through");
    return s("done", { ms: n(found.middle_ms), cm: n(found.middle_mm / 10, 1) });
  }
  if (run.phase === "idle") return s("idle");
  if (run.phase === "wait" || run.phase === "fall") return s("watch");
  if (run.last === "early") return s("early");
  const time = run.times[run.times.length - 1];
  if (time === null || time === undefined) return s("through");
  return s("caught", { ms: n(time), cm: n(fallenMm(time) / 10, 1) });
}

/** One big button: it begins a try with a click and catches as the finger comes down. */
function CatchButton({ run, begin, grab }: Pick<Catching, "run" | "begin" | "grab">) {
  const { t } = useTranslation();
  // A press that caught ends in a click as the finger lifts, however late: that one must not begin the next try.
  const caughtByThisPress = useRef(false);
  const live = catching(run);
  const label = live ? "grab" : run.phase === "idle" ? "ready" : run.phase === "done" ? "again" : "next";
  return (
    <Button
      variant={live ? "default" : "secondary"}
      className="h-16 w-full touch-manipulation text-lg select-none"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        caughtByThisPress.current = live;
        if (live) grab();
      }}
      onClick={(event) => {
        // A click without a pointer has no detail: Enter, Space or a screen reader's press.
        const same = event.detail > 0 && caughtByThisPress.current;
        caughtByThisPress.current = false;
        if (same) return;
        if (live) grab();
        else begin();
      }}
    >
      {t(`experiments.rulerdrop.run.${label}`)}
    </Button>
  );
}

/** The middle time, the quickest, the ones that got away and the presses that came too early. */
function FoundFigures({ found, early }: { found: Outcome; early: number }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.rulerdrop.run.${key}`, values);
  return (
    <Figures
      tiles={[
        { key: "middle", label: p("middle_tile"), value: found.middle_ms, digits: 0, unit: "ms" },
        { key: "best", label: p("best_tile"), value: found.best_ms, digits: 0, unit: "ms" },
        {
          key: "through",
          label: p("through_tile"),
          value: found.through,
          digits: 0,
          unit: "",
          note: p("of", { all: String(TRIES) }),
        },
        { key: "early", label: p("early_tile"), value: early, digits: 0, unit: "", note: p("early_note") },
      ]}
    />
  );
}

/** The card with the visitor's five tries. */
export function RulerRun({ catching: state }: { catching: Catching }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rulerdrop.run.${key}`);
  const { run, falling, found, begin, grab, reset } = state;
  const status = useStatus(run, found);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton disabled={run.phase === "idle"} onClick={reset} />}
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <CatchButton run={run} begin={begin} grab={grab} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <StickView times={run.times} falling={falling} last={run.last} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {found && <FoundFigures found={found} early={run.early} />}
        </div>
      </div>
    </WidgetCard>
  );
}
