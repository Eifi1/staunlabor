import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import type { TwelvecoinsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twelvecoins";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  answer,
  ANSWERS,
  best,
  casesLeft,
  COINS,
  fewest,
  startMarks,
  weighing,
  type Answer,
  type Setup,
  type Weighing,
} from "./simulate/twelvecoins";
import { SIDE } from "./stage";
import { TwelvecoinsComputed, TwelvecoinsModel, TwelvecoinsTrick } from "./twelvecoins-sections";
import { coinName, FirstChart, SceneKey, SceneView, SWING_S, type Scene } from "./twelvecoins-views";
import { useExperimentsDefaults } from "./use-experiments";

/** A pan holds half of all the coins there can be, thirteen and the good one. */
const PAN_HOLDS = 7;
/** The preview: coins lying on the pans, the balance swinging and standing, seconds; then the find, looked at longer. */
const PREVIEW = { laid: 1, step: 3.2, rest: 2 };

/** A weighing done, for the list. */
interface Done {
  left: readonly number[];
  right: readonly number[];
  answer: Answer;
  /** Cases left after it. */
  cases: number;
}

/** The game: the hidden coin, what is known, the coins on the pans, and the balance's answer until a coin is moved. */
interface Game extends Scene {
  setup: Setup;
  swinging: boolean;
  done: Done[];
}

const newGame = (setup: Setup): Game => ({
  setup,
  marks: startMarks(setup),
  spare: setup.spare,
  left: [],
  right: [],
  answer: null,
  swing: 0,
  swinging: false,
  done: [],
});

const allOf = (marks: string) => [...marks].map((_, place) => place);

/** Off the pans, on the left one, on the right one, off again; a full pan is passed over. After a weighing the pans are empty. */
function moved(game: Game, place: number): Game {
  if (game.swinging || casesLeft(game.marks) < 2) return game;
  const fresh = game.answer !== null;
  const left = fresh ? [] : game.left;
  const right = fresh ? [] : game.right;
  const without = (pan: readonly number[]) => pan.filter((one) => one !== place);
  const next = { ...game, left: without(left), right: without(right), answer: null, swing: 0 };
  if (right.includes(place)) return next;
  if (!left.includes(place) && left.length < PAN_HOLDS) return { ...next, left: [...left, place] };
  return right.length < PAN_HOLDS ? { ...next, right: [...right, place] } : next;
}

function laid(game: Game, [left, right]: readonly [number[], number[]]): Game {
  return { ...game, left, right, answer: null, swing: 0 };
}

/** The balance at rest: what its answer rules out is gone. */
function settled(game: Game): Game {
  if (!game.answer) return game;
  const { left, right } = game;
  const marks = weighing(game.marks, left, right).after[ANSWERS.indexOf(game.answer)];
  const entry = { left, right, answer: game.answer, cases: casesLeft(marks) };
  return { ...game, marks, swing: SWING_S, swinging: false, done: [...game.done, entry] };
}

/** Lets the balance go, or for a reader who asked for reduced motion shows it at rest at once. */
function weighed(game: Game): Game {
  const next = { ...game, answer: answer(game.setup, game.marks, game.left, game.right), swing: 0, swinging: true };
  return startsRunning() ? next : settled(next);
}

/** A check case's game: so many coins on each pan; for the second weighing the first is done, its left pan down. */
function gameFrom(setup: Setup, setting: CheckSetting): Game {
  const coins = settingNumber(setting, "coins", setup.coins);
  const each = settingNumber(setting, "each", 0);
  const game = newGame({ coins, spare: settingNumber(setting, "spare", 0) === 1, odd: 1, heavy: true, dodges: false });
  const places = allOf(game.marks);
  const first = laid(game, [places.slice(0, each), places.slice(each, 2 * each)]);
  if (settingNumber(setting, "second", 0) !== 1) return first;
  const after = settled({ ...first, answer: "left" });
  return laid(after, best(after.marks));
}

/**
 * One false among twelve (`experiments.twelvecoins`): a balance, coins of which one is too light or too heavy, and the cases
 * each answer leaves, from the browser port (`simulate/twelvecoins.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function TwelvecoinsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twelvecoins as TwelvecoinsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="twelvecoins"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twelvecoins.at.coins")}</p>
          <p>{t("experiments.twelvecoins.at.try")}</p>
        </>
      }
      whatHappens={<TwelvecoinsModel />}
      computed={<TwelvecoinsComputed />}
      sweetSpot={<TwelvecoinsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TwelvecoinsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The best three weighings one after the other, for the overview. */
export function TwelvecoinsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twelvecoins as TwelvecoinsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The games before each of the best weighings, and the one with the coin found. */
function wholeRun(setup: Setup): Game[] {
  const games = [newGame(setup)];
  while (casesLeft(games[games.length - 1].marks) > 1) {
    const game = laid(games[games.length - 1], best(games[games.length - 1].marks));
    const says = answer(setup, game.marks, game.left, game.right);
    games[games.length - 1] = { ...game, answer: says };
    games.push(settled({ ...game, answer: says }));
  }
  return games;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const games = useMemo(() => wholeRun(start), [start]);
  const loop = (games.length - 1) * PREVIEW.step + PREVIEW.rest;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % loop));
  const at = Math.min(games.length - 1, Math.floor(clock / PREVIEW.step));
  const since = clock - at * PREVIEW.step - PREVIEW.laid;
  const last = at === games.length - 1;
  const game = games[at];
  const shown = last ? game : { ...game, answer: since < 0 ? null : game.answer, swing: Math.max(0, since) };
  return <SceneView scene={shown} />;
}

/** What the reader is told: what the coins on the pans would tell, or what the last weighing left. */
function useStatus({ marks, left, right, answer: says, swinging, done, setup }: Game, shown: Weighing | null): string {
  const { t } = useTranslation();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.twelvecoins.play.status.${key}`, o);
  const cases = casesLeft(marks);
  if (swinging) return s("swinging");
  if (cases === 1) {
    const place = [...marks].findIndex((mark) => mark !== "=");
    return s(marks[place] === "+" ? "found_heavy" : "found_light", {
      coin: String(place + 1),
      weighings: String(done.length),
    });
  }
  if (says === null && left.length + right.length > 0) {
    if (!shown) return s("uneven", { left: String(left.length), right: String(right.length) });
    const most = Math.max(...shown.heaps);
    if (most === cases) return s("idle");
    const values = { most: String(most), cases: String(cases), total: String(shown.total) };
    return s(shown.total === 1 ? "ready_last" : "ready", values);
  }
  if (!done.length) return s("empty", { cases: String(cases), coins: String(setup.coins) });
  if (marks.includes("?") && cases === 2) return s("which_way", { coin: String(marks.indexOf("?") + 1) });
  const more = fewest(marks);
  return s(more === 1 ? "after_last" : "after", { cases: String(cases), more: String(more) });
}

/** A button for every coin, which moves it from pan to pan as a click on the drawing does. */
function CoinButtons({ game, onPick }: { game: Game; onPick: (place: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.twelvecoins.play.${key}`, o);
  const { marks, spare, left, right, answer: says } = game;
  const over = game.swinging || casesLeft(marks) < 2;
  const placeOf = (place: number) => {
    // After a weighing the next coin moved finds the pans empty.
    if (says === null && left.includes(place)) return "left";
    return says === null && right.includes(place) ? "right" : "off";
  };
  const arrows = { left: "←", right: "→", off: "·" };
  return (
    <div role="group" aria-label={p("coins_group")} className="flex flex-wrap gap-1.5">
      {allOf(marks).map((place) => {
        const at = placeOf(place);
        const name = coinName(place, marks, spare);
        return (
          <button
            key={place}
            type="button"
            disabled={over}
            aria-label={p(`coin_${at}`, { coin: name })}
            onClick={() => onPick(place)}
            className={`flex size-10 flex-col items-center justify-center rounded-full border text-sm leading-none disabled:opacity-50 ${
              at === "off" ? "border-subtle text-secondary" : "border-current font-semibold text-primary"
            }`}
          >
            {name}
            <span aria-hidden="true" className="text-xs">
              {arrows[at]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** The weighings so far, each with its answer and the cases it left. */
function DoneList({ game }: { game: Game }) {
  const { t } = useTranslation();
  const names = (pan: readonly number[]) => pan.map((place) => coinName(place, game.marks, game.spare)).join(" ");
  if (!game.done.length) return null;
  return (
    <ol
      aria-label={t("experiments.twelvecoins.play.done")}
      className="list-inside list-decimal space-y-1 text-sm text-secondary"
    >
      {game.done.map((one, i) => (
        <li key={i}>
          {t("experiments.twelvecoins.play.done_line", {
            left: names(one.left),
            right: names(one.right),
            answer: t(`experiments.twelvecoins.answers.${one.answer}`),
            cases: String(one.cases),
          })}
        </li>
      ))}
    </ol>
  );
}

function TwelvecoinsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twelvecoins.play.${key}`);
  const [game, setGame] = useState(() => newGame(start));
  const { setup, marks, left, right } = game;
  const open = game.answer === null && left.length > 0 && left.length === right.length;
  const shown = useMemo(() => (open ? weighing(marks, left, right) : null), [open, marks, left, right]);
  const status = useStatus(game, shown);
  const found = casesLeft(marks) === 1;
  const { coins, spare } = setup;
  // The chart depends on the coins alone, not on which of them is false.
  const pile = useMemo(() => ({ coins, spare, odd: 1, heavy: true, dodges: false }), [coins, spare]);
  // Only a first weighing stands in the chart of first weighings; the good coin does not count there.
  const suspects = [...left, ...right].filter((place) => place < coins).length;
  const placed = open && game.done.length === 0 ? suspects : 0;

  useFrameLoop(game.swinging, (dt) =>
    setGame((was) => (was.swing + dt < SWING_S ? { ...was, swing: was.swing + dt } : settled(was))),
  );
  useCheckSetting("twelvecoins", (setting) => {
    setGame(gameFrom(setup, setting));
    return true;
  });

  const pick = (place: number) => setGame((was) => moved(was, place));
  const begin = (next: Partial<Setup>) => {
    const whole = { ...setup, ...next };
    setGame(newGame({ ...whole, odd: ((whole.odd - 1) % whole.coins) + 1 }));
  };
  const draw = () => begin({ odd: 1 + Math.floor(Math.random() * coins), heavy: Math.random() < 0.5 });
  const over = game.swinging || found;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={over || !shown} onClick={() => setGame(weighed)}>
            {p("weigh")}
          </Button>
          <Button variant="secondary" size="sm" disabled={over} onClick={() => setGame(laid(game, best(marks)))}>
            {p("best")}
          </Button>
          <RestartButton labels={{ restart: p("again") }} onClick={() => begin({})} />
          <IconAction icon={Shuffle} label={p("draw")} variant="secondary" disabled={setup.dodges} onClick={draw} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView scene={game} onPick={pick} />
            <figcaption className="space-y-2">
              <SceneKey shown={shown} />
              <p className="text-center text-caption text-muted">{p("caption")}</p>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <FirstChart setup={pile} placed={placed} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twelvecoins.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CoinButtons game={game} onPick={pick} />
          <DoneList game={game} />
          <Figures
            tiles={[
              { key: "cases", label: p("cases_tile"), value: casesLeft(marks), digits: 0 },
              { key: "more", label: p("more_tile"), value: fewest(marks), digits: 0 },
              { key: "bits", label: p("bits_tile"), value: shown?.bits, digits: 2, unit: "bit" },
              { key: "done", label: p("done_tile"), value: game.done.length, digits: 0 },
            ]}
          />
          <SliderField
            label={p("coins")}
            unit=""
            value={coins}
            min={COINS[0]}
            max={COINS[1]}
            step={1}
            digits={0}
            marks={[12]}
            hint={p("coins_hint")}
            onChange={(next) => begin({ coins: Math.round(Math.min(COINS[1], Math.max(COINS[0], next))) })}
          />
          <Switch
            label={p("spare")}
            description={p("spare_hint")}
            checked={spare}
            onCheckedChange={(on) => begin({ spare: on })}
          />
          <Switch
            label={p("dodges")}
            description={p("dodges_hint")}
            checked={setup.dodges}
            onCheckedChange={(on) => begin({ dodges: on })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
