import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  ToggleGroup,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DiceComputed, DiceModel, DiceTrick } from "./dice-sections";
import { STRIP, THEM_HUE, TableView } from "./dice-views";
import { CHECKS } from "./checks/dice";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { MOST_DICE, MOST_GAMES, NAMES, chance, counter, duel, odds, standardError, type Die } from "./simulate/dice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** What a press rolls: one game, ten, a hundred. */
const BATCHES = [1, 10, 100] as const;

/** From this many games the chance, the band and the table of every pair are
 *  out: enough for the reader's own count to have said something first. */
const HELD_UNTIL = 30;

/** The chart: from the first game on, at this many points a decade. */
const CHART_PER_DECADE = 24;
const CHANCE_HUE = 4;

/** The preview: a game every so many seconds, a strip's worth of them, held a
 *  moment, then the next seed's; its first frame a dozen games in. */
const PREVIEW_GAME_S = 0.4;
const PREVIEW_HOLD_S = 1.5;
const PREVIEW_START_S = 12 * PREVIEW_GAME_S + 0.1;

const isDie = (value: unknown): value is Die => typeof value === "string" && (NAMES as string[]).includes(value);

/** A case's die, or `fallback` where the case names none. */
function settingDie(setting: CheckSetting, key: string, fallback: Die): Die {
  const value = setting[key];
  return isDie(value) ? value : fallback;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** `count` of `of` as a fraction in its lowest terms: "2/3", "1/2". */
function fraction(count: number, of: number): string {
  if (count === 0) return "0";
  const g = gcd(count, of);
  return `${count / g}/${of / g}`;
}

/**
 * Efron's dice (`experiments.dice`): the reader picks a die, the opponent the
 * one that beats it, and games are rolled from the seeded generator of the
 * browser port (`simulate/dice.ts`, held to the engine by `simulate.test.ts`),
 * the opponent's share beside its chance; every pair's chance counted from
 * the faces. No route.
 */
export function DicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.dice;
  const [dieHere, setDie] = useState<Die | null>(null);
  // The opponent's die where the reader chose it; otherwise the counter.
  const [againstHere, setAgainst] = useState<Die | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  const [games, setGames] = useState(0);
  // The dice each player rolls and adds up, in the table of every pair.
  const [each, setEach] = useState(1);
  const held = useHeld();
  const die: Die = dieHere ?? data?.die ?? "A";
  const against = againstHere !== null && againstHere !== die ? againstHere : counter(die);
  const seed = seedHere ?? data?.seed ?? 0;
  const roll = (next: number) => {
    setGames(next);
    if (next >= HELD_UNTIL) held.show();
  };
  // A check case's "Set it up": the reader's die and the opponent's, the dice
  // each, and for a run its games and seed. A case is an answer asked for, so
  // the held one comes out with it.
  useCheckSetting("dice", (setting) => {
    if (!data) return false;
    const mine = settingDie(setting, "die", die);
    setDie(mine);
    setAgainst(settingDie(setting, "against", counter(mine)));
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    setGames(Math.min(MOST_GAMES, Math.round(settingNumber(setting, "games", 0))));
    setEach(Math.min(MOST_DICE, Math.max(1, Math.round(settingNumber(setting, "dice", 1)))));
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="dice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dice.at.dice")}</p>
          <p>{t("experiments.dice.at.second")}</p>
          <p>{t("experiments.dice.at.circle")}</p>
        </>
      }
      whatHappens={<DiceModel />}
      computed={<DiceComputed />}
      sweetSpot={<DiceTrick die={die} against={against} />}
    >
      {defaults.isPending || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <DicePlay
            die={die}
            against={against}
            seed={seed}
            first={data.seed}
            games={games}
            held={held}
            onRoll={roll}
            onDie={(next) => {
              setDie(next);
              setAgainst(null);
              setGames(0);
            }}
            onAgainst={(next) => {
              setAgainst(next);
              setGames(0);
            }}
            onNew={() => {
              setSeed((seed + 1) >>> 0);
              setGames(0);
            }}
          />
          <PairsCard die={die} against={against} each={each} held={held} onEach={setEach} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Game after game at the table, a strip's worth from each seed in turn. */
export function DicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.dice;
  return data ? <DicePreviewPlay die={data.die} seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function DicePreviewPlay({ die, seed, paused }: { die: Die; seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const loop = STRIP * PREVIEW_GAME_S + PREVIEW_HOLD_S;
  const round = Math.floor(time / loop);
  const games = Math.min(STRIP, Math.floor((time - round * loop) / PREVIEW_GAME_S));
  const against = counter(die);
  const runSeed = (seed + round) >>> 0;
  const run = useMemo(() => duel(die, against, STRIP, runSeed), [die, against, runSeed]);
  return <TableView die={die} against={against} run={run} games={games} />;
}

function DicePlay({
  die,
  against,
  seed,
  first,
  games,
  held,
  onRoll,
  onDie,
  onAgainst,
  onNew,
}: {
  die: Die;
  against: Die;
  seed: number;
  /** The exhibit's first seed: the caption counts the runs from it. */
  first: number;
  games: number;
  held: Held;
  onRoll: (next: number) => void;
  onDie: (next: Die) => void;
  onAgainst: (next: Die) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const run = useMemo(() => (games > 0 ? duel(die, against, games, seed) : null), [die, against, games, seed]);
  const p = chance(against, die);
  const them = run ? run.won[games - 1] : 0;
  const you = games - them;
  const best = counter(die);

  // The opponent's share as the games went, sampled evenly on the logarithmic axis.
  const chartRows = useMemo(() => {
    if (!run) return [];
    const at = new Set<number>();
    const top = Math.log10(run.won.length);
    for (let k = 0; k <= top * CHART_PER_DECADE; k++) at.add(Math.round(10 ** (k / CHART_PER_DECADE)));
    at.add(run.won.length);
    return [...at]
      .sort((a, b) => a - b)
      .map((n) => {
        const band = standardError(p, n);
        return {
          x: Math.log10(n),
          share: (100 * run.won[n - 1]) / n,
          chance: 100 * p,
          upper: Math.min(100, 100 * (p + band)),
          lower: Math.max(0, 100 * (p - band)),
        };
      });
  }, [run, p]);

  const status =
    run === null
      ? t("experiments.dice.play.waiting", { die, against })
      : t("experiments.dice.play.status", {
          game: formatNumber(games, 0, locale),
          mine: run.first[games - 1],
          theirs: run.second[games - 1],
          you: formatNumber(you, 0, locale),
          them: formatNumber(them, 0, locale),
        });
  return (
    <WidgetCard
      title={t("experiments.dice.play.title")}
      hint={t("experiments.dice.play.hint")}
      actions={
        <>
          {BATCHES.map((batch) => (
            <Button
              key={batch}
              size="sm"
              variant={batch === 1 ? undefined : "secondary"}
              disabled={games >= MOST_GAMES}
              aria-label={t("experiments.dice.play.roll", { count: batch, batch: formatNumber(batch, 0, locale) })}
              onClick={() => onRoll(Math.min(MOST_GAMES, games + batch))}
            >
              +{formatNumber(batch, 0, locale)}
            </Button>
          ))}
          <IconAction icon={Shuffle} label={t("experiments.dice.play.new")} variant="secondary" onClick={onNew} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={t("experiments.dice.play.yours")}
            labelPlacement="above"
            size="sm"
            value={die}
            onChange={(v: string) => {
              if (isDie(v)) onDie(v);
            }}
            options={NAMES.map((name) => ({ value: name, label: name }))}
          />
          <ToggleGroup
            label={t("experiments.dice.play.theirs")}
            labelPlacement="above"
            size="sm"
            value={against}
            onChange={(v: string) => {
              if (isDie(v)) onAgainst(v);
            }}
            options={NAMES.filter((name) => name !== die).map((name) => ({ value: name, label: name }))}
          />
          <p className="text-sm text-secondary">
            {against === best
              ? t("experiments.dice.play.counter", { die, against })
              : t("experiments.dice.play.chosen", { die, against, best })}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <TableView die={die} against={against} run={run} games={games} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dice.play.caption", {
                run: (((seed - first) >>> 0) + 1).toLocaleString(locale),
                strip: STRIP,
              })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "games", label: t("experiments.dice.figures.games"), value: games, digits: 0 },
              { key: "you", label: t("experiments.dice.figures.you"), value: you, digits: 0 },
              { key: "them", label: t("experiments.dice.figures.them"), value: them, digits: 0 },
              {
                key: "share",
                label: t("experiments.dice.figures.share"),
                value: games > 0 ? (100 * them) / games : null,
                digits: 1,
              },
              {
                key: "expected",
                label: t("experiments.dice.figures.expected"),
                value: 100 * p,
                digits: 1,
                held: !held.shown,
              },
              {
                key: "error",
                label: t("experiments.dice.figures.error"),
                value: games > 0 ? 100 * standardError(p, games) : null,
                digits: 1,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">{t("experiments.dice.play.expected")}</p>
          </HeldAnswer>
        </div>
      </div>
      <p className="text-sm text-secondary">{t("experiments.dice.chart.hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "share", label: t("experiments.dice.chart.share"), color: hue(THEM_HUE), curve: "linear" },
          ...(held.shown
            ? [
                { key: "chance", label: t("experiments.dice.chart.chance"), color: hue(CHANCE_HUE), dashed: true },
                {
                  key: "upper",
                  label: t("experiments.dice.chart.upper"),
                  color: hue(CHANCE_HUE),
                  dash: 2,
                  strokeWidth: 1,
                },
                {
                  key: "lower",
                  label: t("experiments.dice.chart.lower"),
                  color: hue(CHANCE_HUE),
                  dash: 2,
                  strokeWidth: 1,
                },
              ]
            : []),
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.dice.chart.value"),
            domain: [0, 100],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={logX({ key: "x", title: t("experiments.dice.chart.games"), locale: locale })}
      />
    </WidgetCard>
  );
}

/** Every pair's chance, counted from the faces, one die each or two: held
 *  with the answer, since it says at once that no die beats all. */
function PairsCard({
  die,
  against,
  each,
  held,
  onEach,
}: {
  die: Die;
  against: Die;
  each: number;
  held: Held;
  onEach: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const level = (a: Die, b: Die) => {
    const o = odds(a, b, each);
    return fraction(o.draws, o.pairs);
  };
  return (
    <WidgetCard title={t("experiments.dice.pairs.title")} hint={t("experiments.dice.pairs.hint")}>
      <ToggleGroup
        label={t("experiments.dice.pairs.each")}
        labelPlacement="above"
        size="sm"
        value={String(each)}
        onChange={(v: string) => onEach(Number(v))}
        options={[
          { value: "1", label: t("experiments.dice.pairs.one") },
          { value: "2", label: t("experiments.dice.pairs.two") },
        ]}
      />
      {held.shown ? (
        <>
          <Table density="compact" aria-label={t("experiments.dice.pairs.table")}>
            <TableHead>
              <TableRow>
                <TableHeaderCell>{t("experiments.dice.pairs.corner")}</TableHeaderCell>
                {NAMES.map((name) => (
                  <TableHeaderCell key={name} align="center">
                    {name}
                  </TableHeaderCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {NAMES.map((row) => (
                <TableRow key={row}>
                  <TableHeaderCell scope="row" size="sm">
                    {row}
                  </TableHeaderCell>
                  {NAMES.map((column) => {
                    if (row === column) {
                      return (
                        <TableCell key={column} align="center" className="text-muted">
                          –
                        </TableCell>
                      );
                    }
                    const o = odds(row, column, each);
                    const ahead = o.wins > o.losses;
                    const played = row === against && column === die;
                    return (
                      <TableCell key={column} align="center" className={`tabular-nums ${played ? "bg-surface-2" : ""}`}>
                        <span className={ahead ? "font-semibold text-primary" : "text-secondary"}>
                          {fraction(o.wins, o.pairs)}
                        </span>
                        <span className="block text-caption text-muted">
                          {formatNumber((100 * o.wins) / o.pairs, 0, locale)} %
                        </span>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-sm text-secondary">
            {each === 1
              ? t("experiments.dice.pairs.level_one")
              : t("experiments.dice.pairs.level_two", { ac: level("A", "C"), bd: level("B", "D") })}
          </p>
        </>
      ) : (
        // One way to the answer on the page, the play card's: a second button
        // here would be a second place to ask for the same thing.
        <p className="text-sm text-secondary">{t("experiments.frame.held")}</p>
      )}
    </WidgetCard>
  );
}
