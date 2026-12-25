import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Play, Shuffle, Square } from "lucide-react";
import { Button, formatPowerOfTen, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mozart";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { MozartComputed, MozartModel, MozartTrick } from "./mozart-sections";
import { useNotes, type Tone } from "./mozart-sound";
import { LETTERS, PICK_HUE, RollView, SUMS, TableView, sumsOf } from "./mozart-views";
import { useRunning } from "./play";
import { IconAction, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  COLUMNS,
  LOWEST,
  MOST_WALTZES,
  PART,
  SIXTEENTHS,
  hz,
  naive,
  notes,
  tally,
  throws,
  waltz,
  waltzChance,
  waltzes,
  ways,
} from "./simulate/mozart";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What "+10 waltzes" throws: enough for the tally to take its shape. */
const BATCH = 10;
const EXPECTED_HUE = 4;

/** The preview: a throw every so many seconds, a waltz's sixteen, held a
 *  moment, then the next seed's; its first frame some throws in. */
const PREVIEW_THROW_S = 0.35;
const PREVIEW_HOLD_S = 1.6;
const PREVIEW_START_S = 6 * PREVIEW_THROW_S + 0.05;

/** The run: waltz `index` from the seed `first + index`, `thrown` of its
 *  sixteen throws made, every earlier waltz thrown whole. */
interface Run {
  first: number;
  index: number;
  thrown: number;
}

/**
 * Mozart's dice game (`experiments.mozart`): two dice thrown sixteen times
 * pick a bar in each column of the table, and the bars are played as a waltz;
 * the throws from the seeded generator of the browser port
 * (`simulate/mozart.ts`, held to the engine by `simulate.test.ts`), the
 * tally of every sum against its chance, the count of different waltzes.
 * No route; the sound is the page's own (`mozart-sound.ts`), off until asked.
 */
export function MozartPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mozart;
  const [firstHere, setFirst] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [thrown, setThrown] = useState(0);
  const held = useHeld();
  const first = firstHere ?? data?.seed ?? 0;
  // A check case's "Set it up": its seed and a run of whole waltzes. A case is
  // an answer asked for, so the held one comes out with it.
  useCheckSetting("mozart", (setting) => {
    if (!data) return false;
    const many = Math.round(settingNumber(setting, "waltzes", 1));
    setFirst(Math.round(settingNumber(setting, "seed", first)) >>> 0);
    setIndex(Math.min(MOST_WALTZES, Math.max(1, many)) - 1);
    setThrown(COLUMNS);
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="mozart"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mozart.at.game")}</p>
          <p>{t("experiments.mozart.at.print")}</p>
          <p>{t("experiments.mozart.at.seven")}</p>
        </>
      }
      whatHappens={<MozartModel />}
      computed={<MozartComputed />}
      sweetSpot={<MozartTrick />}
    >
      {defaults.isPending || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MozartPlay
          run={{ first, index, thrown }}
          start={data.seed}
          barS={data.bar_s}
          held={held}
          onRun={(next) => {
            setFirst(next.first);
            setIndex(next.index);
            setThrown(next.thrown);
            if (next.thrown === COLUMNS) held.show();
          }}
        />
      )}
    </ExhibitFrame>
  );
}

/** Waltz after waltz at the table, a throw at a time, each from the next seed. */
export function MozartPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mozart;
  return data ? <MozartPreviewPlay seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function MozartPreviewPlay({ seed, paused }: { seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const loop = COLUMNS * PREVIEW_THROW_S + PREVIEW_HOLD_S;
  const round = Math.floor(time / loop);
  const count = Math.min(COLUMNS, Math.floor((time - round * loop) / PREVIEW_THROW_S));
  const all = useMemo(() => throws((seed + round) >>> 0), [seed, round]);
  return <TableView thrown={all.slice(0, count)} />;
}

/** Which of the sixteen bars the waltz is in at `time`, and how far into it:
 *  the first part twice, then the second. */
function placeOf(time: number, barS: number): { column: number; within: number } | null {
  const k = Math.floor(time / barS);
  if (k < 0 || k >= 3 * PART) return null;
  return { column: k < PART ? k : k < 2 * PART ? k - PART : k - PART, within: time / barS - k };
}

function MozartPlay({
  run,
  start,
  barS,
  held,
  onRun,
}: {
  run: Run;
  /** The exhibit's first seed: the caption counts the waltzes from it. */
  start: number;
  barS: number;
  held: Held;
  onRun: (next: Run) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const [time, setTime] = useState(0);

  const seed = (run.first + run.index) >>> 0;
  const all = useMemo(() => throws(seed), [seed]);
  const thrown = all.slice(0, run.thrown);
  const sums = sumsOf(thrown);
  const bars = waltz(sums);
  const done = run.thrown === COLUMNS;
  // Every earlier waltz whole (up to a thousand of them: kept), and this one
  // as far as it is thrown.
  const before = useMemo(
    () => (run.index > 0 ? tally(run.first, run.index) : SUMS.map(() => 0)),
    [run.first, run.index],
  );
  const counts = before.map((n, k) => n + sums.filter((s) => s === LOWEST + k).length);
  const total = COLUMNS * run.index + run.thrown;

  // The notes once the waltz is whole, on the page's clock.
  const tones: Tone[] = useMemo(
    () =>
      done
        ? notes(waltz(sumsOf(throws(seed)))).map((n) => ({
            startS: (n.start * barS) / SIXTEENTHS,
            lengthS: (n.length * barS) / SIXTEENTHS,
            hz: hz(n.key),
          }))
        : [],
    [done, seed, barS],
  );
  const length = 3 * PART * barS;
  const sound = useNotes(soundOn, volume / 100, playing, time, tones);
  useFrameLoop(playing, (dt) => {
    clock.current += dt;
    if (clock.current >= length) {
      clock.current = 0;
      setPlaying(false);
      setTime(0);
      return;
    }
    setTime(clock.current);
  });
  const stop = () => {
    clock.current = 0;
    setPlaying(false);
    setTime(0);
  };
  const go = (next: Run) => {
    stop();
    onRun(next);
  };

  const status =
    run.thrown === 0
      ? t("experiments.mozart.play.waiting")
      : t(run.thrown <= PART ? "experiments.mozart.play.status_first" : "experiments.mozart.play.status_second", {
          throw: run.thrown,
          a: thrown[run.thrown - 1].first,
          b: thrown[run.thrown - 1].second,
          sum: sums[run.thrown - 1],
          letter: LETTERS[(run.thrown - 1) % PART],
          bar: bars[run.thrown - 1],
        });

  const chartRows = SUMS.map((s, k) => ({
    sum: String(s),
    thrown: counts[k],
    expected: (total * ways(s)) / 36,
  }));

  return (
    <WidgetCard
      title={t("experiments.mozart.play.title")}
      hint={t("experiments.mozart.play.hint")}
      actions={
        <>
          <Button size="sm" disabled={done} onClick={() => go({ ...run, thrown: run.thrown + 1 })}>
            {t("experiments.mozart.play.one")}
          </Button>
          <Button size="sm" variant="secondary" disabled={done} onClick={() => go({ ...run, thrown: COLUMNS })}>
            {t("experiments.mozart.play.all")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={t("experiments.mozart.play.new")}
            variant="secondary"
            disabled={!done || run.index + 1 >= MOST_WALTZES}
            onClick={() => go({ ...run, index: run.index + 1, thrown: 0 })}
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={run.index + 1 >= MOST_WALTZES}
            aria-label={t("experiments.mozart.play.batch_label", { n: BATCH })}
            onClick={() =>
              go({
                ...run,
                index: Math.min(MOST_WALTZES - 1, run.index + (done ? BATCH : BATCH - 1)),
                thrown: COLUMNS,
              })
            }
          >
            {t("experiments.mozart.play.batch", { n: BATCH })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TableView thrown={thrown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mozart.play.caption", {
                waltz: (((seed - start) >>> 0) + 1).toLocaleString(locale),
              })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <figure className="space-y-1">
            <RollView bars={bars} place={playing ? placeOf(time, barS) : null} />
            <figcaption className="text-center text-caption text-muted">{t("experiments.mozart.play.roll")}</figcaption>
          </figure>
          {done && (
            <p className="text-sm text-secondary">
              {t("experiments.mozart.play.chance", {
                chance: formatPowerOfTen(waltzChance(sums), { locale }),
              })}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <Button
            size="sm"
            variant={playing ? "secondary" : undefined}
            disabled={!done}
            onClick={() => (playing ? stop() : setPlaying(true))}
          >
            {playing ? <Square className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {t(playing ? "experiments.mozart.play.stop" : "experiments.mozart.play.listen")}
          </Button>
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={sound.available}
            hint={t("experiments.mozart.play.sound_hint", { seconds: formatNumber(length, 0, locale) })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.mozart.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              { key: "throws", label: t("experiments.mozart.figures.throws"), value: total, digits: 0 },
              {
                key: "waltzes",
                label: t("experiments.mozart.figures.waltzes"),
                value: run.index + (done ? 1 : 0),
                digits: 0,
              },
              {
                key: "sevens",
                label: t("experiments.mozart.figures.sevens"),
                value: total > 0 ? (100 * counts[7 - LOWEST]) / total : null,
                digits: 1,
              },
              {
                key: "seven",
                label: t("experiments.mozart.figures.seven"),
                value: (100 * ways(7)) / 36,
                digits: 1,
                held: !held.shown,
              },
              {
                key: "different",
                label: t("experiments.mozart.figures.different"),
                value: waltzes(),
                digits: 0,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">
              {t("experiments.mozart.play.answer", {
                count: formatNumber(waltzes(), 0, locale),
                naive: formatPowerOfTen(naive(), { locale, digits: 2 }),
              })}
            </p>
          </HeldAnswer>
        </div>
      </div>
      <p className="text-sm text-secondary">{t("experiments.mozart.chart.hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "thrown", label: t("experiments.mozart.chart.thrown"), color: hue(PICK_HUE), type: "bar" },
          ...(held.shown
            ? [
                {
                  key: "expected",
                  label: t("experiments.mozart.chart.expected"),
                  color: hue(EXPECTED_HUE),
                  dashed: true,
                  dot: true,
                  curve: "linear" as const,
                },
              ]
            : []),
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.mozart.chart.count"),
            // A few throws give the axis half steps: written, not rounded onto their neighbours.
            format: (v) => formatNumber(v, Number.isInteger(v) ? 0 : 1, locale),
            includeZero: true,
          },
        ]}
        x={{ type: "category", key: "sum", title: t("experiments.mozart.chart.sum") }}
      />
    </WidgetCard>
  );
}
