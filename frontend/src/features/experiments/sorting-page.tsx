import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SortingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sorting";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  apply,
  deal,
  events,
  figures,
  METHODS,
  ORDERS,
  questions,
  type Deck,
  type Event,
  type Order,
  type SortingFigures,
} from "./simulate/sorting";
import { ManyCard, type Many } from "./sorting-many";
import { SortingComputed, SortingModel, SortingTrick } from "./sorting-sections";
import { powerOfTen, RaceView, type Lane } from "./sorting-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.sorting.play.status",
  widest: {
    none: { k: "00" },
    some: { k: "000" },
  },
};

/** Everything the reader sets: the deck raced, and the many cards with their speed. */
interface Setup {
  deck: Deck;
  many: Many;
}

/** The deck slider's ends: up to a hundred cards, the bars still apart in a lane. */
const CARDS = { fewest: 2, most: 100 } as const;
/** How long the slowest lane takes at each pace, in seconds; a pace never under four questions a second. */
const PACES = [40, 15, 5] as const;
type Pace = (typeof PACES)[number];
const LEAST_RATE = 4;
/** The preview's pause on a finished race, in seconds. */
const PREVIEW_HOLD_S = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: SortingRequest): Setup {
  const { cards, order, seed, many, speed } = start;
  return { deck: { cards, order, seed }, many: { cards: many, speed } };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const order = ORDERS.find((o) => o === setting.order) ?? current.deck.order;
  return {
    deck: { cards: Math.round(n("cards", current.deck.cards)), order, seed: Math.round(n("seed", current.deck.seed)) },
    many: { cards: Math.round(n("many", current.many.cards)), speed: n("speed", current.many.speed) },
  };
}

/** One method's race: its steps, where each question stands among them, and how many. */
interface Track {
  steps: Event[];
  at: number[];
  total: number;
}

function trackOf(cards: readonly number[], method: (typeof METHODS)[number]): Track {
  const steps = events(method, cards);
  const at = steps.flatMap(([kind], i) => (kind === "compare" ? [i] : []));
  return { steps, at, total: questions(steps) };
}

/** A lane after `k` questions: the deck after the k-th and its moves, the two cards it compared. */
function laneAt(method: (typeof METHODS)[number], cards: readonly number[], track: Track, k: number): Lane {
  const asked = Math.min(k, track.total);
  if (asked === 0) return { method, cards, pair: null, asked, done: track.total === 0 };
  const done = asked >= track.total;
  const index = track.at[asked - 1];
  const before = apply(cards, track.steps.slice(0, index));
  const [, i, j] = track.steps[index];
  const after = apply(before, track.steps.slice(index, done ? track.steps.length : track.at[asked]));
  return { method, cards: after, pair: done ? null : [before[i], before[j]], asked, done };
}

/** The deck dealt, each method's track, the figures: kept while the deck stays. */
function useRace(deck: Deck) {
  const { cards: n, order, seed } = deck;
  const cards = useMemo(() => deal({ cards: n, order, seed }), [n, order, seed]);
  const tracks = useMemo(() => METHODS.map((m) => trackOf(cards, m)), [cards]);
  const shown = useMemo(() => figures({ cards: n, order, seed }), [n, order, seed]);
  const longest = Math.max(...tracks.map((tr) => tr.total));
  return { cards, tracks, shown, longest };
}

type Translate = (key: string, values?: Record<string, string>) => string;

/** The line under the controls: ready, who is done so far, or the fastest and the slowest. */
function statusOf(t: Translate, locale: string, shown: SortingFigures, k: number, longest: number): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.sorting.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const name = (i: number) => t(`experiments.sorting.methods.${METHODS[i]}`);
  if (k === 0) return s("ready", { n: n(shown.cards), wrong: n(shown.inversions) });
  if (k >= longest) {
    const fastest = shown.counts.indexOf(Math.min(...shown.counts));
    const slowest = shown.counts.indexOf(longest);
    return s("over", {
      first: name(fastest),
      fewest: n(shown.counts[fastest]),
      last: name(slowest),
      most: n(longest),
    });
  }
  const done = shown.counts.flatMap((c, i) => (c <= k ? [name(i)] : []));
  return done.length === 0 ? s("none", { k: n(k) }) : s("some", { k: n(k), done: done.join(", ") });
}

/**
 * Who sorts faster? (`experiments.sorting`): four methods sort the same deck
 * side by side, a question at a time, and a card of many cards gives their
 * means and times up to a billion — all from the browser port
 * (`simulate/sorting.ts`, held to the engine by `simulate.test.ts`). No route.
 * Nothing is held back: the race shows its counts as it runs.
 */
export function SortingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sorting as SortingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  // A check case's "Set it up": the deck and the many cards.
  useCheckSetting("sorting", (setting) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="sorting"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sorting.at.deck")}</p>
          <p>{t("experiments.sorting.at.methods")}</p>
          <p>{t("experiments.sorting.at.guess")}</p>
        </>
      }
      whatHappens={<SortingModel />}
      computed={<SortingComputed />}
      sweetSpot={<SortingTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RaceCard deck={setup.deck} onDeck={(deck) => setSetup({ ...setup, deck })} />
          <ManyCard many={setup.many} onMany={(many) => setSetup({ ...setup, many })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The deck's order and the race's pace, above the views. */
function Choices(props: { deck: Deck; onDeck: (next: Deck) => void; pace: Pace; onPace: (next: Pace) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sorting.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("order")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={props.deck.order}
        onChange={(order: Order) => props.onDeck({ ...props.deck, order })}
        options={ORDERS.map((o) => ({ value: o, label: p(`orders.${o}`) }))}
      />
      <SpeedToggle
        speeds={PACES}
        value={props.pace}
        onChange={props.onPace}
        label={p("pace")}
        labelOf={(s) => p(`paces.${s}`)}
      />
    </div>
  );
}

/** The cards slider, the status and the figures, in the column beside the views. */
function Controls({
  deck,
  onDeck,
  shown,
  status,
}: Readonly<{
  deck: Deck;
  onDeck: (next: Deck) => void;
  shown: SortingFigures;
  status: string;
}>) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sorting.play.${key}`, o);
  // n! itself up to a million orders, as a power of ten beyond (100! has 158 digits).
  const power = Math.floor(shown.orders_log10);
  const orders =
    power < 6
      ? formatNumber(Math.round(10 ** shown.orders_log10), 0, locale)
      : `${formatNumber(10 ** (shown.orders_log10 - power), 2, locale)}·${powerOfTen(power)}`;
  return (
    <>
      <SliderField
        label={p("cards")}
        unit=""
        value={deck.cards}
        min={CARDS.fewest}
        max={CARDS.most}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("cards_hint")}
        onChange={(v) => onDeck({ ...deck, cards: Math.round(clamp(v, CARDS.fewest, CARDS.most)) })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "bits", label: p("bits"), value: shown.bits, digits: 1, note: p("orders_note", { orders }) },
          { key: "bound", label: p("bound"), value: shown.bound, digits: 0 },
          { key: "wrong", label: p("wrong"), value: shown.inversions, digits: 0 },
          ...METHODS.map((m, i) => ({
            key: m,
            label: p("mean", { method: t(`experiments.sorting.methods.${m}`) }),
            value: shown.means[i],
            digits: 1,
            note: p("worst", { most: formatNumber(shown.worst[i], 0, locale) }),
          })),
        ]}
      />
    </>
  );
}

function RaceCard({ deck, onDeck }: { deck: Deck; onDeck: (next: Deck) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { cards, tracks, shown, longest } = useRace(deck);
  const { running, setRunning } = useRunning({ initially: false });
  const [pace, setPace] = useState<Pace>(PACES[1]);
  // The race's step belongs to its deck: another deck starts afresh.
  const [held, setHeld] = useState({ cards, k: 0 });
  const k = held.cards === cards ? held.k : 0;
  const setK = (next: number) => setHeld({ cards, k: next });
  const clock = useRef(0);
  const over = k >= longest;

  useFrameLoop(running && !over, (dt) => {
    clock.current += dt * Math.max(LEAST_RATE, longest / pace);
    const steps = Math.floor(clock.current);
    if (steps < 1) return;
    clock.current -= steps;
    if (k + steps >= longest) setRunning(false);
    setK(Math.min(longest, k + steps));
  });

  /** ▶ runs the race on; for a reader who asked for reduced motion it runs to the end at once. */
  const run = (go: boolean) => {
    clock.current = 0;
    if (go && !startsRunning()) setK(longest);
    else setRunning(go);
  };
  const change = (next: Deck) => {
    setRunning(false);
    onDeck(next);
  };
  const lanes = METHODS.map((m, i) => laneAt(m, cards, tracks[i], k));
  const p = (key: string) => t(`experiments.sorting.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={k > 0} disabled={over} />
          <RestartButton
            labels={{ restart: p("again") }}
            disabled={k === 0}
            onClick={() => {
              setRunning(false);
              setK(0);
            }}
          />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => change({ ...deck, order: "shuffled", seed: (deck.seed + 1) >>> 0 })}
          />
          <Button variant="secondary" size="sm" disabled={over} onClick={() => setK(k + 1)}>
            {p("step")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices deck={deck} onDeck={change} pace={pace} onPace={setPace} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RaceView lanes={lanes} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls deck={deck} onDeck={change} shown={shown} status={statusOf(t, locale, shown, k, longest)} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The page's deck raced over and over, each race held a moment at its end, for the overview. */
export function SortingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sorting as SortingRequest | undefined;
  return start ? <SortingPreviewPlay deck={startOf(start).deck} paused={paused} /> : <PreviewPending />;
}

function SortingPreviewPlay({ deck, paused }: { deck: Deck; paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  const { cards, tracks, longest } = useRace(deck);
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const rate = Math.max(LEAST_RATE, longest / PACES[2]);
  const k = Math.min(longest, Math.floor((time % (longest / rate + PREVIEW_HOLD_S)) * rate));
  return <RaceView lanes={METHODS.map((m, i) => laneAt(m, cards, tracks[i], k))} />;
}
