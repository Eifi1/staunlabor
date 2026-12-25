/**
 * The reader's own look on the page "One flash, two beeps": one showing of the kind he has set, or a run of sixteen
 * whose kinds he does not know, "one" or "two" after each, and at the end his answers beside the model's.
 *
 * Apart from `soundflash-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Nothing flashes and
 * nothing sounds before the reader asks for it; Stop ends a showing or the run at any moment; the answers stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { SoundSwitch } from "./play-controls";
import { DELAY_MAX_MS, figures, type Trial } from "./simulate/soundflash";
import { useShow } from "./soundflash-show";
import { useBeeps } from "./soundflash-sound";
import { CountView, StageView, type Count } from "./soundflash-views";
import { SIDE } from "./stage";

/** The run's four kinds, each so many times, in a drawn order; light and sound begin together. */
const KINDS = [
  { flashes: 1, beeps: 1 },
  { flashes: 1, beeps: 2 },
  { flashes: 2, beeps: 1 },
  { flashes: 2, beeps: 2 },
] as const;
type Kind = (typeof KINDS)[number];
const EACH = 4;
const ALL = KINDS.length * EACH;

export const kindKey = (kind: { flashes: number; beeps: number }) => `k${kind.flashes}${kind.beeps}`;

/** A run: its kinds in their order, the answers so far, and whether one is awaited. */
interface Run {
  kinds: readonly Kind[];
  answers: readonly number[];
  asked: boolean;
}

/** The sixteen in a random order (Fisher and Yates). */
function shuffled(): Kind[] {
  const kinds = KINDS.flatMap((kind) => Array.from({ length: EACH }, (): Kind => kind));
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds;
}

/** How often "two" was answered to a kind. */
const twosOf = (run: Run, kind: Kind) => run.kinds.filter((k, i) => k === kind && run.answers[i] === 2).length;

/** The run and its showings. */
function useRun(sound: boolean) {
  const { available, beep, hush } = useBeeps(sound);
  const { on: showing, disc, show, stop } = useShow(beep, hush);
  const [run, setRun] = useState<Run | null>(null);
  const done = run !== null && run.answers.length === ALL;

  const next = (now: Run) => {
    setRun({ ...now, asked: false });
    const shown = { ...now.kinds[now.answers.length], delay_ms: 0 };
    show(shown, () => setRun((r) => r && { ...r, asked: true }));
  };
  const answer = (count: number) => {
    if (!run?.asked) return;
    const then = { ...run, answers: [...run.answers, count], asked: false };
    if (then.answers.length < ALL) next(then);
    else setRun(then);
  };
  return {
    available,
    disc,
    run,
    done,
    running: run !== null && !done,
    showing,
    start: () => next({ kinds: shuffled(), answers: [], asked: false }),
    answer,
    once: (trial: Trial) => {
      setRun(null);
      show(trial, () => undefined);
    },
    stop: () => {
      stop();
      setRun(null);
    },
  };
}

/** What the reader is told: how to begin, what to look at, what to answer, or what came out. */
function useStatus(run: Run | null, done: boolean, showing: boolean, sound: boolean): string {
  const { t } = useTranslation();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.soundflash.run.status.${key}`, values);
  if (run && done) {
    return s("done", { all: String(EACH), two: String(twosOf(run, KINDS[1])), one: String(twosOf(run, KINDS[0])) });
  }
  if (run) return s(run.asked ? "ask" : "look", { n: String(run.answers.length + 1), all: String(ALL) });
  if (showing) return s("once");
  return s(sound ? "ready" : "silent");
}

/** The two answers. Not `disabled` while a showing is on: a button that greys and comes back loses the focus. */
function Answers({ asked, onAnswer }: { asked: boolean; onAnswer: (count: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soundflash.run.${key}`);
  return (
    <div role="group" aria-label={p("answers")} className="grid grid-cols-2 gap-2">
      {[1, 2].map((count) => (
        <Button key={count} variant="secondary" aria-disabled={!asked} onClick={() => onAnswer(count)}>
          {p(count === 1 ? "saw_one" : "saw_two")}
        </Button>
      ))}
    </div>
  );
}

/** How many flashes and beeps the next showing has. */
function KindControls({ trial, onTrial }: { trial: Trial; onTrial: (next: Partial<Trial>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soundflash.run.${key}`);
  const choices = [
    { key: "flashes", counts: [1, 2] },
    { key: "beeps", counts: [0, 1, 2] },
  ] as const;
  return (
    <div className="flex flex-wrap gap-4">
      {choices.map(({ key, counts }) => (
        <ToggleGroup
          key={key}
          label={p(key)}
          labelPlacement="above"
          size="sm"
          value={String(trial[key])}
          onChange={(v: string) => onTrial({ [key]: Number(v) })}
          options={counts.map((count) => ({ value: String(count), label: String(count) }))}
        />
      ))}
    </div>
  );
}

/** The card with the dark field: one showing, or the run. The page keeps the kind, since the model shows it too. */
export function SoundflashRun({ trial, onTrial }: { trial: Trial; onTrial: (next: Partial<Trial>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.soundflash.run.${key}`);
  const [sound, setSound] = useState(false);
  const { available, disc, run, done, running, showing, start, answer, once, stop } = useRun(sound);
  const status = useStatus(run, done, showing, sound);
  const { eye, ear, common } = trial;
  const counts = useMemo((): Count[] | null => {
    if (!run || !done) return null;
    return KINDS.map((kind) => ({
      key: kindKey(kind),
      yours: twosOf(run, kind),
      of: EACH,
      model: figures({ ...kind, delay_ms: 0, eye, ear, common }).two,
    }));
  }, [run, done, eye, ear, common]);

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        running || showing ? (
          <Button size="sm" variant="secondary" onClick={stop}>
            {p("stop")}
          </Button>
        ) : (
          <>
            <Button size="sm" onClick={() => once(trial)}>
              {p("once")}
            </Button>
            <Button size="sm" variant="secondary" disabled={!sound} onClick={start}>
              {p("start")}
            </Button>
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {running ? (
            <Answers asked={run?.asked ?? false} onAnswer={answer} />
          ) : (
            <KindControls trial={trial} onTrial={onTrial} />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <StageView disc={disc} shown={running ? null : trial} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {counts && (
            <figure className="space-y-1">
              <CountView counts={counts} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.soundflash.counts.caption")}
              </figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {!running && (
            <>
              <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
              <SliderField
                label={p("delay_ms")}
                unit="ms"
                value={trial.delay_ms}
                min={0}
                max={DELAY_MAX_MS}
                step={10}
                digits={0}
                marks={[150]}
                hint={p("delay_ms_hint")}
                onChange={(v) => onTrial({ delay_ms: Math.min(DELAY_MAX_MS, Math.max(0, v)) })}
              />
            </>
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
