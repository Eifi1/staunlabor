import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import {
  AlertBanner,
  Input,
  StaticLegend,
  seriesLegendEntries,
  useDescribeApiFailure,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { PiDateAnswer, PiDateRequest, PiFind } from "@/shared/types";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pi";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PiComputed, PiModel, PiTrick } from "./pi-sections";
import { type DigitRow, DigitsView } from "./pi-views";
import { useRunning } from "./play";
import type { PreviewProps } from "./preview-mode";
import {
  DECIMALS,
  FIRST_YEAR,
  LAST_YEAR,
  LONG_DATE,
  SHORT_DATE,
  STATION_DECIMALS,
  dateStrings,
  decimals,
  foundChance,
} from "./simulate/pi";
import { SIDE } from "./stage";
import { useExperimentsDefaults, usePiDate } from "./use-experiments";
import { IconAction } from "./play-controls";

const SHORT_HUE = 2;
const LONG_HUE = 4;

/** The chart: from a hundred decimals to a billion, at this many points a decade. */
const CHART_FROM = 2;
const CHART_TO = 9;
const CHART_PER_DECADE = 24;

/** The preview: two searches through the first decimals the browser computes
 *  itself, a date as six digits and the six 9s, so many places a second;
 *  held a moment at the end. */
const PREVIEW_STRINGS = ["230781", "999999"] as const;
const PREVIEW_DECIMALS = 1000;
const PREVIEW_PLACES_PER_S = 240;
const PREVIEW_HOLD_S = 2.5;
const PREVIEW_START_S = 0.6;

/** The days a random date is drawn from. */
const DAY_MS = 86_400_000;
const SPAN_START = Date.UTC(FIRST_YEAR, 0, 1);
const SPAN_DAYS = Math.round((Date.UTC(LAST_YEAR + 1, 0, 1) - SPAN_START) / DAY_MS);

/** A date as the field writes it, `YYYY-MM-DD`. */
function isoOf(date: PiDateRequest): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${String(date.year).padStart(4, "0")}-${two(date.month)}-${two(date.day)}`;
}

/** The field's text as a date the calendar has, or `null` while it is not one. */
function dateOf(iso: string): PiDateRequest | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return dateStrings(date.day, date.month, date.year) ? date : null;
}

/** A day of the span drawn from `u` in [0, 1). */
function randomDate(u: number): PiDateRequest {
  const day = new Date(SPAN_START + Math.min(SPAN_DAYS - 1, Math.floor(u * SPAN_DAYS)) * DAY_MS);
  return { year: day.getUTCFullYear(), month: day.getUTCMonth() + 1, day: day.getUTCDate() };
}

/** The answer for `strings`, not one still shown for the date before. */
function answerFor(data: PiDateAnswer | undefined, strings: [string, string] | null): PiDateAnswer | null {
  if (!data || !strings) return null;
  return data.short.string === strings[0] && data.long.string === strings[1] ? data : null;
}

/**
 * Your birthday in π (`experiments.pi`): a date searched as six digits and as
 * eight among the first million decimals of π, which the server computes once a
 * process and keeps (`POST /experiments/pi`; the browser never loads them); the
 * chance to find a string, a string's wait and a date's strings from the port
 * (`simulate/pi.ts`, held to the engine by `simulate.test.ts`).
 */
export function PiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.pi;
  const [mine, setMine] = useState<PiDateRequest | null>(null);
  const held = useHeld();
  const date = mine ?? first ?? null;
  const strings = date ? dateStrings(date.day, date.month, date.year) : null;
  const search = usePiDate(date && strings ? date : null);
  const answer = answerFor(search.data, strings);
  // A check case's "Set it up": its numbers are the page's own (the six 9s,
  // the chance, the wait); a case is an answer asked for, so the held one
  // comes out with it.
  useCheckSetting("pi", () => {
    held.show();
    return true;
  });
  const choose = (next: PiDateRequest) => {
    setMine(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="pi"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pi.at.station")}</p>
          <p>{t("experiments.pi.at.date")}</p>
          <p>{t("experiments.pi.at.here")}</p>
        </>
      }
      whatHappens={<PiModel />}
      computed={<PiComputed />}
      sweetSpot={<PiTrick examples={search.data?.examples ?? null} />}
    >
      {defaults.isPending || !date ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PiPlay
            date={date}
            answer={answer}
            error={search.isError ? search.error : null}
            held={held}
            onDate={choose}
          />
          <ChanceCard held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The two searches through the first decimals, place by place, each lit where
 *  it finds its digits; then again. */
export function PiPreview({ paused }: PreviewProps) {
  const text = useMemo(() => decimals(PREVIEW_DECIMALS), []);
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const places = PREVIEW_STRINGS.map((s) => text.indexOf(s) + 1);
  const loop = Math.max(...places) / PREVIEW_PLACES_PER_S + PREVIEW_HOLD_S;
  const scanned = 1 + Math.floor((time % loop) * PREVIEW_PLACES_PER_S);
  const rows: DigitRow[] = PREVIEW_STRINGS.map((string, k) => {
    const at = Math.min(scanned, places[k]);
    return {
      label: string,
      string: text.slice(at - 1, at - 1 + string.length),
      first: at,
      before: text.slice(Math.max(0, at - 1 - CONTEXT_SHOWN), at - 1),
      after: text.slice(at - 1 + string.length, at - 1 + string.length + CONTEXT_SHOWN),
      lit: at === places[k],
      hue: k === 0 ? SHORT_HUE : LONG_HUE,
    };
  });
  return <DigitsView rows={rows} />;
}

/** The digits either side the strip has room for. */
const CONTEXT_SHOWN = 14;

/** A find as a row of the strip, or the strings waiting for their answer. */
function rowOf(label: string, string: string, find: PiFind | null, hue: number): DigitRow {
  return {
    label,
    string,
    first: find ? find.first : undefined,
    before: find?.before ?? "",
    after: find?.after ?? "",
    lit: !!find && find.first !== null,
    hue,
  };
}

function PiPlay({
  date,
  answer,
  error,
  held,
  onDate,
}: {
  date: PiDateRequest;
  answer: PiDateAnswer | null;
  error: unknown;
  held: Held;
  onDate: (next: PiDateRequest) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const describe = useDescribeApiFailure();
  // The field's own text: a date half typed is not yet one to search, and the
  // field keeps it (a card built anew for each date would lose the caret).
  const [text, setText] = useState(() => isoOf(date));
  const [short, long] = dateStrings(date.day, date.month, date.year) ?? ["", ""];
  const shown = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, date.month - 1, date.day)).setUTCFullYear(date.year),
  );
  const place = (find: PiFind) =>
    find.first === null
      ? t("experiments.pi.play.absent", { string: find.string })
      : t("experiments.pi.play.found", {
          string: find.string,
          place: formatNumber(find.first, 0, locale),
          count: find.count,
        });
  const status = answer
    ? t("experiments.pi.play.status", { date: shown, short: place(answer.short), long: place(answer.long) })
    : t("experiments.pi.play.searching", { short, long });
  const rows = [
    rowOf(t("experiments.pi.view_short"), short, answer?.short ?? null, SHORT_HUE),
    rowOf(t("experiments.pi.view_long"), long, answer?.long ?? null, LONG_HUE),
  ];
  return (
    <WidgetCard
      title={t("experiments.pi.play.title")}
      hint={t("experiments.pi.play.hint", { first: FIRST_YEAR, last: LAST_YEAR })}
      actions={
        <IconAction
          icon={Shuffle}
          label={t("experiments.pi.play.random")}
          variant="secondary"
          onClick={() => {
            const next = randomDate(Math.random());
            setText(isoOf(next));
            onDate(next);
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <Input
            type="date"
            label={t("experiments.pi.play.date")}
            value={text}
            min="0001-01-01"
            max="9999-12-31"
            onChange={(event) => {
              setText(event.target.value);
              const next = dateOf(event.target.value);
              if (next) onDate(next);
            }}
          />
          <p className="text-sm text-secondary">{t("experiments.pi.play.strings", { short, long })}</p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <DigitsView rows={rows} />
            <figcaption className="text-center text-caption text-muted">{t("experiments.pi.play.caption")}</figcaption>
          </figure>
          {error ? (
            <AlertBanner tone="danger">{describe(error, t("experiments.failed"))}</AlertBanner>
          ) : (
            <p className="text-sm font-medium text-primary" role="status">
              {status}
            </p>
          )}
          {!answer && !error && <p className="text-sm text-secondary">{t("experiments.pi.play.first_time")}</p>}
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              {
                key: "short",
                label: t("experiments.pi.figures.short", { string: short }),
                value: answer?.short.first ?? null,
                digits: 0,
              },
              {
                key: "long",
                label: t("experiments.pi.figures.long", { string: long }),
                value: answer?.long.first ?? null,
                digits: 0,
              },
              {
                key: "short_chance",
                label: t("experiments.pi.figures.short_chance"),
                value: 100 * foundChance(DECIMALS, SHORT_DATE),
                digits: 1,
                held: !held.shown,
              },
              {
                key: "long_chance",
                label: t("experiments.pi.figures.long_chance"),
                value: 100 * foundChance(DECIMALS, LONG_DATE),
                digits: 1,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">{t("experiments.pi.play.expected")}</p>
          </HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The chance to find a date against the decimals searched, six digits and
 *  eight, the page's million and the station's ten million marked: held with
 *  the answer, which it is. */
function ChanceCard({ held }: { held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: (CHART_TO - CHART_FROM) * CHART_PER_DECADE + 1 }, (_, i) => {
        const x = CHART_FROM + i / CHART_PER_DECADE;
        const n = Math.round(10 ** x);
        return { x, short: 100 * foundChance(n, SHORT_DATE), long: 100 * foundChance(n, LONG_DATE) };
      }),
    [],
  );
  const series = [
    { key: "short", label: t("experiments.pi.chance.short"), color: hue(SHORT_HUE) },
    { key: "long", label: t("experiments.pi.chance.long"), color: hue(LONG_HUE) },
  ];
  return (
    <WidgetCard title={t("experiments.pi.chance.title")} hint={t("experiments.pi.chance.hint")}>
      {held.shown ? (
        <>
          <SeriesChart
            rows={rows}
            series={series}
            references={[
              { axis: "x", value: Math.log10(DECIMALS), label: t("experiments.pi.chance.page") },
              { axis: "x", value: Math.log10(STATION_DECIMALS), label: t("experiments.pi.chance.station") },
            ]}
            axes={[
              {
                id: "y",
                title: t("experiments.pi.chance.value"),
                domain: [0, 100],
                format: (v) => formatNumber(v, 0, locale),
              },
            ]}
            x={logX({ key: "x", title: t("experiments.pi.chance.decimals"), locale })}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
          <p className="text-sm text-secondary">{t("experiments.pi.chance.read")}</p>
        </>
      ) : (
        // One way to the answer on the page, the play card's.
        <p className="text-sm text-secondary">{t("experiments.frame.held")}</p>
      )}
    </WidgetCard>
  );
}
