/**
 * The reader's own try on the page "The first number pulls": four estimates without a number, then the wheel of fortune before each
 * and the same four again, and how far the second answers went towards the numbers. It holds its run itself: what a reader answers
 * stays in this card and is neither stored nor sent.
 *
 * The answer is typed, not set with a slider: a slider stands somewhere before it is moved, and that place would be a first number.
 * For the same reason the wheel is covered until it is spun.
 */

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, Input, StaticLegend, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WidgetCard } from "@/shared/ui/widget";
import { settingNumber, useCheckSetting } from "./check-setting";
import { HIGH_HUE, NUMBER_HUE, OWN_HUE, QUESTIONS, ResultView, WheelView, type ResultRow } from "./firstnumber-views";
import { IconAction } from "./play-controls";
import { ownPull, wheel } from "./simulate/firstnumber";
import { SIDE } from "./stage";

/** How long the wheel turns: once round, slowing down. */
const TURN_S = 1.8;

/** Where a run stands: the first answers, then for each question the wheel at rest, turning, the comparison, the second answer. */
type Phase = "first" | "ready" | "turning" | "compare" | "second" | "done";

interface Run {
  seed: number;
  phase: Phase;
  /** The question asked, counted from 0. */
  at: number;
  firsts: number[];
  rows: ResultRow[];
}

const begun = (seed: number): Run => ({ seed, phase: "first", at: 0, firsts: [], rows: [] });

/** The run after an estimate of `value` per cent. */
function answered(run: Run, value: number): Run {
  const last = run.at === QUESTIONS.length - 1;
  if (run.phase === "first") {
    const firsts = [...run.firsts, value];
    return last ? { ...run, firsts, phase: "ready", at: 0 } : { ...run, firsts, at: run.at + 1 };
  }
  const number = wheel(run.seed, run.at);
  const rows = [...run.rows, { question: QUESTIONS[run.at], first: run.firsts[run.at], number, second: value }];
  return last ? { ...run, rows, phase: "done" } : { ...run, rows, phase: "ready", at: run.at + 1 };
}

/** What was typed as a whole number of 0 to 100, a comma read as a point; null for anything else. */
function typed(text: string): number | null {
  const value = text.trim() === "" ? Number.NaN : Number(text.trim().replace(",", "."));
  return value >= 0 && value <= 100 ? Math.round(value) : null;
}

export function OwnCard({ seed }: { seed: number }) {
  const { t } = useTranslation();
  const o = (key: string) => t(`experiments.firstnumber.own.${key}`);
  const [run, setRun] = useState(() => begun(seed));
  const [turn, setTurn] = useState(0);
  useCheckSetting("firstnumber", (asked) => {
    if (asked.first === undefined) return false;
    const row = {
      question: "example" as const,
      first: settingNumber(asked, "first", 50),
      number: settingNumber(asked, "number", 70),
      second: settingNumber(asked, "second", 60),
    };
    setRun({ ...begun(run.seed), phase: "done", rows: [row] });
    return true;
  });
  useFrameLoop(run.phase === "turning", (dt) => {
    const now = turn + dt / TURN_S;
    setTurn(now);
    if (now >= 1) setRun({ ...run, phase: "compare" });
  });
  const spin = () => {
    const still = prefersReducedMotion(false);
    setTurn(still ? 1 : 0);
    setRun({ ...run, phase: still ? "compare" : "turning" });
  };
  const shown = run.phase === "turning" || run.phase === "compare" || run.phase === "second";
  return (
    <WidgetCard
      title={o("title")}
      hint={o("hint")}
      actions={
        <IconAction
          icon={RotateCcw}
          label={o("again")}
          variant="secondary"
          onClick={() => setRun(begun((run.seed + 1) >>> 0))}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {run.phase === "done" ? (
              <>
                <ResultView rows={run.rows} />
                <ResultLegend />
              </>
            ) : (
              <WheelView number={shown ? wheel(run.seed, run.at) : null} turn={turn} />
            )}
            <figcaption className="text-center text-caption text-muted">
              {o(run.phase === "done" ? "caption_done" : "caption")}
            </figcaption>
          </figure>
          <OwnStatus run={run} />
        </div>
        <div className={SIDE.column}>
          <Asked run={run} onSpin={spin} onRun={setRun} />
          <p className="text-caption text-muted">{o("private")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}

/** What is asked now: the question with its field, the wheel's button, or whether the number is too high or too low. */
function Asked({ run, onSpin, onRun }: { run: Run; onSpin: () => void; onRun: (run: Run) => void }) {
  const { t } = useTranslation();
  const o = (key: string) => t(`experiments.firstnumber.own.${key}`);
  if (run.phase === "done") return <p>{o("many")}</p>;
  const question = <p className="font-medium text-primary">{o(`questions.${QUESTIONS[run.at]}`)}</p>;
  if (run.phase === "ready" || run.phase === "turning") {
    return (
      <>
        {question}
        <Button disabled={run.phase === "turning"} onClick={onSpin}>
          {o("spin")}
        </Button>
      </>
    );
  }
  if (run.phase === "compare") {
    return (
      <>
        {question}
        <div className="flex flex-wrap gap-2">
          {["more", "less"].map((way) => (
            <Button key={way} onClick={() => onRun({ ...run, phase: "second" })}>
              {o(way)}
            </Button>
          ))}
        </div>
      </>
    );
  }
  return (
    <>
      {question}
      <EstimateForm key={`${run.phase} ${run.at}`} onAnswer={(value) => onRun(answered(run, value))} />
    </>
  );
}

/** The field for an estimate, empty at first: a per cent from 0 to 100. */
function EstimateForm({ onAnswer }: { onAnswer: (value: number) => void }) {
  const { t } = useTranslation();
  const o = (key: string) => t(`experiments.firstnumber.own.${key}`);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);
  const send = (event: FormEvent) => {
    event.preventDefault();
    const value = typed(text);
    if (value === null) setWrong(true);
    else onAnswer(value);
  };
  return (
    <form className="space-y-2" onSubmit={send} noValidate>
      <Input
        label={o("estimate")}
        value={text}
        inputMode="decimal"
        autoComplete="off"
        error={wrong ? o("wrong") : undefined}
        onChange={(event) => {
          setText(event.target.value);
          setWrong(false);
        }}
      />
      <Button type="submit">{o("take")}</Button>
    </form>
  );
}

/** Which mark is what in the result. */
function ResultLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (key: string, color: string) => ({
    key,
    label: t(`experiments.firstnumber.legend.${key}`),
    color,
    marker: "dot" as const,
  });
  return (
    <StaticLegend
      entries={[
        entry("before", hue(OWN_HUE)),
        entry("wheel", hue(NUMBER_HUE)),
        entry("after", hue(HIGH_HUE)),
        entry("true", "var(--text-primary)"),
      ]}
    />
  );
}

/** Which of the result's sentences holds, by the pull as it is shown, a whole per cent. */
function verdict(percent: number | null): string {
  if (percent === null) return "unknown";
  if (percent < 0) return "away";
  if (percent === 0) return "still";
  if (percent < 100) return "towards";
  return percent === 100 ? "taken" : "beyond";
}

/** The line under the drawing: where the run stands, and at its end how far the answers went. */
function OwnStatus({ run }: { run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  let key: string = run.phase;
  const values: Record<string, string> = { at: n(run.at + 1), of: n(QUESTIONS.length) };
  if (run.phase === "compare" || run.phase === "second") values.number = n(wheel(run.seed, run.at));
  if (run.phase === "done") {
    const pull = ownPull(run.rows);
    // Adding nought makes a −0 a 0.
    const percent = pull === null ? null : Math.round(100 * pull) + 0;
    key = verdict(percent);
    values.pull = n(Math.abs(percent ?? 0));
  }
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.firstnumber.own.status.${key}`, values)}
    </p>
  );
}
