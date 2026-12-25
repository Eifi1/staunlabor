import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import type { BanditRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BanditPlayers } from "./bandit-players";
import { BanditRound, BanditRounds } from "./bandit-round";
import { BanditComputed, BanditModel, BanditTrick } from "./bandit-sections";
import { BillChart } from "./bandit-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bandit";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { bill, FEWEST_COINS, figures, MOST_COINS, PLAYERS, type BanditFigures, type Setup } from "./simulate/bandit";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The chance sliders' ends, in per cent. */
const CHANCE_PCT = { lowest: 5, highest: 95 } as const;

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));

/** A new number of coins, even, the test keeping its share of them. */
function withCoins(setup: Setup, asked: number): Setup {
  const coins = 2 * Math.round(clamp(asked, FEWEST_COINS, MOST_COINS) / 2);
  return { ...setup, coins, tries: clamp(Math.round((setup.tries / setup.coins) * coins), 0, coins / 2) };
}

/**
 * Which machine pays more? (`experiments.bandit`): the visitor's own round with two machines whose chances nobody
 * tells; then what every length of a test gives away, exactly; then a hundred players of the rules that go on
 * testing. From the browser port (`simulate/bandit.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults. Nothing is held back: "Best test" sets the page's answer (the rule of 2026-12-15).
 */
export function BanditPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bandit as BanditRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="bandit"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bandit.at.machines")}</p>
          <p>{t("experiments.bandit.at.do")}</p>
          <p>{t("experiments.bandit.at.private")}</p>
        </>
      }
      whatHappens={<BanditModel />}
      computed={<BanditComputed />}
      sweetSpot={start && <BanditTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BanditRound seed={start.seed} />
          <Lab start={start} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The two cards that share the machines the reader sets: the test's length, and the hundred players. */
function Lab({ start }: { start: Setup }) {
  const [setup, setSetup] = useState<Setup>(start);
  const [count, setCount] = useState(0);
  const change = (next: Setup) => {
    if (next.chance_a !== setup.chance_a || next.chance_b !== setup.chance_b) setCount(0);
    setSetup(next);
  };
  // A check case's "Set it up": the machines, the coins, the test and the players.
  useCheckSetting("bandit", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ ...setup, chance_a: n("chance_a"), chance_b: n("chance_b"), coins: n("coins"), tries: n("tries") });
    setCount(settingNumber(setting, "players", 0));
    return true;
  });
  return (
    <>
      <TestCard setup={setup} onSetup={change} />
      <BanditPlayers
        chanceA={setup.chance_a}
        chanceB={setup.chance_b}
        seed={setup.seed}
        count={count}
        onRun={() => setCount(PLAYERS)}
      />
    </>
  );
}

/** Which words the test's length gets: none, too short, right, too long, or machines that pay alike. */
function statusKey(setup: Setup, shown: BanditFigures): string {
  if (shown.gap === 0) return "alike";
  if (setup.tries === 0) return "none";
  if (setup.tries === setup.coins / 2) return "all";
  if (setup.tries === shown.best_tries) return "best";
  return setup.tries < shown.best_tries ? "short" : "long";
}

function TestCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bandit.play.${key}`);
  const lengths = useMemo(() => bill(setup), [setup]);
  const shown = figures(setup, lengths);
  const best = shown.best_tries;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" disabled={setup.tries === best} onClick={() => onSetup({ ...setup, tries: best })}>
          {p("best")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BillChart bill={lengths} tries={setup.tries} best={best} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKey(setup, shown)}`)}
          </p>
          <TestSliders setup={setup} best={best} onSetup={onSetup} />
          <Figures
            tiles={[
              { key: "waste", label: p("waste"), value: shown.waste, digits: 1, note: p("waste_note") },
              { key: "testing", label: p("testing"), value: shown.testing, digits: 1 },
              { key: "picking", label: p("picking"), value: shown.picking, digits: 1 },
              { key: "wrong", label: p("wrong"), value: 100 * shown.wrong, digits: 1, unit: "%" },
              { key: "points", label: p("points"), value: shown.points, digits: 1 },
              { key: "best_waste", label: p("best_waste"), value: shown.best_waste, digits: 1 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function TestSliders({ setup, best, onSetup }: { setup: Setup; best: number; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bandit.play.${key}`);
  const chance = (v: number) => Math.round(clamp(v, CHANCE_PCT.lowest, CHANCE_PCT.highest)) / 100;
  return (
    <>
      <SliderField
        label={p("tries")}
        unit=""
        value={setup.tries}
        min={0}
        max={setup.coins / 2}
        step={1}
        digits={0}
        marks={[best]}
        hint={p("tries_hint")}
        onChange={(v) => onSetup({ ...setup, tries: Math.round(clamp(v, 0, setup.coins / 2)) })}
      />
      <SliderField
        label={p("coins")}
        unit=""
        value={setup.coins}
        min={FEWEST_COINS}
        max={MOST_COINS}
        step={2}
        digits={0}
        log
        marks={[100]}
        hint={p("coins_hint")}
        onChange={(v) => onSetup(withCoins(setup, v))}
      />
      <SliderField
        label={p("chance_a")}
        unit="%"
        value={100 * setup.chance_a}
        min={CHANCE_PCT.lowest}
        max={CHANCE_PCT.highest}
        step={1}
        digits={0}
        hint={p("chance_hint")}
        onChange={(v) => onSetup({ ...setup, chance_a: chance(v) })}
      />
      <SliderField
        label={p("chance_b")}
        unit="%"
        value={100 * setup.chance_b}
        min={CHANCE_PCT.lowest}
        max={CHANCE_PCT.highest}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, chance_b: chance(v) })}
      />
    </>
  );
}

/** Rounds played one after another by the rule that tests first, for the overview. */
export function BanditPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bandit as BanditRequest | undefined;
  return start ? <BanditRounds seed={start.seed} paused={paused} /> : <PreviewPending />;
}
