/**
 * The visitor's own round of "Which machine pays more?": two machines whose chances nobody tells, fifty coins, and a
 * rule that plays on where the visitor wants it to. Nothing is stored or sent.
 *
 * Apart from `bandit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 */

import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { MachinesView, type Coin } from "./bandit-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import {
  machines,
  NONE_YET,
  pick,
  putIn,
  ROUND_COINS,
  RULES,
  type Chances,
  type Rule,
  type Tally,
} from "./simulate/bandit";
import { SIDE } from "./stage";

/** Coins a second while a rule plays. */
const RATE = 8;
/** The preview shows a finished round this long, in seconds. */
const PREVIEW_HOLD_S = 2.5;

/** A round so far: the coins in their order and what they come to. */
interface Played {
  coins: readonly Coin[];
  tally: Tally;
}
const FRESH: Played = { coins: [], tally: NONE_YET };

const points = (tally: Tally) => tally.points_a + tally.points_b;

/** One more coin into `machine`, unless the round is over. */
function withCoin(played: Played, machine: number, seed: number, chances: Chances): Played {
  if (played.coins.length >= ROUND_COINS) return played;
  const tally = putIn(played.tally, machine, seed, chances);
  const won = points(tally) > points(played.tally);
  return { coins: [...played.coins, { machine, won }], tally };
}

/** The next `count` coins as `rule` puts them in. */
function byRule(played: Played, rule: Rule, count: number, seed: number, chances: Chances): Played {
  let next = played;
  for (let i = 0; i < count && next.coins.length < ROUND_COINS; i++) {
    next = withCoin(next, pick(rule, next.tally, seed), seed, chances);
  }
  return next;
}

/** The line beside the machines: what is left and which is ahead, or how the round ended. */
function useStatus({ coins, tally }: Played, chances: Chances): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.bandit.round.status.${key}`, values);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  if (coins.length === 0) return s("first", { n: n(ROUND_COINS) });
  if (coins.length === ROUND_COINS) {
    const better = chances[0] > chances[1] ? 0 : 1;
    const wasted = better === 0 ? tally.coins_b : tally.coins_a;
    return s("over", {
      points: n(points(tally)),
      better: better === 0 ? "A" : "B",
      wasted: n(wasted),
      best: n(ROUND_COINS * chances[better], 1),
    });
  }
  const left = s("left", { n: n(ROUND_COINS - coins.length), points: n(points(tally)) });
  if (tally.coins_a === 0) return `${left} ${s("never", { name: "A" })}`;
  if (tally.coins_b === 0) return `${left} ${s("never", { name: "B" })}`;
  const lead = tally.points_a * tally.coins_b - tally.points_b * tally.coins_a;
  return `${left} ${lead === 0 ? s("level") : s("ahead", { name: lead > 0 ? "A" : "B" })}`;
}

/** The row of buttons: the rule plays, again, other machines, a coin into A, a coin into B. */
function RoundActions({
  played,
  running,
  onRun,
  onAgain,
  onNew,
  onCoin,
}: {
  played: Played;
  running: boolean;
  onRun: (run: boolean) => void;
  onAgain: () => void;
  onNew: () => void;
  onCoin: (machine: number) => void;
}) {
  const { t } = useTranslation();
  const r = (key: string) => t(`experiments.bandit.round.${key}`);
  const over = played.coins.length >= ROUND_COINS;
  return (
    <>
      <RunPauseButton running={running} onRunningChange={onRun} started={played.coins.length > 0} disabled={over} />
      <RestartButton labels={{ restart: r("again") }} disabled={played.coins.length === 0} onClick={onAgain} />
      <IconAction icon={Shuffle} label={r("new")} variant="secondary" onClick={onNew} />
      <Button size="sm" disabled={over} onClick={() => onCoin(0)}>
        {r("put_a")}
      </Button>
      <Button size="sm" disabled={over} onClick={() => onCoin(1)}>
        {r("put_b")}
      </Button>
    </>
  );
}

export function BanditRound({ seed: first }: { seed: number }) {
  const { t } = useTranslation();
  const r = (key: string) => t(`experiments.bandit.round.${key}`);
  const [seed, setSeed] = useState(first);
  const [rule, setRule] = useState<Rule>("test");
  const [played, setPlayed] = useState<Played>(FRESH);
  const { running, setRunning } = useRunning({ initially: false });
  const clock = useRef(0);
  const chances = useMemo(() => machines(seed), [seed]);
  const over = played.coins.length >= ROUND_COINS;
  const status = useStatus(played, chances);

  useFrameLoop(running && !over, (dt) => {
    clock.current += dt * RATE;
    const count = Math.floor(clock.current);
    if (count < 1) return;
    clock.current -= count;
    const next = byRule(played, rule, count, seed, chances);
    if (next.coins.length >= ROUND_COINS) setRunning(false);
    setPlayed(next);
  });

  /** ▶ lets the rule play on; for a reader who asked for reduced motion it plays the round out at once. */
  const run = (go: boolean) => {
    clock.current = 0;
    if (go && !startsRunning()) setPlayed(byRule(played, rule, ROUND_COINS, seed, chances));
    else setRunning(go);
  };
  const startWith = (next: number) => {
    setRunning(false);
    setSeed(next);
    setPlayed(FRESH);
  };
  return (
    <WidgetCard
      title={r("title")}
      hint={r("hint")}
      actions={
        <RoundActions
          played={played}
          running={running}
          onRun={run}
          onAgain={() => startWith(seed)}
          onNew={() => startWith((seed + 1) >>> 0)}
          onCoin={(machine) => {
            setRunning(false);
            setPlayed(withCoin(played, machine, seed, chances));
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <MachinesView coins={played.coins} chances={over ? chances : null} />
            <figcaption className="text-center text-caption text-muted">{r("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={r("rule")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={rule}
            onChange={setRule}
            options={RULES.map((key) => ({ value: key, label: r(`rules.${key}`) }))}
          />
          <p className="text-sm text-secondary">{r(`says.${rule}`)}</p>
        </div>
      </div>
    </WidgetCard>
  );
}

/** Rounds played by the test rule one after another, each held a moment with its chances shown. */
export function BanditRounds({ seed: first, paused }: { seed: number; paused: boolean }) {
  const [clock, setClock] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const span = ROUND_COINS / RATE + PREVIEW_HOLD_S;
  const seed = (first + Math.floor(clock / span)) >>> 0;
  const count = Math.min(ROUND_COINS, Math.floor((clock % span) * RATE));
  const chances = useMemo(() => machines(seed), [seed]);
  const played = useMemo(() => byRule(FRESH, "test", count, seed, chances), [count, seed, chances]);
  return <MachinesView coins={played.coins} chances={count === ROUND_COINS ? chances : null} />;
}
