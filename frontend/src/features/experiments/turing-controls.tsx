/**
 * What the reader sets on the page of the machine of four rules:
 * `MachineControls` (which machine, whether it ever stops, how fast, what it
 * has done) and `CardsEditor` (its cards, and the rule being changed).
 *
 * Apart from `turing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state. Whether a machine ever stops is the
 * port's `fate`.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button, SectionLabel, Select, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures } from "@/shared/ui/widget";
import {
  countOnes,
  fate,
  letterOf,
  LOOK,
  MACHINES,
  MOST_CARDS,
  readCards,
  STOP,
  symbolAt,
  TAPES,
  writeCards,
  type Machine,
  type MachineName,
  type Rule,
  type Walk,
} from "./simulate/turing";
import { ruleText } from "./turing-views";

/** Steps a second the reader can choose: to follow by eye, to watch it grow, to see its picture, to reach the end. */
export const RATES = [3, 30, 3_000, 10_000_000] as const;
export type Rate = (typeof RATES)[number];

const NAMES = Object.keys(MACHINES) as MachineName[];

export const machineOf = (name: MachineName): Machine => ({ code: MACHINES[name], ones: TAPES[name] ?? [] });

/** Which of the page's machines this is, if any. */
const nameOf = (machine: Machine): MachineName | "own" =>
  NAMES.find((name) => MACHINES[name] === machine.code && String(TAPES[name] ?? []) === String(machine.ones)) ?? "own";

/** "Does it ever stop?", answered as far as the page can: a machine the reader has seen stop does. */
function useVerdict(machine: Machine, walk: Walk): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.turing.verdict.${key}`, values);
  // Not anew at every frame of a running machine.
  const found = useMemo(() => fate(machine), [machine]);
  const n = (value: number) => formatNumber(value, 0, locale);
  if (walk.card === STOP) return v("stops", { steps: n(walk.steps) });
  if (found.kind === "stops") return v("stops", { steps: n(found.steps) });
  if (found.kind === "no_stop") return v("no_stop");
  if (found.kind === "unknown") return v("unknown", { look: n(LOOK) });
  const values = { from: n(found.steps), period: n(found.period), shift: n(Math.abs(found.shift)) };
  return v(found.shift === 0 ? "round" : found.shift > 0 ? "right" : "left", values);
}

/** Where the machine is: about to start, at a step, stopped, or at the end of the page's tape. */
function useStatus(walk: Walk): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const key = walk.card === STOP ? "stopped" : walk.off ? "off" : walk.steps === 0 ? "start" : "running";
  return t(`experiments.turing.play.status.${key}`, {
    step: n(walk.steps),
    ones: n(countOnes(walk)),
    card: letterOf(walk.card),
    symbol: String(symbolAt(walk, walk.at)),
  });
}

function Verdict({ machine, walk }: { machine: Machine; walk: Walk }) {
  return <p className="text-sm text-primary">{useVerdict(machine, walk)}</p>;
}

export function MachineControls({
  machine,
  walk,
  rate,
  asked,
  onMachine,
  onRate,
  onAsk,
}: {
  machine: Machine;
  walk: Walk;
  rate: Rate;
  /** The reader has asked whether this machine ever stops. */
  asked: boolean;
  onMachine: (machine: Machine) => void;
  onRate: (rate: Rate) => void;
  onAsk: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.turing.play.${key}`);
  const name = nameOf(machine);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useStatus(walk)}
      </p>
      <Select
        label={p("machine")}
        value={name}
        onChange={(e) => {
          if (e.target.value !== "own") onMachine(machineOf(e.target.value as MachineName));
        }}
      >
        {NAMES.map((each) => (
          <option key={each} value={each}>
            {p(`machines.${each}`)}
          </option>
        ))}
        {name === "own" && <option value="own">{p("machines.own")}</option>}
      </Select>
      <p className="text-sm text-muted">{p(`about.${name}`)}</p>
      <ToggleGroup
        label={p("rate")}
        labelPlacement="above"
        size="sm"
        value={String(rate)}
        onChange={(each: string) => onRate(Number(each) as Rate)}
        options={RATES.map((each) => ({
          value: String(each),
          label: each < 1e6 ? formatNumber(each, 0, locale) : p("rate_most"),
        }))}
      />
      {asked ? (
        <Verdict machine={machine} walk={walk} />
      ) : (
        <Button variant="secondary" size="sm" onClick={onAsk}>
          {p("ask")}
        </Button>
      )}
      <Figures
        tiles={[
          { key: "steps", label: p("steps"), value: walk.steps, digits: 0 },
          { key: "ones", label: p("ones"), value: countOnes(walk), digits: 0 },
          {
            key: "squares",
            label: p("squares"),
            value: walk.right - walk.left + 1,
            digits: 0,
            note: p("squares_note"),
          },
        ]}
      />
    </>
  );
}

/** The same cards, `count` of them: new ones stop at once, and a rule that called one now gone stops too. */
function resized(cards: readonly Rule[], count: number): Rule[] {
  const kept = cards.slice(0, 2 * count).map((rule) => (rule.card >= count ? { ...rule, card: STOP } : rule));
  const missing = 2 * count - kept.length;
  return [...kept, ...Array.from({ length: Math.max(0, missing) }, () => ({ write: 1, move: 1, card: STOP }))];
}

/** The cards on the table, each rule a button; the rule chosen is changed below. */
export function CardsEditor({
  machine,
  walk,
  line,
  onLine,
  onCards,
}: {
  machine: Machine;
  walk: Walk;
  /** The rule being changed: card after card, for 0 and for 1. */
  line: number;
  onLine: (line: number) => void;
  onCards: (code: string) => void;
}) {
  const { t } = useTranslation();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.turing.cards.${key}`, values);
  const cards = readCards(machine.code);
  const count = cards.length / 2;
  const rule = cards[line];
  const inForce = walk.card === STOP ? -1 : 2 * walk.card + symbolAt(walk, walk.at);
  const change = (patch: Partial<Rule>) =>
    onCards(writeCards(cards.map((each, i) => (i === line ? { ...each, ...patch } : each))));
  const values = { card: letterOf(line >> 1), symbol: String(line % 2) };
  return (
    <div className="space-y-3">
      <SectionLabel as="h4">{c("title")}</SectionLabel>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-2">
        {Array.from({ length: count }, (_, card) => (
          <div key={card} className="space-y-1 rounded-lg border border-subtle p-2">
            <p className="text-center font-bold">{letterOf(card)}</p>
            {[0, 1].map((symbol) => {
              const at = 2 * card + symbol;
              return (
                <Button
                  key={symbol}
                  size="sm"
                  variant={at === line ? "default" : "secondary"}
                  aria-pressed={at === line}
                  aria-label={c("rule", { card: letterOf(card), symbol: String(symbol), rule: ruleText(cards[at]) })}
                  className={`w-full font-mono ${at === inForce ? "ring-2 ring-amber-500" : ""}`}
                  onClick={() => onLine(at)}
                >
                  {`${symbol}: ${ruleText(cards[at])}`}
                </Button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-caption text-muted">{c("how")}</p>
      <p className="text-sm font-medium">{c("change", values)}</p>
      <ToggleGroup
        label={c("write")}
        labelPlacement="above"
        size="sm"
        value={String(rule.write)}
        onChange={(symbol: string) => change({ write: Number(symbol) })}
        options={["0", "1"].map((symbol) => ({ value: symbol, label: symbol }))}
      />
      <ToggleGroup
        label={c("move")}
        labelPlacement="above"
        size="sm"
        value={String(rule.move)}
        onChange={(move: string) => change({ move: Number(move) })}
        options={[
          { value: "-1", label: c("left") },
          { value: "1", label: c("right") },
        ]}
      />
      <ToggleGroup
        label={c("next")}
        labelPlacement="above"
        size="sm"
        value={String(rule.card)}
        onChange={(card: string) => change({ card: Number(card) })}
        options={[...Array.from({ length: count }, (_, card) => card), STOP].map((card) => ({
          value: String(card),
          label: letterOf(card),
        }))}
      />
      <ToggleGroup
        label={c("count")}
        labelPlacement="above"
        size="sm"
        value={String(count)}
        onChange={(many: string) => onCards(writeCards(resized(cards, Number(many))))}
        options={Array.from({ length: MOST_CARDS }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
      />
    </div>
  );
}
