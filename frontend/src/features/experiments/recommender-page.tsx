import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpDown, RotateCcw, Shuffle } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { RecommenderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/recommender";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RecommenderComputed, RecommenderModel, RecommenderTrick } from "./recommender-sections";
import { FILMS, NAMES, TableView } from "./recommender-views";
import {
  MOST_CHANCE,
  MOST_RATED,
  MOST_TASTE,
  STARS,
  guess,
  town,
  type Guess,
  type Table,
} from "./simulate/recommender";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: another reader every few seconds, the page's own first. */
const PREVIEW = {
  every_s: 2.5,
  readers: [
    [1, 4, 2, 2, 5],
    [1, 5, 1, 4, 3],
    [2, 3, 5, 1, 4],
  ],
} as const;

const TABLES: readonly Table[] = ["eight", "paper"];

/** The reader's stars the other way round: five become one, a film not seen stays so. */
const turned = (stars: readonly number[]) => stars.map((star) => (star === 0 ? 0 : STARS + 1 - star));

/** What the table says; null for a reader who has rated nothing. */
const ask = (stars: readonly number[], table: Table) => (stars.some((star) => star > 0) ? guess(stars, table) : null);

/** The stars a check case sets, a digit a film; the reader's own if it sets none. */
const starsOf = (asked: string | number | undefined, own: number[]) =>
  typeof asked === "string" && /^[0-5]{5}$/.test(asked) ? [...asked].map(Number) : own;

/**
 * Who likes what you like (`experiments.recommender`): the reader gives five kinds of film their stars, and the sixth is guessed
 * from those who judged alike, or the other way round. Then a town in which the guess is put to the test. Everything from the
 * browser port (`simulate/recommender.ts`, held to the engine by `simulate.test.ts`). No route; nothing stored or sent.
 */
export function RecommenderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.recommender;
  const [here, setHere] = useState<RecommenderRequest | null>(null);
  const setup = here ?? data ?? null;
  const stars = setup?.stars;
  const table = setup?.table;
  const said = useMemo(() => (stars && table ? ask(stars, table) : null), [stars, table]);
  // A case's "Set it up": the stars and their table, or the town.
  useCheckSetting("recommender", (asked) => {
    if (!setup) return false;
    setHere({
      ...setup,
      stars: starsOf(asked.stars, setup.stars),
      table: TABLES.find((one) => one === asked.table) ?? setup.table,
      seed: settingNumber(asked, "seed", setup.seed),
      taste: settingNumber(asked, "taste", setup.taste),
      chance: settingNumber(asked, "chance", setup.chance),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="recommender"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.recommender.at.rate")}</p>
          <p>{t("experiments.recommender.at.others")}</p>
        </>
      }
      whatHappens={<RecommenderModel />}
      computed={<RecommenderComputed />}
      sweetSpot={setup ? <RecommenderTrick table={setup.table} said={said} /> : null}
    >
      {!setup || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RatingCard setup={setup} start={data} said={said} onSetup={setHere} />
          <TownCard setup={setup} onSetup={setHere} />
        </>
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  setup: RecommenderRequest;
  onSetup: (next: RecommenderRequest) => void;
}

/** The reader's stars, everybody else's, and the guess. */
function RatingCard({ setup, start, said, onSetup }: CardProps & { start: RecommenderRequest; said: Guess | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.recommender.play.${key}`);
  const { stars, table } = setup;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup({ ...setup, stars: turned(stars) })}>
            <ArrowUpDown className="size-4" aria-hidden />
            {p("turn")}
          </Button>
          <IconAction
            icon={RotateCcw}
            label={p("again")}
            variant="secondary"
            onClick={() => onSetup({ ...setup, stars: start.stars, table: start.table })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <TableView stars={stars} table={table} said={said} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status table={table} said={said} />
        </div>
        <div className={SIDE.column}>
          {stars.map((star, film) => (
            <SliderField
              key={FILMS[film]}
              label={t(`experiments.recommender.films.${FILMS[film]}`)}
              unit=""
              value={star}
              min={0}
              max={STARS}
              step={1}
              digits={0}
              hint={film === 0 ? p("unseen") : undefined}
              onChange={(v) =>
                onSetup({ ...setup, stars: stars.map((old, i) => (i === film ? whole(v, 0, STARS) : old)) })
              }
            />
          ))}
          <ToggleGroup
            label={p("table")}
            labelPlacement="above"
            size="sm"
            value={table}
            onChange={(next: Table) => onSetup({ ...setup, table: next })}
            options={TABLES.map((value) => ({ value, label: p(`tables.${value}`) }))}
          />
          {table === "paper" && <p className="text-sm text-secondary">{p("paper")}</p>}
          <Figures
            tiles={[
              { key: "guess", label: p("guess"), value: said?.stars, digits: 2 },
              { key: "everyone", label: p("everyone"), value: said?.everyone, digits: 2 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));

/** The line under the drawing: the guess and who weighs most, or why there is none. */
function Status({ table, said }: { table: Table; said: Guess | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.recommender.status.${key}`, values);
  const n = (value: number) => formatNumber(value, 1, locale);
  const line = () => {
    if (said?.stars == null || said.value == null) return s("none");
    const weights = said.voices.map((voice) => Math.abs(voice.likeness));
    const most = Math.max(...weights) - 1e-9;
    const names = NAMES[table].filter((_, i) => weights[i] > most).join(", ");
    const [value, stars] = [n(said.value), n(said.stars)];
    return [s("guess", { stars, names }), ...(value === stars ? [] : [s("edge", { value, stars })])].join(" ");
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {line()}
    </p>
  );
}

/** The three rules, in the engine's order; their names are `experiments.recommender.rules`. */
const RULES = ["film", "strict", "like"] as const;

/** The town in which the guess is put to the test: how far three rules miss after so many films rated. */
function TownCard({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const q = (key: string) => t(`experiments.recommender.town.${key}`);
  // The town takes some 50 ms: a slider's drag must not wait for it.
  const { seed, taste, chance } = useDeferredValue(setup);
  const { rated } = setup;
  const misses = useMemo(() => town(seed, taste, chance), [seed, taste, chance]);
  const rows = misses.map(([film, strict, like], i) => ({ films: i + 2, film, strict, like }));
  const series = RULES.map((rule, i) => ({
    key: rule,
    label: t(`experiments.recommender.rules.${rule}`),
    color: hue([3, 1, 0][i]),
    dashed: rule === "film",
  }));
  return (
    <WidgetCard
      title={q("title")}
      hint={q("hint")}
      actions={
        <IconAction
          icon={Shuffle}
          label={q("other")}
          variant="secondary"
          onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) >>> 0 })}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1" data-no-dock>
            <SeriesChart
              rows={rows}
              series={series}
              axes={[
                { id: "y", title: q("miss"), includeZero: true, format: (value) => formatNumber(value, 1, locale) },
              ]}
              x={{ key: "films", title: q("films"), format: (value) => formatNumber(value, 0, locale) }}
              references={[{ key: "rated", axis: "x", value: rated }]}
            />
            <StaticLegend entries={seriesLegendEntries(series)} />
            <figcaption className="text-center text-caption text-muted">{q("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={q("rated")}
            unit=""
            value={rated}
            min={2}
            max={MOST_RATED}
            step={1}
            digits={0}
            onChange={(v) => onSetup({ ...setup, rated: whole(v, 2, MOST_RATED) })}
          />
          <SliderField
            label={q("taste")}
            unit=""
            value={setup.taste}
            min={0}
            max={MOST_TASTE}
            step={0.1}
            digits={1}
            hint={q("taste_hint")}
            onChange={(v) => onSetup({ ...setup, taste: Math.min(MOST_TASTE, Math.max(0, v)) })}
          />
          <SliderField
            label={q("chance")}
            unit=""
            value={setup.chance}
            min={0}
            max={MOST_CHANCE}
            step={0.1}
            digits={1}
            hint={q("chance_hint")}
            onChange={(v) => onSetup({ ...setup, chance: Math.min(MOST_CHANCE, Math.max(0, v)) })}
          />
          <Figures
            title={q("figures")}
            tiles={RULES.map((rule, i) => ({
              key: rule,
              label: t(`experiments.recommender.rules.${rule}`),
              value: misses[rated - 2][i],
              digits: 2,
            }))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** One reader after the other, each with the guess for the sixth film. */
export function RecommenderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const own = defaults.data?.recommender.stars;
  const clock = useRef(0);
  const [turn, setTurn] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTurn(Math.floor(clock.current / PREVIEW.every_s));
  });
  if (!own) return <PreviewPending />;
  const readers = [own, ...PREVIEW.readers];
  const stars = readers[turn % readers.length];
  return <TableView stars={stars} table="eight" said={ask(stars, "eight")} />;
}
