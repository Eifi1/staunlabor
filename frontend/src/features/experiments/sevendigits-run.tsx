/**
 * The visitor's own test on the page "How much fits into the head": digits a second each, singly or in
 * groups of three, typed back on a pad or the keyboard; the next list is longer or shorter, and at the
 * end stands the length where right and wrong took turns.
 *
 * Apart from `sevendigits-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The
 * answers stay in this component's memory: nothing is stored and nothing is sent, and the page says so.
 * Every list waits for the visitor, before it is shown and while it is typed, and Stop ends the run at
 * any moment.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Delete } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { RunView, type Face, type Mode } from "./sevendigits-views";
import {
  BLANK_S,
  DIGIT_S,
  KINDS,
  LISTS,
  TEST_GROUP,
  cut,
  drawn,
  nextLength,
  result,
  type Result,
  type Trial,
} from "./simulate/sevendigits";
import { SIDE } from "./stage";

/** The first run's seed; every list takes the next one. */
const FIRST_SEED = 1956;
/** The sign before a list, seconds: time to look at the card. */
const LEAD_S = 0.8;
/** Less than this between the two ways of showing says nothing after ten lists, digits. */
const TELLING = 1;

/** A run: its lists so far and the one it is at. `tick` counts the card's faces while a list is shown:
 *  the sign, then every piece and the empty card after it. */
interface Run {
  phase: "idle" | "show" | "type" | "told" | "done";
  seed: number;
  tick: number;
  list: number[];
  typed: number[];
  trials: Trial[];
}

const IDLE: Run = { phase: "idle", seed: FIRST_SEED, tick: 0, list: [], typed: [], trials: [] };

const groupOf = (mode: Mode) => (mode === "single" ? 1 : TEST_GROUP);

/** The run with its next list on the card. */
function withList(run: Run): Run {
  const list = drawn(run.seed, nextLength(run.trials), KINDS.digits);
  return { ...run, phase: "show", seed: run.seed + 1, tick: 0, list, typed: [] };
}

/** The run after its list was typed whole and handed in. */
function handedIn(run: Run): Run {
  if (run.phase !== "type" || run.typed.length < run.list.length) return run;
  const right = run.list.every((digit, k) => run.typed[k] === digit);
  return { ...run, phase: "told", trials: [...run.trials, { length: run.list.length, right }] };
}

/** What Enter and the pad's large button do: hand in, or go on. */
function onward(run: Run): Run {
  if (run.phase === "type") return handedIn(run);
  if (run.phase !== "told") return run;
  return run.trials.length === LISTS ? { ...run, phase: "done" } : withList(run);
}

/** The run with `digit` typed, or with `null` the last one taken back. */
function typedOn(run: Run, digit: number | null): Run {
  if (run.phase !== "type") return run;
  if (digit === null) return { ...run, typed: run.typed.slice(0, -1) };
  return run.typed.length < run.list.length ? { ...run, typed: [...run.typed, digit] } : run;
}

/** The run's clock, which changes the card's face while a list is shown, and the keyboard. */
function useRun(mode: Mode) {
  const [run, setRun] = useState<Run>(IDLE);
  const { phase, tick, list } = run;

  useEffect(() => {
    if (phase !== "show") return;
    const pieces = cut(list, groupOf(mode));
    const piece = pieces[(tick - 1) / 2];
    const seconds = tick === 0 ? LEAD_S : piece ? piece.length * DIGIT_S - BLANK_S : BLANK_S;
    const over = window.setTimeout(
      () =>
        setRun((r) => {
          if (r.phase !== "show" || r.tick !== tick) return r;
          return tick === 2 * pieces.length ? { ...r, phase: "type" } : { ...r, tick: tick + 1 };
        }),
      seconds * 1000,
    );
    return () => window.clearTimeout(over);
  }, [phase, tick, list, mode]);

  const type = useCallback((digit: number | null) => setRun((r) => typedOn(r, digit)), []);
  const go = useCallback(() => setRun(onward), []);

  const keyed = phase === "type" || phase === "told";
  useEffect(() => {
    if (!keyed) return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target instanceof HTMLInputElement) return;
      // By the key's place, so that a French keyboard needs no Shift.
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code);
      if (digit) type(Number(digit[1]));
      else if (event.key === "Backspace") type(null);
      else if (event.key === "Enter" && (!target?.closest("button, a") || target.closest("[data-pad]"))) {
        // Else Enter would also press the pad's button last clicked.
        event.preventDefault();
        go();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [keyed, type, go]);

  return { run, setRun, type, go };
}

/** What the card shows at this moment of the run. */
function faceOf(run: Run, mode: Mode): Face {
  const { phase, tick, list, typed } = run;
  if (phase === "type") return { kind: "typed", typed, length: list.length };
  if (phase === "told") return { kind: "told", list, typed };
  if (phase === "show") {
    if (tick === 0) return { kind: "sign", text: "+" };
    const piece = cut(list, groupOf(mode))[(tick - 1) / 2];
    return { kind: "sign", text: piece ? piece.join("") : "" };
  }
  return { kind: "sign", text: mode === "single" ? "7" : "739" };
}

/** The ten digits, taking one back, and handing in; after a list the way on. */
function Pad({ run, onType, onGo }: { run: Run; onType: (digit: number | null) => void; onGo: () => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sevendigits.run.${key}`);
  if (run.phase === "told") {
    return (
      <div data-pad>
        <Button className="h-12 w-full" onClick={onGo}>
          {run.trials.length === LISTS ? p("finish") : p("next")}
        </Button>
      </div>
    );
  }
  const ready = run.phase === "type";
  return (
    <div data-pad role="group" aria-label={p("pad")} className="grid touch-manipulation grid-cols-6 gap-2">
      {[1, 2, 3, 4, 5].map((digit) => (
        <PadKey key={digit} digit={digit} ready={ready} onType={onType} />
      ))}
      <Button
        variant="secondary"
        className="h-12 px-0"
        aria-label={p("back")}
        aria-disabled={!ready}
        onClick={() => onType(null)}
      >
        <Delete aria-hidden className="size-5" />
      </Button>
      {[6, 7, 8, 9, 0].map((digit) => (
        <PadKey key={digit} digit={digit} ready={ready} onType={onType} />
      ))}
      <Button className="h-12 px-0" disabled={!ready || run.typed.length < run.list.length} onClick={onGo}>
        {p("ok")}
      </Button>
    </div>
  );
}

/** One digit's key. Not `disabled` while a list is shown: a pad that greys and comes back flickers. */
function PadKey({ digit, ready, onType }: { digit: number; ready: boolean; onType: (digit: number) => void }) {
  return (
    <Button
      variant="secondary"
      className="h-12 px-0 text-lg select-none"
      aria-disabled={!ready}
      onClick={() => onType(digit)}
    >
      {String(digit)}
    </Button>
  );
}

/** What the reader is told: how to begin, what to do now, or what the run found. */
function useStatus(run: Run, mode: Mode, found: Record<Mode, Result | null>): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.sevendigits.run.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (run.phase === "show") return s("show");
  if (run.phase === "type") return s("type", { n: String(run.list.length) });
  if (run.phase === "told") {
    return s(run.trials[run.trials.length - 1].right ? "right" : "wrong");
  }
  const now = found[mode];
  if (!now || now.span === null) return s(run.trials.every((trial) => trial.right) ? "all_right" : "few");
  const line = s("found", { span: formatNumber(now.span, 1, locale) });
  const [single, grouped] = [found.single?.span ?? null, found.grouped?.span ?? null];
  if (single === null || grouped === null) return `${line} ${s(`other_${mode}`)}`;
  const more = grouped - single;
  if (Math.abs(more) < TELLING) return `${line} ${s("same")}`;
  return `${line} ${s(more > 0 ? "more" : "less", { n: formatNumber(Math.abs(more), 1, locale) })}`;
}

/** Where each way of showing turned between right and wrong. */
function Found({ found }: { found: Record<Mode, Result | null> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.sevendigits.run.${key}`, values);
  const n = (v: number) => formatNumber(v, 1, locale);
  return (
    <Figures
      tiles={(["single", "grouped"] as const).map((mode) => {
        const { span = null, low = null, high = null } = found[mode] ?? {};
        return {
          key: mode,
          label: p(`${mode}_tile`),
          value: span,
          digits: 1,
          note: low !== null && high !== null ? p("spread", { low: n(low), high: n(high) }) : undefined,
        };
      })}
    />
  );
}

/** The card with the visitor's test. */
export function SevendigitsRun() {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.sevendigits.run.${key}`, values);
  const [mode, setMode] = useState<Mode>("single");
  const [kept, setKept] = useState<Record<Mode, Trial[]>>({ single: [], grouped: [] });
  const { run, setRun, type, go } = useRun(mode);
  const { phase, trials, list } = run;
  const on = phase !== "idle" && phase !== "done";
  // The last whole run of either way stays beside the other's.
  const runs = useMemo(() => (phase === "done" ? { ...kept, [mode]: trials } : kept), [phase, kept, mode, trials]);
  const found = useMemo(
    () => ({
      single: runs.single.length > 0 ? result(runs.single) : null,
      grouped: runs.grouped.length > 0 ? result(runs.grouped) : null,
    }),
    [runs],
  );
  const status = useStatus(run, mode, found);

  const stop = () => {
    setKept(runs);
    setRun((r) => ({ ...IDLE, seed: r.seed }));
  };
  const start = () => {
    setKept(runs);
    setRun((r) => withList({ ...IDLE, seed: r.seed }));
  };

  const at = Math.min(LISTS, phase === "told" ? trials.length : trials.length + 1);
  const progress = [
    p("progress", { n: String(at), all: String(LISTS) }),
    p("length", { n: String(list.length) }),
  ] as const;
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
            <Pad run={run} onType={type} onGo={go} />
          ) : (
            <ToggleGroup
              label={p("mode")}
              labelPlacement="above"
              size="sm"
              value={mode}
              onChange={(next: Mode) => {
                stop();
                setMode(next);
              }}
              options={[
                { value: "single", label: p("mode_single") },
                { value: "grouped", label: p("mode_grouped") },
              ]}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView face={faceOf(run, mode)} group={groupOf(mode)} progress={on ? progress : null} runs={runs} />
            {/* While a run is on, only the pad stands under the card. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {!on && (found.single || found.grouped) && <Found found={found} />}
        </div>
      </div>
    </WidgetCard>
  );
}
