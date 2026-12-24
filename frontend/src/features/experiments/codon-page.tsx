import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CodonRequest } from "@/shared/types/experiments";
import { Figures, Param, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { LotteryCard } from "./codon-lottery";
import { CodonComputed, CodonModel, CodonTrick } from "./codon-sections";
import { StrandView, TableView } from "./codon-views";
import { CHECKS } from "./checks/codon";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  changed,
  checkSetup,
  compare,
  doubled,
  FIRST_PLACE,
  LEAST_LETTERS,
  LETTERS,
  lost,
  meaning,
  MOST_LETTERS,
  read,
  STOP,
  STRAND,
  tally,
  WORD,
  type Outcome,
  type Reading,
} from "./simulate/codon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the strand is read, in words a second. */
const WORDS_S = 2.5;
/** The preview: the strand read in six seconds, then its chain whole for two; it starts half way. */
const PREVIEW = { build: 6, rest: 2, start: 3 };

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: CodonRequest, setting: CheckSetting): CodonRequest {
  return {
    strand: typeof setting.strand === "string" ? setting.strand : current.strand,
    place: Math.round(settingNumber(setting, "place", current.place)),
    rounds: Math.round(settingNumber(setting, "rounds", current.rounds)),
  };
}

/**
 * Three letters, one building block (`experiments.codon`): the start of a
 * real strand read in words of three, a letter of it changed, lost or doubled,
 * what becomes of the chain, the table of all words; and codes dealt out at
 * random against the real one. From the browser port (`simulate/codon.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults. Nothing is held back: every answer is a button's.
 */
export function CodonPage() {
  const defaults = useExperimentsDefaults();
  const { t } = useTranslation();
  const [chosen, setSetup] = useState<CodonRequest | null>(null);
  const setup = chosen ?? (defaults.data?.codon as CodonRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="codon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.codon.at.strand")}</p>
          <p>{t("experiments.codon.at.typo")}</p>
          <p>{t("experiments.codon.at.history")}</p>
        </>
      }
      whatHappens={<CodonModel />}
      computed={<CodonComputed />}
      sweetSpot={<CodonTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CodonPlay setup={setup} onSetup={setSetup} />
          <LotteryCard rounds={setup.rounds} onRounds={(rounds) => setSetup({ ...setup, rounds })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The strand read word by word, again and again, for the overview. */
export function CodonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = (defaults.data?.codon as CodonRequest | undefined) ?? null;
  return setup ? <PreviewPlay strand={setup.strand} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ strand, paused }: { strand: string } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW.start);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (PREVIEW.build + PREVIEW.rest)));
  const reading = read(strand);
  const count = reading.words.length;
  const built = Math.min(count, Math.floor((clock / PREVIEW.build) * (count + 1)));
  return <StrandView strand={strand} reading={reading} outcome={compare(strand)} built={built} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the word just read, or what the whole chain has become. */
function statusOf(
  say: Say,
  nameOf: (block: string) => string,
  n: (value: number) => string,
  now: { strand: string; reading: Reading; outcome: Outcome; built: number },
): string {
  const { strand, reading, outcome, built } = now;
  const { words } = reading;
  if (built === 0) return say("start");
  if (built < words.length) {
    const word = words[built - 1];
    return say("reading", { i: n(built), word, block: nameOf(meaning(word)) });
  }
  if (strand === STRAND) return say("original", { n: n(outcome.chain.length) });
  if (outcome.stopped) {
    const said = { i: n(words.length), word: words[words.length - 1], n: n(outcome.chain.length) };
    return say(outcome.shifted ? "shift_stop" : "stop", said);
  }
  if (!outcome.gone && !outcome.fresh) return say("same", { n: n(outcome.chain.length) });
  if (outcome.shifted) return say("shift", { n: n(outcome.front) });
  if (outcome.gone.length === 1 && outcome.fresh.length === 1) {
    return say("one", { i: n(outcome.front + 1), new: nameOf(outcome.fresh), old: nameOf(outcome.gone) });
  }
  return say("several", {
    front: n(outcome.front),
    back: n(outcome.back),
    fresh: n(outcome.fresh.length),
    gone: n(outcome.gone.length),
  });
}

/** How far the strand is read: `null` whole, else the words read so far and a part of the next. */
function useBuild(words: number) {
  const [progress, setProgress] = useState<number | null>(null);
  const built = progress === null ? words : Math.min(words, Math.floor(progress));
  /** `more` words further, from nothing if it was whole; whether it still has some to go. */
  const go = (more: number): boolean => {
    const next = (built >= words ? 0 : (progress ?? 0)) + more;
    setProgress(next >= words ? null : next);
    return next < words;
  };
  return { built, go, to: setProgress };
}

/** Which letter, what becomes of it: another one, gone, or there twice. */
function Letters({ setup, onSetup }: { setup: CodonRequest; onSetup: (next: CodonRequest) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.codon.play.${key}`);
  const { strand, place } = setup;
  const set = (next: string) => onSetup({ ...setup, strand: next, place: Math.min(place, next.length) });
  return (
    <div className="space-y-3">
      <Param
        label={p("place")}
        unit=""
        value={place}
        min={FIRST_PLACE}
        max={strand.length}
        step={1}
        digits={0}
        hint={p("place_hint")}
        // A number typed past the slider's end counts as its end: the engine refuses it.
        onChange={(v) => onSetup({ ...setup, place: Math.min(strand.length, Math.max(FIRST_PLACE, Math.round(v))) })}
      />
      <ToggleGroup
        label={p("letter")}
        labelPlacement="above"
        size="sm"
        value={strand[place - 1]}
        onChange={(letter: string) => set(changed(strand, place, letter))}
        options={[...LETTERS].map((letter) => ({ value: letter, label: letter }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={strand.length <= LEAST_LETTERS}
          onClick={() => set(lost(strand, place))}
        >
          {p("lose")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={strand.length >= MOST_LETTERS}
          onClick={() => set(doubled(strand, place))}
        >
          {p("double")}
        </Button>
      </div>
    </div>
  );
}

/** The table round the word looked at, and in words what its nine wrong letters do. */
function TableFigure({ word }: { word: string | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const mistakes = word ? tally(word) : null;
  return (
    <figure className="space-y-2">
      <TableView word={word} />
      <figcaption className="space-y-1 text-center text-caption text-muted">
        {word && mistakes && (
          <p className="font-medium text-primary">
            {t("experiments.codon.table.word", {
              word,
              block: t(`experiments.codon.blocks.${meaning(word) === STOP ? "stop" : meaning(word)}`),
              same: n(mistakes.same),
              other: n(mistakes.other),
              stop: n(mistakes.stop),
            })}
          </p>
        )}
        <p>{t("experiments.codon.table.caption")}</p>
      </figcaption>
    </figure>
  );
}

function tilesOf(p: Say, outcome: Outcome, word: string | null, n: (value: number) => string): Tile[] {
  return [
    { key: "chain", label: p("chain_tile"), value: outcome.chain.length, digits: 0 },
    {
      key: "kept",
      label: p("kept_tile"),
      value: outcome.front + outcome.back,
      digits: 0,
      note: p("kept_note", { n: n(read(STRAND).chain.length) }),
    },
    {
      key: "silent",
      label: p("silent_tile"),
      value: word ? tally(word).same : null,
      digits: 0,
      note: p("silent_note"),
    },
  ];
}

function CodonPlay({ setup, onSetup }: { setup: CodonRequest; onSetup: (next: CodonRequest) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  checkSetup(setup);
  const { strand, place } = setup;
  const reading = read(strand);
  const outcome = compare(strand);
  const words = reading.words.length;
  const { built, go, to } = useBuild(words);

  useFrameLoop(running, (dt) => {
    if (!go(dt * WORDS_S)) setRunning(false);
  });

  /** Another strand: its chain whole. A mere look at another letter leaves the reading alone. */
  const set = (next: CodonRequest) => {
    if (next.strand !== strand) {
      to(null);
      setRunning(false);
    }
    onSetup(next);
  };

  // A check case's "Set it up": its strand, the letter looked at, the rounds of random codes.
  useCheckSetting("codon", (setting) => {
    to(null);
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.codon.play.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const nameOf = (block: string) => t(`experiments.codon.blocks.${block === STOP ? "stop" : block}`);
  const start = WORD * Math.floor((place - 1) / WORD);
  const word = start + WORD <= strand.length ? strand.slice(start, start + WORD) : null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={built > 0 && built < words} />
          <RestartButton
            labels={{ restart: p("original") }}
            disabled={strand === STRAND && built === words}
            onClick={() => {
              to(null);
              setRunning(false);
              onSetup({ ...setup, strand: STRAND, place: Math.min(place, STRAND.length) });
            }}
          />
          <Button variant="secondary" size="sm" aria-label={p("step")} onClick={() => go(1)}>
            +1
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Letters setup={setup} onSetup={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StrandView
              strand={strand}
              reading={reading}
              outcome={outcome}
              built={built}
              place={place}
              onPlace={(at) => set({ ...setup, place: at })}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.codon.strand.caption")}
            </figcaption>
          </figure>
          <TableFigure word={word} />
        </div>
        <div className={SIDE.column}>
          <p className="min-h-10 text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), nameOf, n, { strand, reading, outcome, built })}
          </p>
          <Figures tiles={tilesOf(p, outcome, word, n)} />
        </div>
      </div>
    </WidgetCard>
  );
}
