import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices, ListChecks } from "lucide-react";
import { Button, CheckboxGroup, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/snake";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { DICE, MOST_ROWS, apart, apartCurve, meanStep, meeting, path, tally, throwRow } from "./simulate/snake";
import { type Build, MOST_ON_PAGE, SnakeComputed, SnakeModel, SnakeTrick } from "./snake-sections";
import { FIRST_HUE, MEET_HUE, SnakeView } from "./snake-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** What a press throws besides the next row: ten rows, a hundred, a thousand. */
const BATCHES = [10, 100, 1000] as const;

/** From this many rows the chance and the chart are out: enough rows for the
 *  reader's own count to have said something first. */
const HELD_UNTIL = 10;

/** The row the slider offers: from as many dice as the largest die has faces,
 *  so every start fits, to twice the exhibit's sixty. */
const FEWEST_DICE = 12;

/** A hop every so many seconds, all paths at once: slow enough to follow one. */
const HOP_S = 0.3;
/** The preview: the hops of all six paths, the row held a moment, then the next seed's. */
const PREVIEW_HOLD_S = 2;
const PREVIEW_START_S = 6 * HOP_S + 0.05;

/** A case's starts, written "1 2": the dice of the row's first `sides` it names, or `fallback`. */
function settingStarts(setting: CheckSetting, sides: number, fallback: number[]): number[] {
  const value = setting.starts;
  if (typeof value !== "string") return fallback;
  const starts = value
    .split(" ")
    .map(Number)
    .filter((s) => Number.isInteger(s) && s >= 1 && s <= sides);
  return starts.length > 0 ? starts : fallback;
}

/** The starts kept on the first `sides` dice, at least the first. */
function within(starts: readonly number[], sides: number): number[] {
  const kept = [...new Set(starts)].filter((s) => s <= sides).sort((a, b) => a - b);
  return kept.length > 0 ? kept : [1];
}

/** Every start on the first `sides` dice. */
const everyStart = (sides: number) => Array.from({ length: sides }, (_, i) => i + 1);

/**
 * The dice snake (`experiments.snake`): a row of dice thrown from the seeded
 * generator of the browser port (`simulate/snake.ts`, held to the engine by
 * `simulate.test.ts`), the paths from the starts the reader ticks drawn hop by
 * hop, the rows counted, and the exact chance that the paths end on the same
 * die from the chain of their gaps. No route.
 */
export function SnakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.snake;
  const [build, setBuild] = useState<Build | null>(null);
  const [startsHere, setStarts] = useState<number[] | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  // How many rows of the run are thrown: the drawn one is the latest.
  const [rows, setRows] = useState(1);
  const held = useHeld();
  const shown: Build | null = build ?? (data ? { dice: data.dice, sides: data.sides } : null);
  const sides = shown?.sides ?? 6;
  const starts = within(startsHere ?? data?.starts ?? [1], sides);
  const seed = seedHere ?? data?.seed ?? 0;
  const throwTo = (next: number) => {
    setRows(next);
    if (next >= HELD_UNTIL) held.show();
  };
  // A check case's "Set it up": the row's dice, the die and, for a run, its
  // starts, its rows and its seed. A case is an answer asked for, so the held
  // one comes out with it.
  useCheckSetting("snake", (setting) => {
    if (!data || !shown) return false;
    const nextSides = Math.round(settingNumber(setting, "sides", shown.sides));
    setBuild({ dice: Math.round(settingNumber(setting, "dice", shown.dice)), sides: nextSides });
    setStarts(settingStarts(setting, nextSides, starts));
    setRows(Math.min(MOST_ROWS, Math.max(1, Math.round(settingNumber(setting, "rows", rows)))));
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="snake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.snake.at.row")}</p>
          <p>{t("experiments.snake.at.other")}</p>
          <p>{t("experiments.snake.at.trick")}</p>
        </>
      }
      whatHappens={<SnakeModel />}
      computed={<SnakeComputed />}
      sweetSpot={<SnakeTrick build={shown ?? { dice: 60, sides: 6 }} />}
    >
      {defaults.isPending || !data || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SnakePlay
            build={shown}
            starts={starts}
            seed={seed}
            rows={rows}
            held={held}
            onStarts={setStarts}
            onThrow={throwTo}
          />
          <LengthCard build={shown} starts={starts} held={held} />
          <SnakeChange
            build={shown}
            onChange={(next) => {
              setBuild(next);
              setStarts(within(starts, next.sides));
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Row after row, every start's path hop by hop, each row from the next seed. */
export function SnakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.snake;
  return data ? (
    <SnakePreviewPlay dice={data.dice} sides={data.sides} seed={data.seed} paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function SnakePreviewPlay({ dice, sides, seed, paused }: Build & { seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const starts = everyStart(sides);
  // Each round is its own row, as long in time as its longest path's hops and
  // the hold after them: the rounds before this one are thrown again to find
  // where it starts, a few dozen rows of sixty dice after many minutes.
  let round = 0;
  let left = time;
  for (;;) {
    const faces = throwRow(dice, sides, (seed + round) >>> 0);
    const span = (Math.max(...starts.map((s) => path(faces, s).length)) - 1) * HOP_S + PREVIEW_HOLD_S;
    if (left < span) break;
    left -= span;
    round += 1;
  }
  const rowSeed = (seed + round) >>> 0;
  const faces = useMemo(() => throwRow(dice, sides, rowSeed), [dice, sides, rowSeed]);
  return <SnakeView faces={faces} sides={sides} starts={starts} hops={Math.floor(left / HOP_S)} />;
}

/** The row of the run, its paths hop by hop from the start: a new row or a new
 *  start starts the hops over (the component is keyed by both). Under reduced
 *  motion every hop is drawn at once. */
function AnimatedRow({
  faces,
  sides,
  starts,
  onToggle,
}: {
  faces: number[];
  sides: number;
  starts: number[];
  onToggle: (die: number) => void;
}) {
  const longest = Math.max(...starts.map((s) => path(faces, s).length)) - 1;
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : Infinity));
  const done = clock >= longest * HOP_S;
  const { running } = useRunning({});
  useFrameLoop(running && !done, (dt) => setClock((c) => c + dt));
  return <SnakeView faces={faces} sides={sides} starts={starts} hops={Math.floor(clock / HOP_S)} onToggle={onToggle} />;
}

function SnakePlay({
  build,
  starts,
  seed,
  rows,
  held,
  onStarts,
  onThrow,
}: {
  build: Build;
  starts: number[];
  seed: number;
  rows: number;
  held: Held;
  onStarts: (next: number[]) => void;
  onThrow: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { dice, sides } = build;
  const rowSeed = (seed + rows - 1) >>> 0;
  const faces = useMemo(() => throwRow(dice, sides, rowSeed), [dice, sides, rowSeed]);
  const together = useMemo(() => tally(dice, sides, starts, rows, seed), [dice, sides, starts, rows, seed]);
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const lasts = [...new Set(starts.map((s) => path(faces, s).at(-1)!))].sort((a, b) => a - b);
  const meet = meeting(faces, starts);
  const status =
    starts.length === 1
      ? t("experiments.snake.play.status_one", { row: rows, start: starts[0], last: lasts[0] })
      : meet !== null
        ? t("experiments.snake.play.status_met", {
            row: rows,
            starts: list.format(starts.map(String)),
            meet,
            last: lasts[0],
          })
        : t("experiments.snake.play.status_apart", {
            row: rows,
            starts: list.format(starts.map(String)),
            count: lasts.length,
            lasts: list.format(lasts.map(String)),
          });
  const toggle = (die: number) => {
    const next = starts.includes(die) ? starts.filter((s) => s !== die) : [...starts, die];
    if (next.length > 0) onStarts(within(next, sides));
  };
  const all = everyStart(sides);
  return (
    <WidgetCard
      title={t("experiments.snake.play.title")}
      hint={t("experiments.snake.play.hint", { count: sides })}
      actions={
        <>
          <IconAction
            icon={Dices}
            label={t("experiments.snake.play.new")}
            disabled={rows >= MOST_ROWS}
            onClick={() => onThrow(rows + 1)}
          />
          {BATCHES.map((batch) => (
            <Button
              key={batch}
              size="sm"
              variant="secondary"
              disabled={rows >= MOST_ROWS}
              aria-label={t("experiments.snake.play.throw", { batch: formatNumber(batch, 0, locale) })}
              onClick={() => onThrow(Math.min(MOST_ROWS, rows + batch))}
            >
              +{formatNumber(batch, 0, locale)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <CheckboxGroup
            legend={t("experiments.snake.play.starts")}
            layout="horizontal"
            value={starts.map(String)}
            onChange={(next: string[]) => {
              if (next.length > 0) onStarts(within(next.map(Number), sides));
            }}
            options={all.map((die) => ({ value: String(die), label: String(die) }))}
          />
          <Button variant="secondary" size="sm" disabled={starts.length === sides} onClick={() => onStarts(all)}>
            <ListChecks className="size-4" aria-hidden />
            {t("experiments.snake.play.all", { count: sides })}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <AnimatedRow
              key={`${dice} ${sides} ${rowSeed} ${starts.join(" ")}`}
              faces={faces}
              sides={sides}
              starts={starts}
              onToggle={toggle}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.snake.play.caption", { row: rows.toLocaleString(locale), dice, count: sides })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "rows", label: t("experiments.snake.figures.rows"), value: rows, digits: 0 },
              { key: "together", label: t("experiments.snake.figures.together"), value: together, digits: 0 },
              {
                key: "share",
                label: t("experiments.snake.figures.share"),
                value: (100 * together) / rows,
                digits: 1,
              },
              {
                key: "chance",
                label: t("experiments.snake.figures.chance"),
                value: 100 * (1 - apart(starts, dice, sides)),
                digits: 2,
                held: !held.shown,
              },
              {
                key: "all",
                label: t("experiments.snake.figures.all", { count: sides }),
                value: 100 * (1 - apart(all, dice, sides)),
                digits: 2,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">{t("experiments.snake.play.expected", { count: sides })}</p>
          </HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The chance that the paths end together against the row's length, the
 *  starts ticked and every start: held with the answer, which it is. */
function LengthCard({ build, starts, held }: { build: Build; starts: number[]; held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dice, sides } = build;
  const rows = useMemo(() => {
    const these = apartCurve(starts, sides, MOST_ON_PAGE);
    const all = apartCurve(everyStart(sides), sides, MOST_ON_PAGE);
    const far = Math.max(...starts);
    return Array.from({ length: MOST_ON_PAGE - sides + 1 }, (_, k) => {
      const n = sides + k;
      return { x: n, these: 100 * (1 - these[n - far]), all: 100 * (1 - all[n - sides]) };
    });
  }, [starts, sides]);
  const series = [
    { key: "these", label: t("experiments.snake.length.these"), color: hue(FIRST_HUE) },
    { key: "all", label: t("experiments.snake.length.all", { count: sides }), color: hue(MEET_HUE) },
  ];
  return (
    <WidgetCard title={t("experiments.snake.length.title")} hint={t("experiments.snake.length.hint", { count: sides })}>
      {held.shown ? (
        <>
          <SeriesChart
            rows={rows}
            series={series}
            references={[{ axis: "x", value: dice, label: t("experiments.snake.length.now") }]}
            axes={[
              {
                id: "y",
                title: t("experiments.snake.length.value"),
                domain: [0, 100],
                format: (v) => formatNumber(v, 0, locale),
              },
            ]}
            x={{ key: "x", title: t("experiments.snake.length.dice"), format: (v) => formatNumber(v, 0, locale) }}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
        </>
      ) : (
        // One way to the answer on the page, the play card's.
        <p className="text-sm text-secondary">{t("experiments.frame.held")}</p>
      )}
    </WidgetCard>
  );
}

function SnakeChange({ build, onChange }: { build: Build; onChange: (next: Build) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <WidgetCard title={t("experiments.snake.change.title")} hint={t("experiments.snake.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.snake.change.dice")}
          unit=""
          value={build.dice}
          min={FEWEST_DICE}
          max={MOST_ON_PAGE}
          step={1}
          digits={0}
          onChange={(v) => onChange({ ...build, dice: Math.round(v) })}
        />
        <ToggleGroup
          label={t("experiments.snake.change.die")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={String(build.sides)}
          onChange={(v: string) => onChange({ ...build, sides: Number(v) })}
          options={DICE.map((sides) => ({
            value: String(sides),
            label: t("experiments.snake.change.die_option", { sides }),
          }))}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.snake.change.status", {
          mean: formatNumber(meanStep(build.sides), 1, locale),
          count: build.sides,
        })}
      </p>
    </WidgetCard>
  );
}
