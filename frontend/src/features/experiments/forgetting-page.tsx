import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ForgettingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/forgetting";
import { ExhibitFrame } from "./exhibit-frame";
import { ForgettingComputed, ForgettingModel, ForgettingTrick } from "./forgetting-sections";
import { CardsView, factsOf, GapChart, SavedChart } from "./forgetting-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { AFTER_H, bestGap, DELAY_D, FACTS, figures, GAP_D, recall, saved, type Plan } from "./simulate/forgetting";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The days from the repeat to the test pass in this many seconds; the preview then rests. */
const RUN_S = 8;
const REST_S = 3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords(part: "play" | "left") {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.forgetting.${part}.${key}`, o),
    n: (value: number) => formatNumber(value, 0, locale),
  };
}

/**
 * How fast one forgets (`experiments.forgetting`): 32 facts repeated once, with a gap before the repeat and without, and how
 * many are left on the test day; beside it what Ebbinghaus saved when he learned again. From the browser port
 * (`simulate/forgetting.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ForgettingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.forgetting as ForgettingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="forgetting"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.forgetting.at.repeat")}</p>
          <p>{t("experiments.forgetting.at.guess")}</p>
        </>
      }
      whatHappens={<ForgettingModel />}
      computed={<ForgettingComputed />}
      sweetSpot={<ForgettingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ForgettingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The days passing after a repeat at the best gap, for the overview. */
export function ForgettingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.forgetting as ForgettingRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Plan } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (RUN_S + REST_S)));
  const plan = { ...start, gap_d: Math.round(bestGap(start.delay_d)) };
  return <CardsView plan={plan} day={Math.min(1, clock / RUN_S) * plan.delay_d} />;
}

/** Both cards' settings, which a check case sets together. */
function ForgettingPlay({ start }: { start: Plan }) {
  const [plan, setPlan] = useState<Plan>(start);
  // How much of the time to the test has passed: all of it at first, so the cards show the test day.
  const [passed, setPassed] = useState(1);
  const { running, setRunning } = useRunning({ initially: false });

  useFrameLoop(running, (dt) => {
    const next = passed + dt / RUN_S;
    setPassed(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its gap and delay, or its time since learning, at the test day.
  useCheckSetting("forgetting", (setting) => {
    const n = (key: keyof Plan) => settingNumber(setting, key, plan[key]);
    setPlan({ gap_d: n("gap_d"), delay_d: n("delay_d"), after_h: n("after_h") });
    setPassed(1);
    setRunning(false);
    return true;
  });

  const change = (next: Partial<Plan>) => setPlan((was) => ({ ...was, ...next }));
  /** Lets the days pass; for a reader who asked for reduced motion the test day is there at once. */
  const run = (on: boolean) => {
    const moves = on && startsRunning();
    if (on && !moves) setPassed(1);
    if (moves && passed >= 1) setPassed(0);
    setRunning(moves);
  };
  return (
    <>
      <RepeatCard
        plan={plan}
        passed={passed}
        onChange={change}
        actions={
          <>
            <RunPauseButton running={running} started={passed > 0 && passed < 1} onRunningChange={run} />
            <RestartButton onClick={() => setPassed(0)} onRunningChange={setRunning} />
          </>
        }
      />
      <LeftCard afterH={plan.after_h} onChange={(after_h) => change({ after_h })} />
    </>
  );
}

/** What the cards show, in words: on the way the day, on the test day also which way a better gap lies. */
function useStatus(plan: Plan, passed: number): string {
  const { p, n } = useWords("play");
  const day = passed * plan.delay_d;
  const { best_d: best, recall_best } = figures(plan);
  const off = plan.gap_d - best;
  const key =
    passed < 1 ? "running" : plan.gap_d === 0 ? "none" : Math.abs(off) <= 0.5 ? "best" : off < 0 ? "early" : "late";
  return p(`status.${key}`, {
    day: n(day),
    known: n(factsOf(recall(plan.gap_d, day))),
    without: n(factsOf(recall(0, day))),
    all: n(FACTS),
    best: n(best),
    most: n(factsOf(recall_best)),
  });
}

/** One repeat: the gap before it and the time after it, the 32 cards, and the share known over the gap. */
function RepeatCard({
  plan,
  passed,
  onChange,
  actions,
}: {
  plan: Plan;
  passed: number;
  onChange: (change: Partial<Plan>) => void;
  actions: ReactNode;
}) {
  const { p } = useWords("play");
  const shown = figures(plan);
  const best = Math.round(shown.best_d);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {actions}
          <Button size="sm" disabled={plan.gap_d === best} onClick={() => onChange({ gap_d: best })}>
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CardsView plan={plan} day={passed * plan.delay_d} />
            <figcaption className="text-center text-caption text-muted">{p("caption_cards")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <GapChart plan={plan} />
            <figcaption className="text-center text-caption text-muted">{p("caption_gap")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {useStatus(plan, passed)}
          </p>
          <SliderField
            label={p("gap")}
            unit="d"
            value={plan.gap_d}
            min={GAP_D[0]}
            max={GAP_D[1]}
            step={1}
            digits={0}
            hint={p("gap_hint")}
            onChange={(v) => onChange({ gap_d: Math.round(clamp(v, GAP_D)) })}
          />
          <SliderField
            label={p("delay")}
            unit="d"
            value={plan.delay_d}
            min={DELAY_D[0]}
            max={DELAY_D[1]}
            step={1}
            digits={0}
            marks={[7, 35, 70, 350]}
            hint={p("delay_hint")}
            onChange={(v) => onChange({ delay_d: Math.round(clamp(v, DELAY_D)) })}
          />
          <Figures
            tiles={[
              { key: "recall", label: p("recall_tile"), value: 100 * shown.recall, digits: 0, unit: "%" },
              { key: "none", label: p("none_tile"), value: 100 * shown.recall_none, digits: 0, unit: "%" },
              { key: "half", label: p("half_tile"), value: shown.half_d, digits: 0, unit: "d" },
              { key: "half_none", label: p("half_none_tile"), value: shown.half_none_d, digits: 0, unit: "d" },
              { key: "overtakes", label: p("overtakes_tile"), value: shown.overtakes_d, digits: 0, unit: "d" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Learned once and left: the time saved on learning again, over the time since. */
function LeftCard({ afterH, onChange }: { afterH: number; onChange: (afterH: number) => void }) {
  const { p } = useWords("left");
  const share = saved(afterH);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <figure className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <SavedChart afterH={afterH} />
          <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
        </figure>
        <div className={SIDE.column}>
          <SliderField
            label={p("after")}
            unit="h"
            value={afterH}
            min={AFTER_H[0]}
            max={AFTER_H[1]}
            step={0.1}
            digits={2}
            log
            marks={[1, 24, 744]}
            hint={p("after_hint")}
            onChange={(v) => onChange(clamp(v, AFTER_H))}
          />
          <Figures
            tiles={[
              { key: "saved", label: p("saved_tile"), value: 100 * share, digits: 0, unit: "%" },
              { key: "lost", label: p("lost_tile"), value: 100 * (1 - share), digits: 0, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
