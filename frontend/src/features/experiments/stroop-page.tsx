import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StroopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stroop";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { COUNTS, deck, figures, take, type Reader, type StroopFigures } from "./simulate/stroop";
import { SIDE } from "./stage";
import { StroopRun } from "./stroop-run";
import { StroopComputed, StroopModel, StroopTrick } from "./stroop-sections";
import { RunView, TimesView, WalkView } from "./stroop-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, within the engine's. */
const WORD = { lowest: 0, highest: 0.6 } as const;
const COLOUR = { lowest: 0.05, highest: 0.6 } as const;
const FIRST_PCT = { lowest: 0, highest: 100 } as const;
const SHIFT_MS = { lowest: 10, highest: 400 } as const;
const BARRIER = { lowest: 5, highest: 25 } as const;
/** The preview: the model's run from this seed, a card every so many seconds, from this moment on,
 *  and a rest at the end, in cards. */
const PREVIEW = { seed: 1936, card_s: 0.7, from_s: 10.15, rest: 4 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * It says red and it is blue (`experiments.stroop`): the visitor names the colour of a word that
 * names another colour, against the clock and against the word, and a model of two pulls on one walk
 * says why the word wins the first moment, from the browser port (`simulate/stroop.ts`, held to the
 * engine by `simulate.test.ts`). No route: the model's start comes with the defaults; the visitor's
 * times stay on the page.
 */
export function StroopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stroop as StroopRequest | undefined) ?? null;
  const [chosen, setReader] = useState<Reader | null>(null);
  const reader = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="stroop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stroop.at.card")}</p>
          <p>{t("experiments.stroop.at.do")}</p>
          <p>{t("experiments.stroop.at.private")}</p>
        </>
      }
      whatHappens={<StroopModel />}
      computed={<StroopComputed />}
      sweetSpot={<StroopTrick />}
    >
      {defaults.isPending || !reader ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <StroopRun reader={reader} />
          <ModelCard reader={reader} onReader={setReader} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model at the test, card by card, its heaps growing, for the overview. */
export function StroopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stroop as StroopRequest | undefined;
  return start ? <PreviewRun reader={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ reader, paused }: { reader: Reader; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from_s);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const count = COUNTS[0];
  const cards = useMemo(() => deck(PREVIEW.seed, count), [count]);
  const answers = useMemo(() => take(reader, PREVIEW.seed, count), [reader, count]);
  const at = Math.floor(clock / PREVIEW.card_s) % (count + PREVIEW.rest);
  return (
    <RunView
      look="colour"
      card={cards[Math.min(at, count - 1)]}
      mark={null}
      answers={answers.slice(0, at)}
      progress={null}
    />
  );
}

/** What the reader is told of the model: who wins, or what the word costs. */
function useModelStatus(shown: StroopFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stroop.play.status.${key}`, values);
  const wrong = formatNumber(100 * shown.clash.wrong, 1, locale);
  if (shown.rule_ms === 0) return s("none");
  if (shown.clash.wrong > 0.5) return s("lost", { wrong });
  return s("delay", { ms: formatNumber(shown.delay_ms, 0, locale), wrong });
}

/** The two pulls, how attention moves, the caution, and the model's figures. */
function ModelControls({
  reader,
  shown,
  onReader,
}: {
  reader: Reader;
  shown: StroopFigures;
  onReader: (next: Reader) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.stroop.play.${key}`, values);
  const pct = (share: number) => p("wrong", { pct: formatNumber(100 * share, 1, locale) });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(shown)}
      </p>
      <SliderField
        label={p("word")}
        unit=""
        value={reader.word}
        min={WORD.lowest}
        max={WORD.highest}
        step={0.01}
        digits={2}
        marks={[0.3]}
        hint={p("word_hint")}
        onChange={(v) => onReader({ ...reader, word: clamp(v, WORD) })}
      />
      <SliderField
        label={p("colour")}
        unit=""
        value={reader.colour}
        min={COLOUR.lowest}
        max={COLOUR.highest}
        step={0.01}
        digits={2}
        marks={[0.2]}
        hint={p("colour_hint")}
        onChange={(v) => onReader({ ...reader, colour: clamp(v, COLOUR) })}
      />
      <SliderField
        label={p("first")}
        unit="%"
        value={reader.first * 100}
        min={FIRST_PCT.lowest}
        max={FIRST_PCT.highest}
        step={1}
        digits={0}
        marks={[80]}
        hint={p("first_hint")}
        onChange={(v) => onReader({ ...reader, first: clamp(v, FIRST_PCT) / 100 })}
      />
      <SliderField
        label={p("shift")}
        unit="ms"
        value={reader.shift_ms}
        min={SHIFT_MS.lowest}
        max={SHIFT_MS.highest}
        step={5}
        digits={0}
        marks={[80]}
        hint={p("shift_hint")}
        onChange={(v) => onReader({ ...reader, shift_ms: clamp(v, SHIFT_MS) })}
      />
      <SliderField
        label={p("barrier")}
        unit=""
        value={reader.barrier}
        min={BARRIER.lowest}
        max={BARRIER.highest}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("barrier_hint")}
        onChange={(v) => onReader({ ...reader, barrier: Math.round(clamp(v, BARRIER)) })}
      />
      <Figures
        tiles={[
          {
            key: "fits",
            label: p("fits_tile"),
            value: shown.fits.mean_ms,
            digits: 0,
            unit: "ms",
            note: pct(shown.fits.wrong),
          },
          {
            key: "clash",
            label: p("clash_tile"),
            value: shown.clash.mean_ms,
            digits: 0,
            unit: "ms",
            note: pct(shown.clash.wrong),
          },
          {
            key: "delay",
            label: p("delay_tile"),
            value: shown.delay_ms,
            digits: 0,
            unit: "ms",
            note: p("rule_note", { ms: formatNumber(shown.rule_ms, 0, locale) }),
          },
          { key: "turn", label: p("turn_tile"), value: shown.turn_ms, digits: 0, unit: "ms", note: p("turn_note") },
        ]}
      />
    </>
  );
}

/** The model: its evidence between two barriers, its times, and what they hang on. */
function ModelCard({ reader, onReader }: { reader: Reader; onReader: (next: Reader) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stroop.play.${key}`);
  const [seed, setSeed] = useState(1);
  const shown = useMemo(() => figures(reader), [reader]);

  // A check case's "Set it up": the model's five settings.
  useCheckSetting("stroop", (setting) => {
    const n = (key: "word" | "colour" | "first" | "shift_ms" | "barrier") => settingNumber(setting, key, reader[key]);
    onReader({
      ...reader,
      word: n("word"),
      colour: n("colour"),
      first: n("first"),
      shift_ms: n("shift_ms"),
      barrier: n("barrier"),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <IconAction icon={Shuffle} variant="secondary" label={p("again")} onClick={() => setSeed((s) => s + 10)} />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <WalkView reader={reader} shown={shown} seed={seed} />
            <figcaption className="text-center text-caption text-muted">{p("caption_walk")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TimesView reader={reader} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_times")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls reader={reader} shown={shown} onReader={onReader} />
        </div>
      </div>
    </WidgetCard>
  );
}
