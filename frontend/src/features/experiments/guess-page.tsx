import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle, UserPlus } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop, type LegendEntry } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { NumberField } from "@/shared/ui/number-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/guess";
import { ExhibitFrame } from "./exhibit-frame";
import { GuessComputed, GuessModel, GuessTrick, JAR_NAMES } from "./guess-sections";
import { GEOMETRIC_HUE, GuessesView, JarView, MEAN_HUE, MEDIAN_HUE, READER_HUE } from "./guess-views";
import { HeldAnswer, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { JARS, MOST_GUESSES, band, beaten, crowd, error, guesses, middles } from "./simulate/guess";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** What a press asks: one person more, ten, a hundred, a thousand. */
const ASKS = [1, 10, 100, 1000] as const;

/** The chart: from the first guess on, at this many points a decade; the band
 *  from ten guesses on, where the median's scatter for many holds. */
const CHART_PER_DECADE = 24;
const BAND_FROM = 10;

/** The preview: a crowd asked, a thousand over this many seconds (as many a
 *  second as the crowd's size grows), held a moment, then the next; its
 *  first frame a crowd of some sixty, half grown. */
const PREVIEW_GROW_S = 6;
const PREVIEW_HOLD_S = 1.5;
const PREVIEW_START_S = 0.6 * PREVIEW_GROW_S;

/** A jar's count from the defaults or a check case, if it is one the page offers. */
const jarOf = (value: number) => JARS.find((jar) => jar === Math.round(value)) ?? null;

/**
 * How many in the jar (`experiments.guess`): the jar drawn with every sweet,
 * the reader's guess, and a crowd asked at a press, from the seeded generator
 * of the browser port (`simulate/guess.ts`, held to the engine by
 * `simulate.test.ts`); the count is held until the reader has guessed. No
 * route.
 */
export function GuessPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.guess;
  const [jarHere, setJar] = useState<number | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  const [asked, setAsked] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  // The jars whose count is out: each jar is a question of its own, so a
  // new jar holds its count back again.
  const [revealed, setRevealed] = useState<readonly number[]>([]);
  const jar = jarHere ?? data?.jar ?? JARS[2];
  const seed = seedHere ?? data?.seed ?? 0;
  const held: Held = {
    shown: revealed.includes(jar),
    show: () => setRevealed((r) => (r.includes(jar) ? r : [...r, jar])),
  };
  // A check case's "Set it up": the jar, the people asked and the seed. A
  // case is an answer asked for, so the count comes out with it.
  useCheckSetting("guess", (setting) => {
    if (!data) return false;
    const next = jarOf(settingNumber(setting, "jar", jar)) ?? jar;
    setJar(next);
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    setAsked(Math.min(MOST_GUESSES, Math.round(settingNumber(setting, "people", 0))));
    setGuess(null);
    setRevealed((r) => (r.includes(next) ? r : [...r, next]));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="guess"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.guess.at.jar")}</p>
          <p>{t("experiments.guess.at.one")}</p>
          <p>{t("experiments.guess.at.middle")}</p>
        </>
      }
      whatHappens={<GuessModel />}
      computed={<GuessComputed />}
      sweetSpot={<GuessTrick jar={jar} seed={seed} />}
    >
      {defaults.isPending || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <JarCard
            jar={jar}
            guess={guess}
            held={held}
            onJar={(next) => {
              setJar(next);
              setAsked(0);
              setGuess(null);
            }}
            onGuess={(next) => {
              setGuess(next);
              held.show();
            }}
          />
          <CrowdCard
            jar={jar}
            seed={seed}
            first={data.seed}
            asked={asked}
            guess={guess}
            held={held}
            onAsk={setAsked}
            onNew={() => {
              setSeed((seed + 1) >>> 0);
              setAsked(0);
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Crowd after crowd asked about the exhibit's jar, the median among them. */
export function GuessPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.guess;
  return data ? <GuessPreviewPlay jar={data.jar} seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function GuessPreviewPlay({ jar, seed, paused }: { jar: number; seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const span = PREVIEW_GROW_S + PREVIEW_HOLD_S;
  const round = Math.floor(time / span);
  const people = Math.round(10 ** (3 * Math.min(1, (time - round * span) / PREVIEW_GROW_S)));
  const gs = useMemo(() => guesses(jar, people, (seed + round) >>> 0), [jar, people, seed, round]);
  return (
    <div className="grid grid-cols-[2fr_3fr] items-center gap-2">
      <JarView count={jar} />
      <GuessesView guesses={gs} middles={middles(gs)} guess={null} truth={null} />
    </div>
  );
}

/** What the line under the jar says: the question, or the reader's guess
 *  against the count once it is out. */
function statusOf(
  t: (key: string, values?: Record<string, unknown>) => string,
  locale: string,
  jar: number,
  guess: number | null,
  shown: boolean,
) {
  const p = "experiments.guess.play";
  const count = formatNumber(jar, 0, locale);
  if (!shown) return t(`${p}.ask`);
  if (guess === null) return t(`${p}.revealed`, { count });
  const off = error(guess, jar);
  const values = { guess: formatNumber(guess, 0, locale), count, off: formatNumber(Math.abs(100 * off), 1, locale) };
  return t(`${p}.${off === 0 ? "exact" : off < 0 ? "low" : "high"}`, values);
}

/** The jar, its choice, and the reader's guess. */
function JarCard({
  jar,
  guess,
  held,
  onJar,
  onGuess,
}: {
  jar: number;
  guess: number | null;
  held: Held;
  onJar: (next: number) => void;
  onGuess: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.guess.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xs}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("jar")}
            labelPlacement="above"
            size="sm"
            value={String(jar)}
            onChange={(v: string) => onJar(Number(v))}
            options={JARS.map((count, i) => ({
              value: String(count),
              label: t(`experiments.guess.jars.${JAR_NAMES[i]}`),
            }))}
          />
          <NumberField
            label={p("guess")}
            unit={p("unit")}
            value={guess ?? Number.NaN}
            digits={0}
            onCommit={(v) => onGuess(Math.max(1, Math.round(v)))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xs`}>
          <figure className="space-y-1">
            <JarView count={jar} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, jar, guess, held.shown)}
          </p>
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "guess", label: p("your_guess"), value: guess, digits: 0 },
              { key: "count", label: p("count"), value: jar, digits: 0, held: !held.shown },
              {
                key: "off",
                label: p("off"),
                value: guess === null ? null : 100 * error(guess, jar),
                digits: 1,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>{null}</HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The crowd's figures: what it said, and once the count is out how far off. */
function crowdTiles(
  f: (key: string) => string,
  jar: number,
  gs: readonly number[],
  guess: number | null,
  shown: boolean,
) {
  const m = gs.length > 0 ? middles(gs) : null;
  const off = (v: number | undefined) => (v === undefined ? null : 100 * error(v, jar));
  const share = (estimate: number | null | undefined) =>
    estimate == null || gs.length === 0 ? null : (100 * beaten(gs, estimate, jar)) / gs.length;
  return [
    { key: "people", label: f("people"), value: gs.length, digits: 0 },
    { key: "median", label: f("median"), value: m?.median ?? null, digits: 1 },
    { key: "mean", label: f("mean"), value: m?.mean ?? null, digits: 1 },
    { key: "geometric", label: f("geometric"), value: m?.geometric ?? null, digits: 1 },
    { key: "median_off", label: f("median_off"), value: off(m?.median), digits: 1, held: !shown },
    { key: "mean_off", label: f("mean_off"), value: off(m?.mean), digits: 1, held: !shown },
    { key: "geometric_off", label: f("geometric_off"), value: off(m?.geometric), digits: 1, held: !shown },
    { key: "median_beats", label: f("median_beats"), value: share(m?.median), digits: 1, held: !shown },
    { key: "you_beat", label: f("you_beat"), value: share(guess), digits: 1, held: !shown },
  ];
}

/** The crowd asked at a press: its figures, its guesses counted, and how far
 *  its median is off as it grows. */
function CrowdCard({
  jar,
  seed,
  first,
  asked,
  guess,
  held,
  onAsk,
  onNew,
}: {
  jar: number;
  seed: number;
  /** The exhibit's first seed: the chart counts the crowds from it. */
  first: number;
  asked: number;
  guess: number | null;
  held: Held;
  onAsk: (next: number) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const gs = useMemo(() => (asked > 0 ? guesses(jar, asked, seed) : []), [jar, asked, seed]);
  const m = gs.length > 0 ? middles(gs) : null;
  const c = (key: string) => t(`experiments.guess.crowd.${key}`);
  const l = (key: string) => t(`experiments.guess.legend.${key}`);
  const legend: LegendEntry[] = [
    { key: "median", label: l("median"), color: hue(MEDIAN_HUE), marker: "stroke" },
    { key: "mean", label: l("mean"), color: hue(MEAN_HUE), marker: "stroke", dash: "6 4" },
    { key: "geometric", label: l("geometric"), color: hue(GEOMETRIC_HUE), marker: "stroke", dash: "2 3" },
    { key: "guess", label: l("guess"), color: hue(READER_HUE), marker: "stroke", dash: "1 3" },
    ...(held.shown ? [{ key: "truth", label: l("truth"), color: "currentColor", marker: "stroke" as const }] : []),
  ];
  return (
    <WidgetCard
      title={c("title")}
      hint={c("hint")}
      actions={
        <>
          {ASKS.map((more, i) => (
            <Button
              key={more}
              size="sm"
              variant={i === 0 ? undefined : "secondary"}
              disabled={asked >= MOST_GUESSES}
              aria-label={t("experiments.guess.crowd.ask", { count: more, people: formatNumber(more, 0, locale) })}
              onClick={() => onAsk(Math.min(MOST_GUESSES, asked + more))}
            >
              {i === 0 && <UserPlus className="size-4" aria-hidden />}+{formatNumber(more, 0, locale)}
            </Button>
          ))}
          <IconAction icon={Shuffle} label={c("new")} variant="secondary" onClick={onNew} />
        </>
      }
    >
      <Figures tiles={crowdTiles((key) => t(`experiments.guess.figures.${key}`), jar, gs, guess, held.shown)} />
      <figure className="space-y-1">
        <GuessesView guesses={gs} middles={m} guess={guess} truth={held.shown ? jar : null} />
        <figcaption className="text-caption text-muted">{c("caption")}</figcaption>
      </figure>
      <StaticLegend entries={legend} />
      {held.shown ? (
        <>
          <p className="text-sm text-secondary">
            {t("experiments.guess.chart.hint", { run: (((seed - first) >>> 0) + 1).toLocaleString(locale) })}
          </p>
          <ErrorChart jar={jar} gs={gs} />
        </>
      ) : (
        // The chart says how far off, which is the count: out with it.
        <p className="text-sm text-secondary">{c("chart_held")}</p>
      )}
    </WidgetCard>
  );
}

/** The median of the first `n` guesses, how far off, against `n` on a
 *  logarithmic axis; the crowd's lean and the band it lands in two times in
 *  three, from ten guesses on. */
function ErrorChart({ jar, gs }: { jar: number; gs: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    if (gs.length === 0) return [];
    const at = new Set<number>([gs.length]);
    for (let k = 0; k <= Math.log10(gs.length) * CHART_PER_DECADE; k++)
      at.add(Math.round(10 ** (k / CHART_PER_DECADE)));
    const lean = 100 * error(crowd(jar).median, jar);
    return [...at]
      .sort((a, b) => a - b)
      .map((n) => {
        const [low, high] = band(jar, n);
        const banded = n >= BAND_FROM ? { low: 100 * low, high: 100 * high } : {};
        return { x: Math.log10(n), median: 100 * error(middles(gs.slice(0, n)).median, jar), lean, ...banded };
      });
  }, [jar, gs]);
  const c = (key: string) => t(`experiments.guess.chart.${key}`);
  const series = [
    { key: "median", label: c("median"), color: hue(MEDIAN_HUE), curve: "linear" as const },
    { key: "lean", label: c("lean"), color: hue(MEDIAN_HUE), dashed: true },
    { key: "low", label: c("band"), color: hue(GEOMETRIC_HUE), dash: 2 },
    { key: "high", label: c("band"), color: hue(GEOMETRIC_HUE), dash: 2 },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("value"), format: (v) => formatNumber(v, 0, locale) }]}
        x={logX({ key: "x", title: c("people"), locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series.slice(0, 3))} />
    </>
  );
}
