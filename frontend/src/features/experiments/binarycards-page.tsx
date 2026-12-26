import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { BinarycardsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BinarycardsComputed, BinarycardsModel, BinarycardsTrick } from "./binarycards-sections";
import { CardsView, SumView } from "./binarycards-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/binarycards";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { FEWEST, figures, firsts, MOST, type CardFigures, type Setup } from "./simulate/binarycards";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Who has the number: the reader, who taps the cards, or the page's slider, with nothing secret. */
type Mode = "mine" | "given";
const MODES: readonly Mode[] = ["mine", "given"];

/** The preview: these numbers, a card every so many seconds, then a rest. */
const PREVIEW = { numbers: [37, 13, 54, 27], card_s: 0.5, rest_s: 2.5 } as const;

const wholeWithin = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));

/**
 * The cards that know your number (`experiments.binarycards`): six cards with 32 numbers each; the first numbers of the cards on which
 * a number stands add up to it. From the browser port (`simulate/binarycards.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing the reader taps is stored or sent.
 */
export function BinarycardsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.binarycards as BinarycardsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="binarycards"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.binarycards.at.cards")}</p>
          <p>{t("experiments.binarycards.at.here")}</p>
        </>
      }
      whatHappens={<BinarycardsModel />}
      computed={<BinarycardsComputed />}
      sweetSpot={<BinarycardsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BinarycardsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One number after the other found, card by card, for the overview. */
export function BinarycardsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.binarycards as BinarycardsRequest | undefined;
  return start ? <CardsTour start={start} paused={paused} /> : <PreviewPending />;
}

function CardsTour({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  // It opens on the first number found, which is also the still.
  const [clock, setClock] = useState(start.cards * PREVIEW.card_s);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const { numbers, card_s, rest_s } = PREVIEW;
  const round = start.cards * card_s + rest_s;
  const number = numbers[Math.floor(clock / round) % numbers.length];
  const asked = Math.floor((clock % round) / card_s);
  const { told } = figures({ ...start, number });
  // The first `asked` cards have had their answer.
  const answered = firsts(start.cards).slice(0, asked);
  return (
    <CardsView
      cards={start.cards}
      told={told.filter((first) => answered.includes(first))}
      number={asked >= start.cards ? number : null}
    />
  );
}

/** What the reader set: the cards he tapped, as the sum of their first numbers, and whether the page has named it. */
function useCards(start: Setup) {
  const [mode, setMode] = useState<Mode>("mine");
  const [given, setGiven] = useState<Setup>(start);
  const [tapped, setTapped] = useState(0);
  const [named, setNamed] = useState(false);
  /** Other cards tapped: whatever the page had named no longer holds. */
  const tap = (next: number) => {
    setTapped(next);
    setNamed(false);
  };
  /** More or fewer cards: the number stays on them, and a mistake on a card that is gone goes with it. */
  const deal = (cards: number) => {
    const largest = 2 ** cards - 1;
    setGiven({
      cards,
      number: Math.min(given.number, largest),
      slip: firsts(cards).includes(given.slip) ? given.slip : 0,
    });
    tap(0);
  };
  const mine = tapped > 0 ? figures({ cards: given.cards, number: tapped, slip: 0 }) : null;
  return { mode, setMode, given, setGiven, tapped, tap, named, setNamed, deal, mine, shown: figures(given) };
}
type Cards = ReturnType<typeof useCards>;

/** What the reader is told: what to do, the number the page names, or what the cards told add up to. */
function useStatus({ mode, given, named, mine, shown }: Cards): string {
  const { t } = useTranslation();
  const s = (key: string, values: Record<string, string>) => t(`experiments.binarycards.play.status.${key}`, values);
  const list = (told: readonly number[]) => told.join(", ");
  if (mode === "mine") {
    if (!mine) return s("think", { largest: String(shown.largest) });
    if (!named) return s("tapped", { told: list(mine.told) });
    return s("named", { found: String(mine.found) });
  }
  const values = { number: String(given.number), found: String(shown.found), told: list(shown.told) };
  if (given.slip === 0) return s(shown.told.length === 1 ? "single" : "sum", values);
  return s(shown.found === 0 ? "nothing" : "wrong", { ...values, slip: String(given.slip) });
}

/** How many cards; with nothing secret the number too, and which card is told wrongly. */
function CardControls({ state }: { state: Cards }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.binarycards.play.${key}`);
  const { mode, given, setGiven, deal, shown } = state;
  return (
    <>
      <SliderField
        label={p("cards")}
        unit=""
        value={given.cards}
        min={FEWEST}
        max={MOST}
        step={1}
        digits={0}
        hint={p("cards_hint")}
        onChange={(v) => deal(wholeWithin(v, FEWEST, MOST))}
      />
      {mode === "given" && (
        <>
          <SliderField
            label={p("number")}
            unit=""
            value={given.number}
            min={1}
            max={shown.largest}
            step={1}
            digits={0}
            hint={p("number_hint")}
            onChange={(v) => setGiven({ ...given, number: wholeWithin(v, 1, shown.largest) })}
          />
          <ToggleGroup
            label={p("slip")}
            labelPlacement="above"
            overflow="wrap"
            size="sm"
            value={String(given.slip)}
            onChange={(slip: string) => setGiven({ ...given, slip: Number(slip) })}
            options={[0, ...firsts(given.cards)].map((first) => ({
              value: String(first),
              label: first === 0 ? p("slip_none") : String(first),
            }))}
          />
        </>
      )}
    </>
  );
}

/** The set of cards in figures, and with a number known how it stands on them; by how much the sum misses it only where the page
 *  knows the number itself. */
function CardTiles({ shown, known, secret }: { shown: CardFigures; known: CardFigures | null; secret: boolean }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number) => ({
    key,
    label: t(`experiments.binarycards.play.tiles.${key}`),
    value,
    digits: 0,
  });
  return (
    <Figures
      tiles={[
        tile("largest", shown.largest),
        tile("each", shown.each),
        ...(known
          ? [
              tile("found", known.found),
              ...(secret ? [] : [tile("off", known.off)]),
              tile("count", known.count),
              tile("alike", known.alike),
            ]
          : []),
      ]}
    />
  );
}

/** The card's row of buttons: naming the number and laying the cards back, or another number. */
function CardActions({ state }: { state: Cards }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.binarycards.play.${key}`);
  const { mode, given, setGiven, tapped, tap, named, setNamed, shown } = state;
  if (mode === "given") {
    const draw = () => setGiven({ ...given, number: 1 + Math.floor(Math.random() * shown.largest) });
    return <IconAction icon={Dices} label={p("draw")} variant="secondary" onClick={draw} />;
  }
  return (
    <>
      <Button size="sm" disabled={tapped === 0 || named} onClick={() => setNamed(true)}>
        {p("name")}
      </Button>
      <RestartButton onClick={() => tap(0)} />
    </>
  );
}

function BinarycardsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.binarycards.play.${key}`);
  const state = useCards(start);
  const { mode, setMode, given, setGiven, tapped, tap, named, mine, shown } = state;
  const says = useStatus(state);

  useCheckSetting("binarycards", (setting) => {
    setGiven({
      cards: settingNumber(setting, "cards", given.cards),
      number: settingNumber(setting, "number", given.number),
      slip: settingNumber(setting, "slip", given.slip),
    });
    tap(0);
    setMode("given");
    return true;
  });

  const secret = mode === "mine";
  const known = secret ? (named ? mine : null) : shown;
  // A card's first number stands in the sum of the cards tapped or it does not: a tap adds it or takes it away.
  const turn = (first: number) => tap(mine?.told.includes(first) ? tapped - first : tapped + first);
  return (
    <WidgetCard title={p("title")} hint={p("hint")} actions={<CardActions state={state} />}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            overflow="wrap"
            size="sm"
            value={mode}
            onChange={setMode}
            options={MODES.map((value) => ({ value, label: p(`modes.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {secret ? (
              <CardsView
                cards={given.cards}
                told={mine?.told ?? []}
                number={named && mine ? mine.found : null}
                onTap={turn}
              />
            ) : (
              <CardsView cards={given.cards} told={shown.told} number={given.number} slip={given.slip} />
            )}
            <figcaption className="text-center text-caption text-muted">{p("cards_caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <SumView cards={given.cards} told={known?.told ?? null} number={secret ? null : given.number} />
            <figcaption className="text-center text-caption text-muted">{p("sum_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <CardControls state={state} />
          <CardTiles shown={shown} known={known} secret={secret} />
        </div>
      </div>
    </WidgetCard>
  );
}
