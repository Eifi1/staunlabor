import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import {
  AlertBanner,
  Button,
  Input,
  StaticLegend,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  seriesLegendEntries,
  useDescribeApiFailure,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { PiDateAnswer, PiDateRequest, PiFind } from "@/shared/types";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import type { PreviewProps } from "./preview-mode";
import {
  DECIMALS,
  EXAMPLES,
  FIRST_YEAR,
  LAST_YEAR,
  LONG_DATE,
  SHORT_DATE,
  STATION_DECIMALS,
  borders,
  dateStrings,
  decimals,
  expectedWait,
  foundChance,
} from "./simulate/pi";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults, usePiDate } from "./use-experiments";

/** The strip of digits: slots across, a slot's width, the margin, a row's height. */
const VIEW = { width: 320, margin: 8, slots: 34, row: 58, top: 4 } as const;
const SLOT = (VIEW.width - 2 * VIEW.margin) / VIEW.slots;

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

/** One search in the strip: its digits, where they stand (`undefined` while
 *  the server is asked, `null` where they are not there), the decimals round
 *  them, and whether they are found (lit) or only being looked at. */
interface DigitRow {
  label: string;
  string: string;
  first: number | null | undefined;
  before: string;
  after: string;
  lit: boolean;
  hue: number;
}

/**
 * The decimals round each search as a strip: the digits searched for in the
 * middle, boxed and lit in their colour where they stand, the decimals before
 * and after them fading out, "3." ahead of the first; a dashed, empty box where
 * they are not among the million.
 */
function DigitsView({ rows }: { rows: DigitRow[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = VIEW.top + rows.length * VIEW.row;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.pi.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {rows.map((row, r) => {
        const y = VIEW.top + r * VIEW.row;
        const k = row.string.length;
        const start = Math.floor((VIEW.slots - k) / 2);
        const side = Math.min(start, VIEW.slots - start - k);
        const before = row.first ? row.before.slice(-side) : "";
        const after = row.first ? row.after.slice(0, side) : "";
        const x = (slot: number) => VIEW.margin + (slot + 0.5) * SLOT;
        const fade = (distance: number) => 1 - (0.75 * distance) / side;
        const colour = hue(row.hue);
        const where =
          row.first === undefined
            ? t("experiments.pi.view_searching")
            : row.first === null
              ? t("experiments.pi.view_absent")
              : t("experiments.pi.view_place", { place: formatNumber(row.first, 0, locale) });
        // "3." ahead of the first decimal, where the strip reaches back to it.
        const lead = row.first !== null && row.first !== undefined && row.first - 1 < side ? "3." : "";
        return (
          <g key={r}>
            <text x={VIEW.margin} y={y + 15} fontSize={11} className="fill-current">
              {row.label}
            </text>
            <text x={VIEW.width - VIEW.margin} y={y + 15} fontSize={11} textAnchor="end" fill={colour}>
              {where}
            </text>
            <rect
              x={VIEW.margin + start * SLOT - 1.5}
              y={y + 23}
              width={k * SLOT + 3}
              height={24}
              rx={4}
              fill={row.lit ? colour : "none"}
              fillOpacity={row.lit ? 0.22 : 0}
              stroke={row.first === null ? "currentColor" : colour}
              strokeWidth={row.lit ? 2 : 1.25}
              strokeDasharray={row.first === null ? "3 3" : undefined}
              vectorEffect="non-scaling-stroke"
            />
            {row.first !== null &&
              [...row.string].map((digit, i) => (
                <text
                  key={`m${i}`}
                  x={x(start + i)}
                  y={y + 40}
                  fontSize={14}
                  textAnchor="middle"
                  fontFamily="ui-monospace, monospace"
                  fontWeight={row.lit ? 700 : 400}
                  className="fill-current"
                >
                  {row.first === undefined ? "·" : digit}
                </text>
              ))}
            {row.first === null && (
              <text
                x={x(start + (k - 1) / 2)}
                y={y + 40}
                fontSize={13}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
                opacity={0.6}
              >
                {row.string}
              </text>
            )}
            {[...before].map((digit, i) => (
              <text
                key={`b${i}`}
                x={x(start - before.length + i)}
                y={y + 40}
                fontSize={13}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
                opacity={fade(before.length - i)}
              >
                {digit}
              </text>
            ))}
            {lead && (
              <text
                x={VIEW.margin + (start - before.length) * SLOT - 1}
                y={y + 40}
                fontSize={13}
                textAnchor="end"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
              >
                {lead}
              </text>
            )}
            {[...after].map((digit, i) => (
              <text
                key={`a${i}`}
                x={x(start + k + i)}
                y={y + 40}
                fontSize={13}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
                opacity={fade(i + 1)}
              >
                {digit}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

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
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const next = randomDate(Math.random());
            setText(isoOf(next));
            onDate(next);
          }}
        >
          <Shuffle className="size-4" aria-hidden />
          {t("experiments.pi.play.random")}
        </Button>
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

function PiModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.pi.symbols.${key}`);
  const n = { tex: "N", meaning: s("N"), unit: "1" };
  const k = { tex: "k", meaning: s("k"), unit: "1" };
  const lambda = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1" };
  return (
    <>
      <p>{t("experiments.pi.model.intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{N - k + 1}{10^{k}}`}
        reads={t("experiments.pi.model.finds")}
        symbols={[lambda, n, k]}
      />
      <Equation
        tex={String.raw`P = 1 - e^{-\lambda}`}
        reads={t("experiments.pi.model.chance")}
        symbols={[{ tex: "P", meaning: s("P"), unit: "1" }, lambda]}
      />
      <Figures
        tiles={[
          {
            key: "six_page",
            label: t("experiments.pi.model.six_page"),
            value: 100 * foundChance(DECIMALS, SHORT_DATE),
            digits: 1,
          },
          {
            key: "eight_page",
            label: t("experiments.pi.model.eight_page"),
            value: 100 * foundChance(DECIMALS, LONG_DATE),
            digits: 1,
          },
          {
            key: "six_station",
            label: t("experiments.pi.model.six_station"),
            value: 100 * foundChance(STATION_DECIMALS, SHORT_DATE),
            digits: 3,
          },
          {
            key: "eight_station",
            label: t("experiments.pi.model.eight_station"),
            value: 100 * foundChance(STATION_DECIMALS, LONG_DATE),
            digits: 1,
          },
        ]}
      />
      <p>{t("experiments.pi.model.station")}</p>
      <p>{t("experiments.pi.model.real")}</p>
    </>
  );
}

function PiComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pi.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      {/* On two lines and three: on one, each ran past a phone's screen. */}
      <Equation
        tex={String.raw`\begin{aligned} \frac{1}{\pi} &= \frac{\sqrt{10005}}{4270934400} \sum_{j=0}^{\infty} t_j, \\ t_j &= \frac{(-1)^j\,(6j)!\,(A + B\,j)}{(3j)!\,(j!)^3\,C^{3j}} \end{aligned}`}
        reads={c("series")}
        symbols={[
          { tex: "t_j", meaning: c("t"), unit: "1" },
          { tex: "j", meaning: c("j"), unit: "1" },
          { tex: "A, B, C", meaning: c("abc"), unit: "1" },
        ]}
      />
      <p>{c("split")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P_{ab} &= P_{am}\,P_{mb}, \quad Q_{ab} = Q_{am}\,Q_{mb}, \\ T_{ab} &= Q_{mb}\,T_{am} + P_{am}\,T_{mb}, \\ \pi &= \frac{426880\,\sqrt{10005}\;Q_{0n}}{T_{0n}} \end{aligned}`}
        reads={c("join")}
        symbols={[
          { tex: "P, Q, T", meaning: c("PQT"), unit: "1" },
          { tex: "a, m, b", meaning: c("amb"), unit: "1" },
          { tex: "n", meaning: c("n"), unit: "1" },
        ]}
      />
      <p>{c("kept")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The strings the page tabulates: their borders, their wait, and where the
 *  server found them in the million. */
function PiTrick({ examples }: { examples: PiFind[] | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.pi.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.pi.sweet.trick")}</p>
      <Equation
        tex={String.raw`W = \sum_{L \in R} 10^{L}`}
        reads={t("experiments.pi.sweet.wait")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "1" },
          { tex: "R", meaning: s("R") },
          { tex: "L", meaning: s("L"), unit: "1" },
        ]}
      />
      <Table density="compact" aria-label={t("experiments.pi.sweet.table")}>
        <TableHead>
          <TableRow>
            <TableHeaderCell>{t("experiments.pi.sweet.string")}</TableHeaderCell>
            <TableHeaderCell>{t("experiments.pi.sweet.borders")}</TableHeaderCell>
            <TableHeaderCell align="end">{t("experiments.pi.sweet.waits")}</TableHeaderCell>
            <TableHeaderCell align="end">{t("experiments.pi.sweet.first")}</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {EXAMPLES.map((string) => {
            const found = examples?.find((e) => e.string === string);
            const ends = borders(string);
            return (
              <TableRow key={string}>
                <TableHeaderCell scope="row" size="sm">
                  <span className="font-mono">{string}</span>
                </TableHeaderCell>
                <TableCell className="tabular-nums">{ends.length > 0 ? ends.join(", ") : "–"}</TableCell>
                <TableCell align="end" className="tabular-nums">
                  {formatNumber(expectedWait(string), 0, locale)}
                </TableCell>
                <TableCell align="end" className="tabular-nums">
                  {found === undefined
                    ? "…"
                    : found.first === null
                      ? t("experiments.pi.sweet.none")
                      : formatNumber(found.first, 0, locale)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p>{t("experiments.pi.sweet.clumps")}</p>
      <p>{t("experiments.pi.sweet.luck")}</p>
      <p>{t("experiments.pi.sweet.nines")}</p>
    </>
  );
}
