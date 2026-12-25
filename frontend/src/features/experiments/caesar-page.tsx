import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, ListChecks, Play } from "lucide-react";
import { Button, StaticLegend, Textarea, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CaesarComputed, CaesarModel, CaesarTrick } from "./caesar-sections";
import { ChiView, ProfileView, TextsView, USED_HUE, WheelView } from "./caesar-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/caesar";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ALPHABET,
  EVEN,
  LANGUAGES,
  LETTERS,
  MOST_LETTERS,
  MOST_TEXTS,
  NINE_IN_TEN,
  SAMPLES,
  SAMPLE_SOURCES,
  TEXTS_A_PRESS,
  chances,
  commonest,
  commonestShifts,
  counts,
  crack,
  decrypt,
  encrypt,
  fewest,
  letters,
  randomLetters,
  weights,
  type Language,
} from "./simulate/caesar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the language whose shares crack, the text, the
 *  wheel's shift, the letters counted (null: all of them), and the run. */
interface Setup {
  language: Language;
  text: string;
  shift: number;
  used: number | null;
  seed: number;
  texts: number;
}

/** The start the defaults carry. */
type CaesarStart = { language: Language; shift: number; seed: number };

/** The longest text the box takes: some pages of a book, cracked at every key in no time. */
const MOST_CHARACTERS = 4000;
/** The preview turns the wheel a place a second. */
const PREVIEW_TURNS_S = 1;

type Translate = (key: string, values?: Record<string, unknown>) => string;

function startOf(start: CaesarStart): Setup {
  return { ...start, text: SAMPLES[start.language], used: null, texts: 0 };
}

/** A language switch takes the new language's book only if the text is still the old one's. */
function withLanguage(setup: Setup, language: Language): Setup {
  const text = setup.text === SAMPLES[setup.language] ? SAMPLES[language] : setup.text;
  return { ...setup, language, text };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const language = LANGUAGES.find((l) => l === setting.language) ?? current.language;
  const switched = withLanguage(current, language);
  const text = typeof setting.text === "string" ? setting.text : switched.text;
  const used = typeof setting.used === "number" ? setting.used : typeof setting.text === "string" ? null : current.used;
  return {
    ...switched,
    text,
    used,
    shift: settingNumber(setting, "shift", current.shift),
    texts: settingNumber(setting, "texts", current.texts),
  };
}

/** What the reader's text gives: the cipher, the letters counted and what the counts say. */
function useCrack(setup: Setup) {
  const { language, text, shift, used } = setup;
  return useMemo(() => {
    const found = letters(text);
    const n = used === null ? found.length : Math.min(Math.max(1, used), found.length);
    const cipher = encrypt(text, shift);
    const counted = counts(found.slice(0, n).map((i) => (i + shift) % LETTERS));
    const result = n > 0 ? crack(counted, language) : null;
    const rule = n > 0 ? commonestShifts(counted, language) : [];
    return { total: found.length, n, cipher, counted, result, rule };
  }, [language, text, shift, used]);
}

/** The line under the drawings: right, wrong, a tie, or nothing to count. */
function statusOf(t: Translate, setup: Setup, shown: ReturnType<typeof useCrack>): string {
  const s = (key: string, values?: Record<string, unknown>) => t(`experiments.caesar.play.status.${key}`, values);
  const { result, n } = shown;
  if (!result) return s("empty");
  if (result.tied.length > 1) return s("tie", { n, tied: result.tied.join(", "), shift: setup.shift });
  if (result.shift === setup.shift) return s("right", { n, guess: result.shift });
  return s("wrong", { n, guess: result.shift, shift: setup.shift });
}

/**
 * Caesar's shift (`experiments.caesar`): a text written on the wheel and
 * cracked by its letters' counts alone, the χ² of every shift drawn; and runs
 * of random texts cracked after every letter, from the browser port
 * (`simulate/caesar.ts`, held to the engine by `simulate.test.ts`). No route.
 * Nothing is held back: "Crack 1000 texts" shows the answer (the rule of
 * 2026-12-15).
 */
export function CaesarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.caesar as CaesarStart | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  // A check case's "Set it up": the language, the text and the shift, the
  // letters counted and the texts run.
  useCheckSetting("caesar", (setting) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="caesar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.caesar.at.wheel")}</p>
          <p>{t("experiments.caesar.at.write")}</p>
          <p>{t("experiments.caesar.at.crack")}</p>
        </>
      }
      whatHappens={<CaesarModel />}
      computed={<CaesarComputed />}
      sweetSpot={<CaesarTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WheelCard setup={setup} onSetup={setSetup} />
          <RunCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The language and the text, above the drawings (beside them from `2xl` up). */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, unknown>) => t(`experiments.caesar.play.${key}`, values);
  const sample = setup.text === SAMPLES[setup.language];
  return (
    <>
      <ToggleGroup
        label={p("language")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.language}
        onChange={(l: Language) => onSetup(withLanguage(setup, l))}
        options={LANGUAGES.map((l) => ({ value: l, label: p(`languages.${l}`) }))}
      />
      <Textarea
        label={p("text")}
        value={setup.text}
        rows={4}
        maxLength={MOST_CHARACTERS}
        hint={sample ? p("source", { source: SAMPLE_SOURCES[setup.language] }) : p("text_hint")}
        onChange={(e) => onSetup({ ...setup, text: e.target.value })}
      />
    </>
  );
}

/** The wheel, the texts, the counts and the χ² of every shift, with the shift and the letters counted. */
function WheelCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const shown = useCrack(setup);
  const shares = useMemo(() => {
    const w = weights(setup.language);
    const total = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / total);
  }, [setup.language]);
  const p = (key: string, values?: Record<string, unknown>) => t(`experiments.caesar.play.${key}`, values);
  const { result } = shown;
  const guess = result?.shift ?? 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.text === SAMPLES[setup.language]}
            onClick={() => onSetup({ ...setup, text: SAMPLES[setup.language] })}
          >
            <BookOpen className="size-4" aria-hidden />
            {p("sample")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.used === null}
            onClick={() => onSetup({ ...setup, used: null })}
          >
            <ListChecks className="size-4" aria-hidden />
            {p("all")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <WheelView turn={setup.shift} mark={commonest(setup.language)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <TextsView cipher={shown.cipher} read={decrypt(shown.cipher, guess)} used={shown.n} guess={guess} />
          {result && (
            <>
              <figure className="space-y-1">
                <ProfileView counted={shown.counted} shares={shares} guess={guess} />
                <figcaption className="text-center text-caption text-muted">{p("profile_caption")}</figcaption>
              </figure>
              <figure className="space-y-1">
                <ChiView chi={result.chi} tied={result.tied} truth={setup.shift} />
                <figcaption className="text-center text-caption text-muted">{p("chi_caption")}</figcaption>
              </figure>
            </>
          )}
        </div>
        <div className={SIDE.column}>
          <WheelControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The shift, the letters counted, the status and the figures, in the column beside the drawings. */
function WheelControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ReturnType<typeof useCrack>;
}) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, unknown>) => t(`experiments.caesar.play.${key}`, values);
  const { result } = shown;
  return (
    <>
      <SliderField
        label={p("shift")}
        unit=""
        value={setup.shift}
        min={0}
        max={LETTERS - 1}
        step={1}
        digits={0}
        marks={[3]}
        hint={p("shift_hint")}
        onChange={(v) => onSetup({ ...setup, shift: Math.min(LETTERS - 1, Math.max(0, Math.round(v))) })}
      />
      <SliderField
        label={p("used")}
        unit=""
        value={Math.max(1, shown.n)}
        min={1}
        max={Math.max(1, shown.total)}
        step={1}
        digits={0}
        hint={p("used_hint")}
        disabled={shown.total === 0}
        onChange={(v) => onSetup({ ...setup, used: Math.max(1, Math.round(v)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown)}
      </p>
      <Figures
        tiles={[
          { key: "letters", label: p("figures.letters"), value: shown.n, digits: 0 },
          { key: "guess", label: p("figures.guess"), value: result?.shift ?? null, digits: 0 },
          { key: "chi", label: p("figures.chi"), value: result ? result.chi[result.shift] : null, digits: 1 },
          { key: "rule", label: p("figures.rule"), value: shown.rule.length ? shown.rule[0] : null, digits: 0 },
        ]}
      />
    </>
  );
}

/** Random texts in the language, cracked after every letter: the share right, against the letters. */
function RunCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { language, seed, texts } = setup;
  const run = useMemo(() => (texts > 0 ? chances(language, seed, texts, MOST_LETTERS) : null), [language, seed, texts]);
  const found = useMemo(() => letters(setup.text).length, [setup.text]);
  const n = Math.min(MOST_LETTERS, Math.max(1, setup.used === null ? found : Math.min(setup.used, found)));
  const r = (key: string, values?: Record<string, unknown>) => t(`experiments.caesar.run.${key}`, values);
  const series = [{ key: "chi", label: r("series"), color: hue(USED_HUE) }];
  return (
    <WidgetCard
      title={r("title")}
      hint={r("hint")}
      actions={
        <Button
          size="sm"
          disabled={texts >= MOST_TEXTS}
          onClick={() => onSetup({ ...setup, texts: Math.min(MOST_TEXTS, texts + TEXTS_A_PRESS) })}
        >
          <Play className="size-4" aria-hidden />
          {r("run")}
        </Button>
      }
    >
      {!run ? (
        <p className="text-sm text-secondary">{r("empty")}</p>
      ) : (
        <div className="space-y-3">
          <SeriesChart
            rows={run.chi.map((c, i) => ({ x: i + 1, chi: 100 * c }))}
            series={series}
            axes={[{ id: "y", title: r("axis_share"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
            x={{ key: "x", title: r("axis_letters"), format: (v) => formatNumber(v, 0, locale) }}
            references={[
              { axis: "y", value: 100 * EVEN, label: r("even") },
              { axis: "y", value: 100 * NINE_IN_TEN, label: r("nine") },
            ]}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
          <Figures
            tiles={[
              { key: "count", label: r("count"), value: texts, digits: 0 },
              { key: "even", label: r("even_from"), value: fewest(run.chi, EVEN), digits: 0 },
              { key: "nine", label: r("nine_from"), value: fewest(run.chi, NINE_IN_TEN), digits: 0 },
              { key: "at", label: r("at_used", { n }), value: 100 * run.chi[n - 1], digits: 2, unit: "%" },
            ]}
          />
          <figure className="space-y-1">
            <figcaption className="text-caption text-muted">{r("sample_text")}</figcaption>
            <p className="rounded-lg border border-subtle bg-surface-2 p-2 font-mono text-sm break-all">
              {randomLetters(language, seed, MOST_LETTERS)
                .map((i) => ALPHABET[i])
                .join("")}
            </p>
          </figure>
        </div>
      )}
    </WidgetCard>
  );
}

/** The wheel turning a place a second, the cipher ring sliding under the plain one, for the overview. */
export function CaesarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.caesar as CaesarStart | undefined;
  return start ? <CaesarPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function CaesarPreviewPlay({ start, paused }: { start: CaesarStart; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const turn = (start.shift + clock * PREVIEW_TURNS_S) % LETTERS;
  return <WheelView turn={turn} mark={commonest(start.language)} />;
}
