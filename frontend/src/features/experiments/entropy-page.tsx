import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EntropyRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CoinCard } from "./entropy-coin";
import { EntropyComputed, EntropyModel, EntropyTrick } from "./entropy-sections";
import { BitsText, BitsView, shownSymbol, TreeView, WordChips } from "./entropy-views";
import { CHECKS } from "./checks/entropy";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  checkChoice,
  cleanText,
  codeOf,
  MOST_CHARACTERS,
  SOURCES,
  TABLES,
  tally,
  textFigures,
  type Code,
  type Source,
  type TextFigures,
} from "./simulate/entropy";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the start's choices, and the text, null while
 *  it is the language's own sentence. */
interface Setup {
  choice: EntropyRequest;
  text: string | null;
}

/** The tree builds itself in this many seconds, but no slower than this many joins a second. */
const BUILD_S = 9;
const LEAST_JOINS = 1;
/** The preview: the tree built in six seconds, then whole for two. */
const PREVIEW = { build: 6, rest: 2 };

/** The setup a check case asks for, over the reader's: a text or a table, the coin and its block. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const { choice } = current;
  return {
    choice: {
      source: SOURCES.find((s) => s === setting.source) ?? choice.source,
      share: settingNumber(setting, "share", choice.share),
      block: Math.round(settingNumber(setting, "block", choice.block)),
    },
    text: typeof setting.text === "string" ? setting.text : current.text,
  };
}

/** The setup's text, cleaned, and its code: none for a text without a character. */
function useCode(setup: Setup | null): { text: string; code: Code | null } {
  const { t } = useTranslation();
  const source = setup?.choice.source ?? null;
  const text = cleanText(setup?.text ?? t("experiments.entropy.play.sample"));
  const code = useMemo(() => {
    if (!source) return null;
    const table = source === "text" ? tally(text) : TABLES[source];
    return table.length ? codeOf(table) : null;
  }, [source, text]);
  return { text, code };
}

/**
 * How much is in a message (`experiments.entropy`): a text's characters, or a
 * table's, joined into Huffman's tree, the words it gives them and the bits
 * they take against the entropy; and a bent coin's tosses, several to a word.
 * From the browser port (`simulate/entropy.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults, and what
 * the reader types never leaves the page. Nothing is held back: the answer is
 * the reader's own text's, shown as it is typed.
 */
export function EntropyPage() {
  const defaults = useExperimentsDefaults();
  const { t } = useTranslation();
  const start = (defaults.data?.entropy as EntropyRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { choice: start, text: null } : null);
  const { code } = useCode(setup);
  return (
    <ExhibitFrame
      exhibit="entropy"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.entropy.at.cards")}</p>
          <p>{t("experiments.entropy.at.mobile")}</p>
          <p>{t("experiments.entropy.at.history")}</p>
        </>
      }
      whatHappens={<EntropyModel />}
      computed={<EntropyComputed />}
      sweetSpot={<EntropyTrick code={code} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <EntropyPlay setup={setup} onSetup={setSetup} />
          <CoinCard setup={setup.choice} onSetup={(choice) => setSetup({ ...setup, choice })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The sentence's tree building itself, again and again, for the overview. */
export function EntropyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.entropy as EntropyRequest | undefined;
  return start ? <EntropyPlay setup={{ choice: start, text: null }} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** A node by the characters that hang from it, the first few of them. */
function nameOf(code: Code, node: number): string {
  const under = (i: number): string[] => {
    const k = code.symbols.length;
    if (i < k) return [shownSymbol(code.symbols[i])];
    return [...under(code.merges[i - k].left), ...under(code.merges[i - k].right)];
  };
  const names = under(node);
  const joint = code.symbols.some((s) => s.length > 1) ? " " : "";
  return names.slice(0, 6).join(joint) + (names.length > 6 ? "…" : "");
}

/** What the reader is told: the step the tree is at, or what the whole of it saves. */
function statusOf(say: Say, code: Code | null, built: number, takes: TextFigures | null, locale: string): string {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (!code) return say("empty");
  if (code.symbols.length === 1) return say("single", { a: shownSymbol(code.symbols[0]) });
  if (built === 0) return say("apart", { k: n(code.symbols.length) });
  if (built < code.merges.length) {
    const m = code.merges[built - 1];
    return say("joined", {
      i: n(built),
      all: n(code.merges.length),
      a: nameOf(code, m.left),
      b: nameOf(code, m.right),
      share: n((100 * m.weight) / code.total, 1),
    });
  }
  if (takes) {
    return say("text", {
      n: n(takes.characters),
      k: n(takes.kinds),
      utf8: n(takes.utf8),
      huffman: n(takes.huffman),
      least: n(takes.least, 1),
    });
  }
  return say("table", { k: n(code.symbols.length), even: n(code.even), mean: n(code.mean, 3), h: n(code.entropy, 3) });
}

/** The figures of a text's bits, or of a table's bits a character. */
function tilesOf(p: Say, code: Code, takes: TextFigures | null, locale: string): Tile[] {
  const entropy: Tile = { key: "entropy", label: p("entropy_tile"), value: code.entropy, digits: 3, unit: "bit" };
  const mean: Tile = { key: "mean", label: p("mean_tile"), value: code.mean, digits: 3, unit: "bit" };
  if (!takes) {
    return [
      entropy,
      mean,
      { key: "even", label: p("even_tile"), value: code.even, digits: 0, unit: "bit" },
      { key: "kinds", label: p("kinds_tile"), value: code.symbols.length, digits: 0 },
    ];
  }
  const table = formatNumber(takes.table, 0, locale);
  return [
    entropy,
    mean,
    {
      key: "huffman",
      label: p("huffman_tile"),
      value: takes.huffman,
      digits: 0,
      unit: "bit",
      note: p("table_note", { table }),
    },
    {
      key: "utf8",
      label: p("utf8_tile"),
      value: takes.utf8,
      digits: 0,
      unit: "bit",
      note: p("even_note", { even: formatNumber(takes.even, 0, locale) }),
    },
  ];
}

/** What stands on the page: a text to type, or a table to pick. */
function Choices({ setup, text, onSetup }: { setup: Setup; text: string; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.entropy.play.${key}`, o);
  const { choice } = setup;
  return (
    <div className="space-y-3">
      <Select
        label={p("source")}
        value={choice.source}
        onChange={(e) => {
          const source = SOURCES.find((s) => s === e.target.value) as Source | undefined;
          if (source) onSetup({ ...setup, choice: { ...choice, source } });
        }}
      >
        {SOURCES.map((s) => (
          <option key={s} value={s}>
            {t(`experiments.entropy.sources.${s}`)}
          </option>
        ))}
      </Select>
      {choice.source === "text" ? (
        <Input
          label={p("text")}
          value={text}
          hint={p(setup.text === null ? "sample_hint" : "text_hint", { most: String(MOST_CHARACTERS) })}
          onChange={(e) => onSetup({ ...setup, text: cleanText(e.target.value) })}
        />
      ) : (
        <p className="text-caption text-muted">{t(`experiments.entropy.credits.${choice.source}`)}</p>
      )}
    </div>
  );
}

/** The words, the picked character's own line, the status and the figures. */
function Findings(props: {
  code: Code | null;
  built: number;
  takes: TextFigures | null;
  picked: number;
  onPick: (index: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { code, picked } = props;
  const p = (key: string, o?: Record<string, string>) => t(`experiments.entropy.play.${key}`, o);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), code, props.built, props.takes, locale)}
      </p>
      {code && (
        <>
          <Figures tiles={tilesOf(p, code, props.takes, locale)} />
          <div className="space-y-2">
            <WordChips code={code} picked={picked} onPick={props.onPick} />
            <p className="text-caption text-secondary">
              {t("experiments.entropy.words.picked", {
                a: shownSymbol(code.symbols[picked]),
                share: formatNumber((100 * code.weights[picked]) / code.total, 2, locale),
                ideal: formatNumber(code.ideal[picked], 2, locale),
                bits: formatNumber(code.words[picked].length, 0, locale),
              })}
            </p>
          </div>
        </>
      )}
    </>
  );
}

/** How far the tree is built: `null` whole, else the pairs joined so far and a part of the next. */
function useBuild(joins: number) {
  const [progress, setProgress] = useState<number | null>(null);
  const built = progress === null ? joins : Math.min(joins, Math.floor(progress));
  /** `more` joins further, from nothing if it was whole; whether it still has some to go. */
  const go = (more: number): boolean => {
    const next = (built >= joins ? 0 : (progress ?? 0)) + more;
    setProgress(next >= joins ? null : next);
    return next < joins;
  };
  return { built, go, to: setProgress };
}

function EntropyPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { text, code } = useCode(setup);
  const joins = code?.merges.length ?? 0;
  const { built, go, to } = useBuild(joins);
  const [clock, setClock] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  useFrameLoop(running, (dt) => {
    if (preview) setClock((c) => (c + dt) % (PREVIEW.build + PREVIEW.rest));
    else if (!go(dt * Math.max(LEAST_JOINS, joins / BUILD_S))) setRunning(false);
  });

  /** A new text, table or coin: its tree whole. */
  const set = (next: Setup) => {
    if (next.choice.source !== setup.choice.source || next.text !== setup.text) {
      to(null);
      setRunning(false);
      setPicked(null);
    }
    onSetup?.(next);
  };

  // A check case's "Set it up": its text or table, or its coin and block.
  useCheckSetting("entropy", (setting) => {
    if (preview || !onSetup) return false;
    set(setupFrom(setup, setting));
    return true;
  });

  const index = Math.max(0, code?.symbols.indexOf(picked ?? "") ?? 0);
  if (preview || !onSetup) {
    const grown = Math.min(joins, Math.floor((clock / PREVIEW.build) * (joins + 1)));
    return code && <TreeView code={code} built={grown} picked={0} />;
  }

  checkChoice(setup.choice);
  const p = (key: string) => t(`experiments.entropy.play.${key}`);
  const takes = code && setup.choice.source === "text" ? textFigures(text, code) : null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={built > 0 && built < joins}
            disabled={joins === 0}
          />
          <RestartButton labels={{ restart: p("apart") }} disabled={joins === 0} onClick={() => to(0)} />
          <Button variant="secondary" size="sm" aria-label={p("step")} disabled={joins === 0} onClick={() => go(1)}>
            +1
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} text={text} onSetup={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          {code && (
            <figure className="space-y-2">
              <TreeView code={code} built={built} picked={index} onPick={(i) => setPicked(code.symbols[i])} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.entropy.tree.caption")}
              </figcaption>
            </figure>
          )}
          {code && takes && (
            <figure className="space-y-2">
              <BitsView text={text} code={code} even={takes.even} huffman={takes.huffman} least={takes.least} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.entropy.bits.caption")}
              </figcaption>
              <BitsText text={text} code={code} />
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <Findings
            code={code}
            built={built}
            takes={takes}
            picked={index}
            onPick={(i) => setPicked(code!.symbols[i])}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
