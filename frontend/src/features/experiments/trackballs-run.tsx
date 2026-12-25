/**
 * The visitor's own run on the page "How many balls can one follow?": some balls are marked, all move alike, and
 * he names those that were marked; then how many were right, and how many he can have followed if he guessed
 * the others.
 *
 * Apart from `trackballs-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). What he names stays
 * in the page's memory: nothing is stored and nothing is sent, and the page says so. The balls move only once he
 * starts them, and Stop ends the run at any moment.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  FEWEST_OTHERS,
  MOST_BALLS,
  MOST_TARGETS,
  MOVING_MS,
  STEP_MS,
  followed,
  tracks,
  type Setup,
} from "./simulate/trackballs";
import { SIDE } from "./stage";
import { FieldView } from "./trackballs-views";

/** The sliders' ends, the engine's own or within them. */
const SPEED = { lowest: 0.5, highest: 12 } as const;
/** How long the balls to be followed are marked before all move, ms. */
const SHOWN_MS = 2500;
/** The seed of the field that stands there before the first run. */
export const FIRST_SEED = 1988;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** One finished run: its setting and how many were right. */
export interface Run {
  balls: number;
  targets: number;
  speed: number;
  right: number;
}

/** What a run is of: another number of balls or another speed makes it another, the model's look does not. */
const nameOf = (s: Setup) => [s.balls, s.targets, s.speed].join();

interface State {
  /** Which setting the run is of: with another one it is over. */
  of: string;
  seed: number;
  phase: "idle" | "shown" | "moving" | "picking" | "done";
  /** The time in the phase, ms. */
  ms: number;
  picked: readonly number[];
}

/** The run `dt` seconds on: the marks go after a while, the balls stop after a while. */
function stepped(run: State, dt: number): State {
  const ms = run.ms + dt * 1000;
  if (run.phase === "shown") return ms < SHOWN_MS ? { ...run, ms } : { ...run, phase: "moving", ms: 0 };
  if (run.phase === "moving") return ms < MOVING_MS ? { ...run, ms } : { ...run, phase: "picking", ms: MOVING_MS };
  return run;
}

/** A ball named, or no longer; never more than there are to be followed. */
function toggled(picked: readonly number[], ball: number, most: number): readonly number[] {
  if (picked.includes(ball)) return picked.filter((k) => k !== ball);
  return picked.length < most ? [...picked, ball] : picked;
}

/** How many balls there are, how many to follow, how fast they go. Two at least are not to be followed. */
function RunControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trackballs.run.${key}`);
  return (
    <>
      <SliderField
        label={p("targets")}
        unit=""
        value={setup.targets}
        min={1}
        max={MOST_TARGETS}
        step={1}
        digits={0}
        marks={[4]}
        onChange={(v) => {
          const targets = Math.round(clamp(v, 1, MOST_TARGETS));
          onSetup({ ...setup, targets, balls: Math.max(setup.balls, targets + FEWEST_OTHERS) });
        }}
      />
      <SliderField
        label={p("speed")}
        unit="Ø/s"
        value={setup.speed}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.5}
        digits={1}
        marks={[4]}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ ...setup, speed: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
      <SliderField
        label={p("balls")}
        unit=""
        value={setup.balls}
        min={1 + FEWEST_OTHERS}
        max={MOST_BALLS}
        step={1}
        digits={0}
        marks={[10]}
        hint={p("balls_hint")}
        onChange={(v) => {
          const balls = Math.round(clamp(v, 1 + FEWEST_OTHERS, MOST_BALLS));
          onSetup({ ...setup, balls, targets: Math.min(setup.targets, balls - FEWEST_OTHERS) });
        }}
      />
    </>
  );
}

/** What the reader is told in every phase, and at the end what it came to. */
function useStatus(run: State, setup: Setup, right: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.trackballs.run.status.${key}`, values);
  const n = String(setup.targets);
  if (run.phase === "picking") return s("picking", { n, picked: String(run.picked.length) });
  if (run.phase !== "done") return s(run.phase, { n });
  if (right === setup.targets) return s("all", { n });
  const k = followed(setup.balls, setup.targets, right);
  return s(k > 0 ? "some" : "chance", { n, right: String(right), k: formatNumber(k, 1, locale) });
}

/** The card with the visitor's run. `onDone` gives the finished run and its field's seed. */
export function TrackballsRun({
  setup,
  runs,
  onSetup,
  onDone,
}: {
  setup: Setup;
  runs: readonly Run[];
  onSetup: (next: Setup) => void;
  onDone: (run: Run, seed: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trackballs.run.${key}`);
  const of = nameOf(setup);
  const [kept, setRun] = useState<State>({ of, seed: FIRST_SEED, phase: "idle", ms: 0, picked: [] });
  const run: State = kept.of === of ? kept : { of, seed: kept.seed, phase: "idle", ms: 0, picked: [] };
  const { phase, seed, picked } = run;
  useFrameLoop(phase === "shown" || phase === "moving", (dt) => setRun(stepped(run, dt)));

  const track = useMemo(() => tracks(setup, seed), [setup, seed]);
  const step = phase === "moving" || phase === "picking" || phase === "done" ? Math.floor(run.ms / STEP_MS) : 0;
  const right = picked.filter((ball) => ball < setup.targets).length;
  const status = useStatus(run, setup, right);
  const seen = phase !== "moving" && phase !== "picking";
  const on = phase === "shown" || phase === "moving" || phase === "picking";

  const start = () => setRun({ of, seed: seed + 1, phase: "shown", ms: 0, picked: [] });
  const finish = () => {
    setRun({ ...run, phase: "done" });
    onDone({ balls: setup.balls, targets: setup.targets, speed: setup.speed, right }, seed);
  };
  const same = runs.filter((r) => r.balls === setup.balls && r.targets === setup.targets && r.speed === setup.speed);
  const mean = (value: (r: Run) => number) =>
    same.length > 0 ? same.reduce((sum, r) => sum + value(r), 0) / same.length : null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {phase === "picking" && (
            <Button size="sm" disabled={picked.length < setup.targets} onClick={finish}>
              {p("solve")}
            </Button>
          )}
          <Button
            size="sm"
            variant={on ? "secondary" : "default"}
            onClick={on ? () => setRun({ ...run, phase: "idle", ms: 0, picked: [] }) : start}
          >
            {p(on ? "stop" : "start")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FieldView
              balls={track[step]}
              marked={seen ? setup.targets : 0}
              ringed={picked}
              onPick={
                phase === "picking"
                  ? (ball) => setRun({ ...run, picked: toggled(picked, ball, setup.targets) })
                  : undefined
              }
            />
            <figcaption className="text-center text-caption text-muted">
              {p(phase === "done" ? "caption_done" : "caption")}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <RunControls setup={setup} onSetup={onSetup} />
          <Figures
            tiles={[
              { key: "right", label: p("right_tile"), value: mean((r) => r.right), digits: 1 },
              {
                key: "followed",
                label: p("followed_tile"),
                value: mean((r) => followed(r.balls, r.targets, r.right)),
                digits: 1,
              },
              { key: "runs", label: p("runs_tile"), value: same.length, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
