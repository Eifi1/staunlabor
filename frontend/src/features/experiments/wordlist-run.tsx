/**
 * The visitor's own test on the page about the words of a list: fifteen words, two seconds each, typed back in any order, at once or
 * after half a minute of counting backwards; under it which places came back.
 *
 * Apart from `wordlist-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The answers stay in this component's
 * memory: nothing is stored and nothing is sent, and the page says so. Every list waits for the visitor, before it is shown and while
 * the words are typed, and Stop ends it at any moment. Nothing moves: a word stands and gives way to the next.
 */

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, ToggleGroup } from "@eifi1/ui-kit";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { draw } from "./simulate/stroop";
import { BLANK_S, COUNTING_S, ENDS, LIST, SHOWN_S, drawn, tally, type Tally } from "./simulate/wordlist";
import { SIDE } from "./stage";
import { RunView, type Mode } from "./wordlist-views";

/** The sign before a list, seconds: time to look at the card. */
const LEAD_S = 1;

/** One list. `tick` counts the card's faces while it is shown (the sign, then every word and the empty card after it), and the
 *  seconds gone while one counts. */
interface Run {
  phase: "idle" | "show" | "pause" | "recall" | "told";
  tick: number;
  list: number[];
  /** The number to count backwards from. */
  from: number;
  typed: string[];
  back: boolean[];
}

const IDLE: Run = { phase: "idle", tick: 0, list: [], from: 0, typed: [], back: [] };

/** A word as it is compared: small letters, no accents, nothing but letters. */
const bare = (word: string) =>
  word
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^\p{L}]/gu, "");

/** Whether `typed` is `word`, with or without an article before it. */
const same = (typed: string, word: string) =>
  [typed, typed.split(/[\s'’]+/).pop() ?? ""].some((said) => bare(said) !== "" && bare(said) === bare(word));

/** The run after the card's present face. */
function onward(run: Run, mode: Mode): Run {
  if (run.phase === "show") {
    if (run.tick < 2 * LIST) return { ...run, tick: run.tick + 1 };
    return { ...run, phase: mode === "pause" ? "pause" : "recall", tick: 0 };
  }
  if (run.phase !== "pause") return run;
  return run.tick + 1 < COUNTING_S ? { ...run, tick: run.tick + 1 } : { ...run, phase: "recall", tick: 0 };
}

/** The run's clock: every face of the card sets the timer for the next. */
function useRun(mode: Mode) {
  const [run, setRun] = useState<Run>(IDLE);
  const { phase, tick } = run;
  useEffect(() => {
    if (phase !== "show" && phase !== "pause") return;
    const shown = tick === 0 ? LEAD_S : tick % 2 === 1 ? SHOWN_S - BLANK_S : BLANK_S;
    const over = window.setTimeout(
      () => setRun((r) => (r.phase === phase && r.tick === tick ? onward(r, mode) : r)),
      1000 * (phase === "pause" ? 1 : shown),
    );
    return () => window.clearTimeout(over);
  }, [phase, tick, mode]);
  return [run, setRun] as const;
}

/** What the card shows at this moment, and how large. */
function faceOf(run: Run, words: readonly string[]): { text: string; size: number } {
  const { phase, tick, list, from, typed, back } = run;
  if (phase === "show") {
    if (tick === 0) return { text: "+", size: 40 };
    return { text: tick % 2 === 1 ? (words[list[(tick - 1) / 2]] ?? "") : "", size: 40 };
  }
  if (phase === "pause") return { text: `${from} − 3 − 3 …`, size: 34 };
  if (phase === "recall") return { text: String(typed.length), size: 54 };
  if (phase === "told") return { text: `${back.filter(Boolean).length} / ${LIST}`, size: 48 };
  return { text: `1 … ${LIST}`, size: 40 };
}

/** The field the words are typed into, those typed so far, and the way to the result. */
function Recall({ run, onType, onDone }: { run: Run; onType: (words: string[]) => void; onDone: () => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wordlist.run.${key}`);
  const [text, setText] = useState("");
  const form = useRef<HTMLFormElement>(null);
  // The words fade while one looks for the field.
  useEffect(() => form.current?.querySelector("input")?.focus({ preventScroll: true }), []);
  const add = () => {
    const words = text
      .split(/[,;，、]/)
      .map((word) => word.trim())
      .filter((word) => bare(word) !== "");
    if (words.length > 0) onType(words);
    setText("");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add();
  };
  return (
    <form ref={form} onSubmit={submit} className="space-y-2">
      <Input
        label={p("field")}
        value={text}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant="secondary">
          {p("add")}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            add();
            onDone();
          }}
        >
          {p("done")}
        </Button>
      </div>
      <p className="text-sm break-words">{run.typed.join(" · ")}</p>
    </form>
  );
}

/** The list as it was, every word a button: what the reader misspelt he counts himself. */
function Told({ run, words, onToggle }: { run: Run; words: readonly string[]; onToggle: (place: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wordlist.run.${key}`, values);
  const strange = run.typed.filter((typed) => !run.list.some((word) => same(typed, words[word] ?? "")));
  return (
    <div className="space-y-2">
      <p className="text-sm">{p("list")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-2">
        {run.list.map((word, k) => (
          <Button
            key={word}
            size="sm"
            variant="secondary"
            className="justify-start"
            aria-pressed={run.back[k]}
            onClick={() => onToggle(k)}
          >
            {`${k + 1} ${words[word] ?? ""}${run.back[k] ? " ✓" : ""}`}
          </Button>
        ))}
      </div>
      {strange.length > 0 && <p className="text-sm break-words">{p("strange", { words: strange.join(", ") })}</p>}
    </div>
  );
}

/** How many of the places from `first` to `last` came back. */
const among = (back: readonly boolean[], first: number, last: number) =>
  String(back.slice(first, last).filter(Boolean).length);

/** What the reader is told: how to begin, what to do now, or what came back of this list. */
function useStatus(run: Run): string {
  const { t } = useTranslation();
  const middle = LIST - ENDS;
  return t(`experiments.wordlist.run.status.${run.phase}`, {
    all: String(LIST),
    n: among(run.back, 0, LIST),
    start: among(run.back, 0, ENDS),
    middle: among(run.back, ENDS, middle),
    end: among(run.back, middle, LIST),
    ends: String(ENDS),
    between: String(middle - ENDS),
  });
}

/** What the lists of either kind say so far. */
function Found({ mode, found, lists }: { mode: Mode; found: Tally; lists: number }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wordlist.run.${key}`, values);
  return (
    <Figures
      title={p(`found_${mode}`, { lists: String(lists) })}
      tiles={[
        { key: "start", label: p("start_tile"), value: 100 * found.start, digits: 0, unit: "%" },
        { key: "middle", label: p("middle_tile"), value: 100 * found.middle, digits: 0, unit: "%" },
        { key: "end", label: p("end_tile"), value: 100 * found.end, digits: 0, unit: "%" },
      ]}
    />
  );
}

const NONE: Record<Mode, boolean[][]> = { now: [], pause: [] };

/** The card with the visitor's test. */
export function WordlistRun() {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wordlist.run.${key}`, values);
  const words = t("experiments.wordlist.words").split("|");
  const [mode, setMode] = useState<Mode>("now");
  const [kept, setKept] = useState(NONE);
  // The lists of this visit: drawn at the first start, so that a second visit has others.
  const [lists, setLists] = useState<{ seed: number; next: number } | null>(null);
  const [run, setRun] = useRun(mode);
  const { phase, back } = run;
  const on = phase === "show" || phase === "pause" || phase === "recall";
  // The list just told counts at once, and still while its words are put right.
  const runs = useMemo(
    () => (phase === "told" ? { ...kept, [mode]: [...kept[mode], back] } : kept),
    [phase, kept, mode, back],
  );
  const tallies = useMemo(
    () => ({
      now: runs.now.length > 0 ? tally(runs.now) : null,
      pause: runs.pause.length > 0 ? tally(runs.pause) : null,
    }),
    [runs],
  );
  const status = useStatus(run);

  const start = () => {
    const { seed, next } = lists ?? { seed: Math.floor(Math.random() * 2 ** 31), next: 0 };
    setKept(runs);
    setLists({ seed, next: next + 1 });
    setRun({ ...IDLE, phase: "show", list: drawn(seed, next), from: 500 + Math.floor(400 * draw(seed, 1000 + next)) });
  };
  const change = (next: Mode) => {
    setKept(runs);
    setRun(IDLE);
    setMode(next);
  };
  const done = () =>
    setRun((r) => ({
      ...r,
      phase: "told",
      back: r.list.map((word) => r.typed.some((typed) => same(typed, words[word] ?? ""))),
    }));
  const progress =
    phase === "show"
      ? p("progress", { n: String(Math.max(1, Math.ceil(run.tick / 2))), all: String(LIST) })
      : phase === "pause"
        ? p("left", { s: String(COUNTING_S - run.tick) })
        : phase === "recall"
          ? p("noted")
          : null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        on ? (
          <Button size="sm" variant="secondary" onClick={() => setRun(IDLE)}>
            {p("stop")}
          </Button>
        ) : (
          <Button size="sm" onClick={start}>
            {p(lists === null ? "start" : "next")}
          </Button>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {phase === "recall" ? (
            <Recall
              run={run}
              onType={(typed) => setRun((r) => ({ ...r, typed: [...r.typed, ...typed] }))}
              onDone={done}
            />
          ) : (
            !on && (
              <ToggleGroup
                label={p("mode")}
                labelPlacement="above"
                size="sm"
                value={mode}
                onChange={change}
                options={[
                  { value: "now", label: p("mode_now") },
                  { value: "pause", label: p("mode_pause") },
                ]}
              />
            )
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView face={faceOf(run, words)} progress={progress} tallies={tallies} />
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {phase === "told" && (
            <Told
              run={run}
              words={words}
              onToggle={(place) => setRun((r) => ({ ...r, back: r.back.map((b, k) => (k === place ? !b : b)) }))}
            />
          )}
          {!on && tallies.now && <Found mode="now" found={tallies.now} lists={runs.now.length} />}
          {!on && tallies.pause && <Found mode="pause" found={tallies.pause} lists={runs.pause.length} />}
        </div>
      </div>
    </WidgetCard>
  );
}
