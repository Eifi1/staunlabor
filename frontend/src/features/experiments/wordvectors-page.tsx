import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, Shuffle } from "lucide-react";
import { Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wordvectors";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CHESS_LINE,
  MOST_CHESS,
  RULES,
  TEXT,
  WORDS,
  reckon,
  type Reckoning,
  type Rule,
  type Setup,
  type Word,
} from "./simulate/wordvectors";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WordvectorsComputed, WordvectorsModel, WordvectorsTrick } from "./wordvectors-sections";
import { CountTable, LikenessView, WordMap, useWordNames } from "./wordvectors-views";

/** The question's three places, in its order. */
const PLACES = ["a", "b", "c"] as const;
type Place = (typeof PLACES)[number];

/** The questions the shuffle goes through, the page's own first; the last one comes out wrong. */
const EXAMPLES: readonly (readonly [Word, Word, Word])[] = [
  ["king", "man", "woman"],
  ["prince", "boy", "girl"],
  ["boy", "man", "king"],
  ["man", "boy", "prince"],
  ["girl", "prince", "king"],
];
/** What the bars' numbers mean: only with words taken away can a likeness be under 0. */
const BARS: Record<Rule, string> = { usual: "bars", open: "bars_open", alone: "bars_alone" };
/** The preview: another question every few seconds. */
const PREVIEW_S = 3;

const isWord = (value: unknown): value is Word => WORDS.some((word) => word === value);

/** The question with `word` in `place`; the word it takes the place of moves to where `word` stood, so that the three stay apart. */
function withWord(setup: Setup, place: Place, word: Word): Setup {
  const other = PLACES.find((one) => one !== place && setup[one] === word);
  return { ...setup, ...(other && { [other]: setup[place] }), [place]: word };
}

/** The example after the one shown; the first one for a question of the reader's own. */
function nextExample(setup: Setup): Setup {
  const now = EXAMPLES.findIndex(([a, b, c]) => a === setup.a && b === setup.b && c === setup.c);
  const [a, b, c] = EXAMPLES[(now + 1) % EXAMPLES.length];
  return { ...setup, a, b, c };
}

/**
 * King minus man plus woman (`experiments.wordvectors`): nine words of a small invented text become rows of counts, and the reader
 * adds and takes them away. Everything from the browser port (`simulate/wordvectors.ts`, held to the engine by `simulate.test.ts`).
 * No route; nothing stored or sent.
 */
export function WordvectorsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.wordvectors;
  const [here, setHere] = useState<Setup | null>(null);
  const setup = here ?? data ?? null;
  const found = useMemo(() => (setup ? reckon(setup) : null), [setup]);
  // A case's "Set it up": the question, the lines of chess and the rule.
  useCheckSetting("wordvectors", (asked) => {
    if (!setup) return false;
    const word = (place: Place) => (isWord(asked[place]) ? asked[place] : setup[place]);
    setHere({
      a: word("a"),
      b: word("b"),
      c: word("c"),
      chess: settingNumber(asked, "chess", setup.chess),
      rule: RULES.find((rule) => rule === asked.rule) ?? setup.rule,
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="wordvectors"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wordvectors.at.words")}</p>
          <p>{t("experiments.wordvectors.at.counts")}</p>
        </>
      }
      whatHappens={<WordvectorsModel />}
      computed={<WordvectorsComputed />}
      sweetSpot={setup ? <WordvectorsTrick chess={setup.chess} /> : null}
    >
      {!setup || !found || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ReckonCard setup={setup} found={found} start={data} onSetup={setHere} />
          <TextCard setup={setup} found={found} />
        </>
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  setup: Setup;
  found: Reckoning;
}

/** The question, its map and every word's likeness to the result. */
function ReckonCard({ setup, found, start, onSetup }: CardProps & { start: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { word, question } = useWordNames();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wordvectors.play.${key}`, values);
  const caption = "text-center text-caption text-muted";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => onSetup(nextExample(setup))}
          />
          <IconAction icon={RotateCcw} label={p("again")} variant="secondary" onClick={() => onSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <WordMap setup={setup} found={found} />
            <figcaption className={caption}>{p(setup.rule === "alone" ? "map_alone" : "map")}</figcaption>
          </figure>
          <Status setup={setup} found={found} />
          <figure className="space-y-1">
            <LikenessView setup={setup} found={found} />
            <figcaption className={caption}>{p(BARS[setup.rule], { question: question(setup) })}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {PLACES.map((place) => (
            <Select
              key={place}
              label={p(place)}
              value={setup[place]}
              onChange={(e) => isWord(e.target.value) && onSetup(withWord(setup, place, e.target.value))}
            >
              {WORDS.map((key) => (
                <option key={key} value={key}>
                  {word(key)}
                </option>
              ))}
            </Select>
          ))}
          <Select
            label={p("rule")}
            value={setup.rule}
            onChange={(e) => {
              const rule: Rule | undefined = RULES.find((one) => one === e.target.value);
              if (rule) onSetup({ ...setup, rule });
            }}
          >
            {RULES.map((rule) => (
              <option key={rule} value={rule}>
                {p(`rules.${rule}`)}
              </option>
            ))}
          </Select>
          <SliderField
            label={p("chess")}
            unit=""
            value={setup.chess}
            min={0}
            max={MOST_CHESS}
            step={1}
            digits={0}
            hint={p("chess_hint")}
            onChange={(v) => onSetup({ ...setup, chess: Math.min(MOST_CHESS, Math.max(0, Math.round(v))) })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line under the map: the answer, all of them where several are equally alike, and the word that was nearer but does not count. */
function Status({ setup, found }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { word, question } = useWordNames();
  const s = (key: string, values: Record<string, string>) => t(`experiments.wordvectors.status.${key}`, values);
  const asked: Word[] = [setup.a, setup.b, setup.c];
  const likenessOf = (key: Word) => found.likeness[WORDS.indexOf(key)];
  const most = likenessOf(found.answer);
  const best = WORDS.filter(
    (key) => Math.abs(likenessOf(key) - most) < 1e-9 && (setup.rule === "open" || !asked.includes(key)),
  );
  const line = s(setup.rule === "alone" ? "alone" : "answer", {
    question: question(setup),
    answer: best.map(word).join(", "),
    value: formatNumber(most, 2, locale),
  });
  const barred = setup.rule === "usual" && likenessOf(found.first) > most + 1e-9;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {line}
      {barred && ` ${s("barred", { first: word(found.first) })}`}
      {setup.rule === "open" && asked.includes(found.answer) && ` ${s("own", { first: word(found.answer) })}`}
    </p>
  );
}

/** What the reckoning is made of: its columns of counts, and the whole text they are counted in. */
function TextCard({ setup, found }: CardProps) {
  const { t } = useTranslation();
  const { word } = useWordNames();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.wordvectors.text.${key}`, values);
  const line = (own: string) =>
    own
      .split(" ")
      .map((near) => t(`experiments.wordvectors.near.${near}`))
      .join(" ");
  return (
    <WidgetCard title={w("title")} hint={w("hint")}>
      <CountTable setup={setup} found={found} />
      <p className="mt-4 text-sm text-secondary">{w("lines")}</p>
      <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 text-sm md:grid-cols-2">
        {WORDS.map((key) => (
          <li key={key}>
            <strong>{word(key)}</strong>: {TEXT[key].map(line).join(" / ")}
            {key === "king" &&
              setup.chess > 0 &&
              ` / ${w("chess", { times: String(setup.chess), line: line(CHESS_LINE) })}`}
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}

/** One question after the other on its map. */
export function WordvectorsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wordvectors;
  const clock = useRef(0);
  const [turn, setTurn] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTurn(Math.floor(clock.current / PREVIEW_S));
  });
  if (!start) return <PreviewPending />;
  const [a, b, c] = EXAMPLES[turn % EXAMPLES.length];
  const setup: Setup = { ...start, a, b, c };
  return <WordMap setup={setup} found={reckon(setup)} />;
}
