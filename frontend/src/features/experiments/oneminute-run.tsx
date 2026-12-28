/**
 * The visitor's own minute on the page "How long is a minute?": he starts, no clock is shown, and he presses when he thinks the time
 * is over; once doing nothing but wait, once with sums to do.
 *
 * Apart from `oneminute-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The presses stay in this component's
 * memory: nothing is stored and nothing is sent, and the page says so. Nothing moves or blinks while the time runs, or one could
 * count it; the sums come at the visitor's own pace for the same reason.
 */

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { PressesView } from "./oneminute-views";
import { LONGEST, own } from "./simulate/oneminute";
import { draw } from "./simulate/stroop";
import { SIDE } from "./stage";

/** The times one can choose, s: those of the study. */
const TARGETS_S = [30, 60, 90] as const;
const KINDS = ["waiting", "busy"] as const;
type Kind = (typeof KINDS)[number];

/** One press: what was asked for, what the visitor did meanwhile, and when he pressed, s. */
interface Press {
  target: number;
  kind: Kind;
  pressed_s: number;
}

/** The sums done in one run: how many, and how many of them rightly. */
interface Sums {
  done: number;
  right: number;
}

const NO_SUMS: Sums = { done: 0, right: 0 };

interface Run {
  phase: "idle" | "on" | "done" | "out";
  /** The browser's clock at the start, ms. */
  from: number;
  /** Which run it is; its sums hang on it. */
  round: number;
  sums: Sums;
}

/** The sum number `index` of a run: two numbers from 3 to 9, and two answers, one of them one or two beside it. */
function sumOf(round: number, index: number) {
  const pick = (k: number, count: number) => Math.floor(draw(round, 4 * index + k) * count);
  const [a, b] = [3 + pick(0, 7), 3 + pick(1, 7)];
  const wrong = a + b + [-2, -1, 1, 2][pick(2, 4)];
  return { a, b, answers: pick(3, 2) === 0 ? [a + b, wrong] : [wrong, a + b] };
}

/** One sum and its two answers; the next stands at once, and none says whether it was right. */
function SumPad({ round, sums, onSums }: { round: number; sums: Sums; onSums: (next: Sums) => void }) {
  const { a, b, answers } = sumOf(round, sums.done);
  return (
    <div className="space-y-2">
      <p className="text-center text-2xl font-medium">{`${a} + ${b} = ?`}</p>
      <div className="grid grid-cols-2 gap-2">
        {answers.map((answer) => (
          <Button
            key={answer}
            variant="secondary"
            className="h-14 touch-manipulation text-lg select-none"
            onClick={() => onSums({ done: sums.done + 1, right: sums.right + (answer === a + b ? 1 : 0) })}
          >
            {String(answer)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** What stands while the time runs: the sums, if chosen, and the large button. It takes the focus, so that Enter and the space
 *  bar press it. */
function Pads({ run, kind, onSums, onPress }: PadsProps) {
  const { t } = useTranslation();
  const pad = useRef<HTMLDivElement>(null);
  useEffect(() => pad.current?.querySelector("button")?.focus({ preventScroll: true }), []);
  return (
    <div className="space-y-4">
      {kind === "busy" && <SumPad round={run.round} sums={run.sums} onSums={onSums} />}
      <div ref={pad}>
        <Button className="h-20 w-full touch-manipulation text-lg select-none" onClick={onPress}>
          {t("experiments.oneminute.run.pad")}
        </Button>
      </div>
    </div>
  );
}

interface PadsProps {
  run: Run;
  kind: Kind;
  onSums: (next: Sums) => void;
  onPress: () => void;
}

/** What the reader is told: how to begin, that the time runs, or how far off he was. */
function useStatus(run: Run, kind: Kind, target: number, last: Press | undefined): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.oneminute.run.status.${key}`, values);
  const asked = String(target);
  if (run.phase === "idle") return s("idle");
  if (run.phase === "on") return s(`on_${kind}`, { target: asked });
  if (run.phase === "out" || !last) return s("out", { target: asked });
  const pressed = formatNumber(last.pressed_s, 1, locale);
  // As the two are read, to a tenth.
  const off = (Math.round(10 * last.pressed_s) - 10 * last.target) / 10;
  return s(off === 0 ? "exact" : off < 0 ? "early" : "late", {
    pressed,
    off: formatNumber(Math.abs(off), 1, locale),
    target: String(last.target),
  });
}

/** The visitor's numbers at this time asked for: the mean of his presses and the pace they say, either way, and his last sums. */
function FoundFigures({ target, presses, sums }: { target: number; presses: Record<Kind, number[]>; sums: Sums }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.oneminute.run.${key}`, values);
  const says = (kind: Kind) => (presses[kind].length ? own(target, presses[kind]) : null);
  const tiles = KINDS.flatMap((kind) => {
    const found = says(kind);
    return [
      {
        key: `${kind}_mean`,
        label: p(`${kind}_mean`),
        value: found?.mean_s,
        digits: 1,
        unit: "s",
        note: p("presses", { n: String(presses[kind].length) }),
      },
      {
        key: `${kind}_inner`,
        label: p(`${kind}_inner`),
        value: found?.inner_s,
        digits: 0,
        unit: "s",
        note: p("inner_note"),
      },
    ];
  });
  if (sums.done > 0) {
    const all = String(sums.done);
    tiles.push({
      key: "right",
      label: p("right"),
      value: sums.right,
      digits: 0,
      unit: "",
      note: p("of_sums", { all }),
    });
  }
  return <Figures tiles={tiles} />;
}

/** The choices before a run: how long, and with what. */
function Choices({ target, kind, onTarget, onKind }: ChoicesProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oneminute.run.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("target")}
        labelPlacement="above"
        size="sm"
        value={String(target)}
        onChange={(v: string) => onTarget(Number(v))}
        options={TARGETS_S.map((s) => ({ value: String(s), label: `${s}\u00a0s` }))}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={kind}
        onChange={(v: Kind) => onKind(v)}
        options={KINDS.map((k) => ({ value: k, label: p(`kinds.${k}`) }))}
      />
    </div>
  );
}

interface ChoicesProps {
  target: number;
  kind: Kind;
  onTarget: (target: number) => void;
  onKind: (kind: Kind) => void;
}

/** The runs so far, and the one that is on. */
function useRuns(target: number, kind: Kind) {
  const [run, setRun] = useState<Run>({ phase: "idle", from: 0, round: 0, sums: NO_SUMS });
  const [presses, setPresses] = useState<Press[]>([]);
  const on = run.phase === "on";

  // Whoever has wandered off: the run ends by itself after four times the time asked for.
  useEffect(() => {
    if (!on) return;
    const timer = window.setTimeout(() => setRun((r) => ({ ...r, phase: "out" })), 1000 * LONGEST * target);
    return () => window.clearTimeout(timer);
  }, [on, target]);

  const press = () => {
    const pressed_s = (performance.now() - run.from) / 1000;
    // Two presses in the same moment, or a timer the browser held back.
    if (pressed_s <= 0 || pressed_s > LONGEST * target) return setRun({ ...run, phase: "out" });
    setPresses([...presses, { target, kind, pressed_s }]);
    setRun({ ...run, phase: "done" });
  };
  return {
    run,
    presses,
    press,
    start: () => setRun({ phase: "on", from: performance.now(), round: run.round + 1, sums: NO_SUMS }),
    /** Back to the start: the presses stay. */
    rest: () => setRun({ ...run, phase: "idle", sums: NO_SUMS }),
    count: (sums: Sums) => setRun({ ...run, sums }),
  };
}

/** The card with the visitor's own runs. */
export function OneminuteRun() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oneminute.run.${key}`);
  const [target, setTarget] = useState<number>(60);
  const [kind, setKind] = useState<Kind>("waiting");
  const { run, presses, press, start, rest, count } = useRuns(target, kind);
  const on = run.phase === "on";
  const status = useStatus(run, kind, target, presses.at(-1));
  const at = (k: Kind) => presses.filter((q) => q.target === target && q.kind === k).map((q) => q.pressed_s);
  const here: Record<Kind, number[]> = { waiting: at("waiting"), busy: at("busy") };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        on ? (
          <Button size="sm" variant="secondary" onClick={rest}>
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
            <Pads run={run} kind={kind} onSums={count} onPress={press} />
          ) : (
            <Choices
              target={target}
              kind={kind}
              onTarget={(next) => {
                setTarget(next);
                rest();
              }}
              onKind={(next) => {
                setKind(next);
                rest();
              }}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PressesView target={target} waiting={here.waiting} busy={here.busy} />
            {/* While the time runs, only the buttons stand under the drawing. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {!on && here.waiting.length + here.busy.length > 0 && (
            <FoundFigures target={target} presses={here} sums={run.sums} />
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
