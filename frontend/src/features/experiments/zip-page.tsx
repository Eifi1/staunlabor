import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ZipRequest } from "@/shared/types/experiments";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, Param, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/zip";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bytesOf,
  checkChoice,
  cleanText,
  dataOf,
  figures,
  MOST_BACK,
  MOST_CHARACTERS,
  pack,
  SAMPLES,
  SOURCES,
  unpack,
  type Figures as Sizes,
  type Packed,
} from "./simulate/zip";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { AgainCard } from "./zip-again";
import { ZipComputed, ZipModel, ZipTrick } from "./zip-sections";
import { Bars, FileLine, lettersOf, TextView, type Letter } from "./zip-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.zip.play.status",
  widest: {
    letter: { i: "00" },
    pointer: { back: "00", length: "00" },
  },
};

/** Everything the reader sets: the start's choices, and the text, null while
 *  it is the language's own. */
interface Setup {
  choice: ZipRequest;
  text: string | null;
}

/** The text is put together again in this many seconds, but no slower than this many tokens a second. */
const BUILD_S = 10;
const LEAST_TOKENS = 2;
/** The preview: the text put together in six seconds, then whole for two. */
const PREVIEW = { build: 6, rest: 2 };

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    choice: {
      source: SOURCES.find((s) => s === setting.source) ?? current.choice.source,
      back: Math.round(settingNumber(setting, "back", current.choice.back)),
    },
    text: typeof setting.text === "string" ? setting.text : current.text,
  };
}

/** What the page draws of a text: its letters, its bytes, its file; no file for an empty one. */
interface Content {
  text: string;
  letters: Letter[];
  data: number[];
  file: Packed | null;
}

/** The setup's text, cleaned, and its file. */
function useContent(setup: Setup | null): Content {
  const { t } = useTranslation();
  const source = setup?.choice.source ?? "text";
  const text = source === "text" ? cleanText(setup?.text ?? t("experiments.zip.play.sample")) : SAMPLES[source];
  const back = setup?.choice.back ?? MOST_BACK;
  return useMemo(() => {
    const data = dataOf(text);
    return { text, letters: lettersOf(text), data, file: data.length ? pack(data, back) : null };
  }, [text, back]);
}

/**
 * Shorter without loss (`experiments.zip`): a text's file as Deflate writes
 * it, its repeats as pointers and the rest in short words, put together again
 * piece by piece; what each trick saves; and the file packed again and again.
 * From the browser port (`simulate/zip.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults, and what
 * the reader types never leaves the page. Nothing is held back: the answer is
 * the reader's own text's, shown as it is typed.
 */
export function ZipPage() {
  const defaults = useExperimentsDefaults();
  const { t } = useTranslation();
  const start = (defaults.data?.zip as ZipRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { choice: start, text: null } : null);
  const content = useContent(setup);
  return (
    <ExhibitFrame
      exhibit="zip"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.zip.at.slips")}</p>
          <p>{t("experiments.zip.at.back")}</p>
          <p>{t("experiments.zip.at.history")}</p>
        </>
      }
      whatHappens={<ZipModel />}
      computed={<ZipComputed />}
      sweetSpot={<ZipTrick file={content.file} raw={content.data.length} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ZipPlay setup={setup} content={content} onSetup={setSetup} />
          {content.file && <AgainCard data={content.data} back={setup.choice.back} />}
        </>
      )}
    </ExhibitFrame>
  );
}

/** The sample put together from its file, again and again, for the overview. */
export function ZipPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.zip as ZipRequest | undefined) ?? null;
  const setup = start ? { choice: start, text: null } : null;
  const content = useContent(setup);
  return setup ? <ZipPlay setup={setup} content={content} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the piece just read, or what the whole file saves. */
function statusOf(say: Say, content: Content, built: number, sizes: Sizes | null, locale: string): string {
  const n = (v: number) => formatNumber(v, 0, locale);
  const { file, letters } = content;
  if (!file || !sizes) return say("empty");
  if (built === 0) return say("start", { n: n(sizes.packed) });
  if (built < file.tokens.length) {
    const token = file.tokens[built - 1];
    const step = { i: n(built), all: n(file.tokens.length) };
    if (token.back) return say("pointer", { ...step, back: n(token.back), length: n(token.length) });
    // A byte in the middle of a character counts as part of it.
    const letter = letters.filter((l) => l.at <= token.at).pop();
    return say("letter", { ...step, a: letter?.shown ?? "" });
  }
  const key = sizes.packed < sizes.raw ? "shorter" : sizes.packed > sizes.raw ? "longer" : "same";
  return say(key, { raw: n(sizes.raw), packed: n(sizes.packed) });
}

function tilesOf(p: Say, sizes: Sizes, locale: string): Tile[] {
  const n = (v: number) => formatNumber(v, 0, locale);
  return [
    {
      key: "packed",
      label: p("packed_tile"),
      value: sizes.packed,
      digits: 0,
      unit: p("bytes"),
      note: p("bits_note", { bits: n(sizes.bits) }),
    },
    { key: "share", label: p("share_tile"), value: (100 * sizes.packed) / sizes.raw, digits: 0, unit: "%" },
    {
      key: "pointers",
      label: p("pointers_tile"),
      value: sizes.pointed,
      digits: 0,
      note: p("copied_note", { n: n(sizes.copied) }),
    },
    { key: "plain", label: p("plain_tile"), value: sizes.plain, digits: 0, unit: p("bytes") },
  ];
}

/** What is packed, a text to type or one ready, and how far back a pointer may reach. */
function Choices({ setup, text, onSetup }: { setup: Setup; text: string; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.zip.play.${key}`, o);
  const { choice } = setup;
  return (
    <div className="space-y-3">
      <Select
        label={p("source")}
        value={choice.source}
        onChange={(e) => {
          const source = SOURCES.find((s) => s === e.target.value);
          if (source) onSetup({ ...setup, choice: { ...choice, source } });
        }}
      >
        {SOURCES.map((s) => (
          <option key={s} value={s}>
            {t(`experiments.zip.sources.${s}`)}
          </option>
        ))}
      </Select>
      {choice.source === "text" ? (
        <Input
          label={p("text")}
          value={text}
          hint={p("text_hint", { most: String(MOST_CHARACTERS) })}
          onChange={(e) => onSetup({ ...setup, text: cleanText(e.target.value) })}
        />
      ) : (
        <p className="text-caption text-muted">{t(`experiments.zip.credits.${choice.source}`)}</p>
      )}
      <Param
        label={p("back")}
        unit={p("bytes")}
        value={choice.back}
        min={0}
        max={MOST_BACK}
        step={5}
        digits={0}
        hint={p("back_hint")}
        // A number typed past the slider's end counts as its end: the engine refuses it.
        onChange={(v) =>
          onSetup({ ...setup, choice: { ...choice, back: Math.min(MOST_BACK, Math.max(0, Math.round(v))) } })
        }
      />
    </div>
  );
}

/** How far the text is put together: `null` whole, else the tokens read so far and a part of the next. */
function useBuild(tokens: number) {
  const [progress, setProgress] = useState<number | null>(null);
  const built = progress === null ? tokens : Math.min(tokens, Math.floor(progress));
  /** `more` tokens further, from nothing if it was whole; whether it still has some to go. */
  const go = (more: number): boolean => {
    const next = (built >= tokens ? 0 : (progress ?? 0)) + more;
    setProgress(next >= tokens ? null : next);
    return next < tokens;
  };
  return { built, go, to: setProgress };
}

/** The pointer drawn full: the last one read while the text grows, else the one picked, else the longest. */
function markedOf(file: Packed, built: number, picked: number | null): number | null {
  if (built < file.tokens.length) return built > 0 && file.tokens[built - 1].back ? built - 1 : null;
  if (picked !== null && file.tokens[picked]?.back) return picked;
  let best: number | null = null;
  file.tokens.forEach((token, i) => {
    if (token.back && (best === null || token.length > file.tokens[best].length)) best = i;
  });
  return best;
}

/** The four ways to write the text, as bars. */
function SizeBars({ sizes }: { sizes: Sizes }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const row = (key: "raw" | "words" | "pointers" | "packed", hue: number, table?: number) => ({
    key,
    label: t(`experiments.zip.sizes.${key}`, { n: formatNumber(sizes[key], 0, locale) }),
    bytes: sizes[key],
    hue,
    table,
  });
  return (
    <figure className="space-y-2">
      <Bars
        label={t("experiments.zip.view_sizes")}
        bars={[row("raw", 2), row("words", 1), row("pointers", 1), row("packed", 0, sizes.table)]}
      />
      <figcaption className="text-center text-caption text-muted">{t("experiments.zip.sizes.caption")}</figcaption>
    </figure>
  );
}

/** The file, unpacked by the port's own way back. */
function BackAgain({ file }: { file: Packed }) {
  const { t } = useTranslation();
  const back = useMemo(
    () => new TextDecoder("utf-8", { ignoreBOM: true }).decode(new Uint8Array(unpack(bytesOf(file.bits)))),
    [file],
  );
  return (
    <div className="space-y-1">
      <p className="text-caption text-muted">{t("experiments.zip.file.back")}</p>
      <p className="rounded-lg border border-subtle bg-surface-2 p-2 text-sm break-words text-primary">{back}</p>
    </div>
  );
}

function ZipPlay({
  setup,
  content,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; content: Content; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { data, file, letters, text } = content;
  const tokens = file?.tokens.length ?? 0;
  const { built, go, to } = useBuild(tokens);
  const [clock, setClock] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const sizes = useMemo(() => (file ? figures(data, setup.choice.back, file) : null), [data, file, setup.choice.back]);

  useFrameLoop(running, (dt) => {
    if (preview) setClock((c) => (c + dt) % (PREVIEW.build + PREVIEW.rest));
    else if (!go(dt * Math.max(LEAST_TOKENS, tokens / BUILD_S))) setRunning(false);
  });

  /** A new text or reach: its file whole. */
  const set = (next: Setup) => {
    to(null);
    setRunning(false);
    setPicked(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its text and the reach.
  useCheckSetting("zip", (setting) => {
    if (preview || !onSetup) return false;
    set(setupFrom(setup, setting));
    return true;
  });

  if (preview || !onSetup) {
    const grown = Math.min(tokens, Math.floor((clock / PREVIEW.build) * (tokens + 1)));
    return file && <TextView letters={letters} file={file} built={grown} picked={markedOf(file, grown, null)} />;
  }

  checkChoice(setup.choice);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.zip.play.${key}`, o);
  const marked = file && markedOf(file, built, picked);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={built > 0 && built < tokens}
            disabled={tokens === 0}
          />
          <RestartButton labels={{ restart: p("empty_again") }} disabled={tokens === 0} onClick={() => to(0)} />
          <Button variant="secondary" size="sm" aria-label={p("step")} disabled={tokens === 0} onClick={() => go(1)}>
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
          {file && sizes && (
            <>
              <figure className="space-y-2">
                <TextView letters={letters} file={file} built={built} picked={marked} onPick={setPicked} />
                <figcaption className="text-center text-caption text-muted">
                  {t("experiments.zip.text.caption")}
                </figcaption>
              </figure>
              <FileLine letters={letters} data={data} file={file} built={built} picked={marked} onPick={setPicked} />
              <SizeBars sizes={sizes} />
              <BackAgain file={file} />
            </>
          )}
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>
            {statusOf((key, o) => p(`status.${key}`, o), content, built, sizes, locale)}
          </StatusLine>
          {sizes && <Figures tiles={tilesOf(p, sizes, locale)} />}
        </div>
      </div>
    </WidgetCard>
  );
}
