/**
 * The drawings of the invisible ink's page: `SheetView`, `PaceChart`, `WindowChart`, and how a time is written.
 *
 * Apart from `invisibleink-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `invisibleink-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/invisibleink.ts`), and so are the two colours of the sheet.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST, SEEN, browning, colour, figures, type InvisibleinkFigures, type Sheet } from "./simulate/invisibleink";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The page's clock ends here, s: some 116 days. */
export const LAST_S = 1e7;
const DECADES = Math.log10(LAST_S);

/** The units of time: each up to this many seconds. */
const UNITS = [
  { key: "s", seconds: 1, below: 90 },
  { key: "min", seconds: 60, below: 5_400 },
  { key: "h", seconds: 3_600, below: 172_800 },
  { key: "d", seconds: 86_400, below: Infinity },
] as const;

/** A time in the unit that suits it, with one decimal below ten. */
export function inUnits(seconds: number) {
  const unit = UNITS.find(({ below }) => seconds < below) ?? UNITS[UNITS.length - 1];
  const value = seconds / unit.seconds;
  return { value, digits: value < 9.95 ? 1 : 0, unit: `experiments.invisibleink.unit.${unit.key}` };
}

/** Times as words: "46 s", "1.3 h". */
function useDuration() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (seconds: number) => {
    const { value, digits, unit } = inUnits(seconds);
    return `${formatNumber(value, digits, locale)}${NBSP}${t(unit)}`;
  };
}

const cssLab = (delta: number) => {
  const [l, a, b] = colour(delta);
  return `lab(${l.toFixed(2)}% ${a.toFixed(2)} ${b.toFixed(2)})`;
};

/** The secret: a house, the way from it and the spot marked with a cross. No letters, so it reads in every language. */
const HOUSE = "M66,212 V158 L102,126 L138,158 V212 Z M92,212 V182 H112 V212";
const WAY = "M150,204 C196,220 192,128 240,144 S306,190 314,134";
const CROSS = "M298,80 l34,34 M332,80 l-34,34";

/** The sheet from above, with its writing, how warm it is and for how long. */
export function SheetView({ sheet, shown }: { sheet: Sheet; shown: InvisibleinkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const duration = useDuration();
  const ink = cssLab(shown.ink_delta);
  return (
    <svg
      viewBox="0 0 400 260"
      role="img"
      aria-label={t("experiments.invisibleink.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={20} y={30} fontSize={16} fontWeight={600} className="fill-current">
        {`${formatNumber(sheet.temperature_c, 0, locale)}${NBSP}°C`}
      </text>
      <text x={380} y={30} fontSize={16} fontWeight={600} textAnchor="end" className="fill-current">
        {duration(sheet.seconds)}
      </text>
      <rect data-testid="paper" x={20} y={46} width={360} height={196} rx={3} fill={cssLab(shown.paper_delta)} />
      <g data-testid="ink" fill="none" stroke={ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
        <path d={HOUSE} />
        <path d={WAY} strokeDasharray="12 15" />
        <path d={CROSS} />
      </g>
    </svg>
  );
}

/** Where the marks on an axis of time stand: how many of which unit. */
const TIME_MARKS = [
  { key: "s", count: 1, seconds: 1 },
  { key: "min", count: 1, seconds: 60 },
  { key: "h", count: 1, seconds: 3_600 },
  { key: "d", count: 1, seconds: 86_400 },
  { key: "d", count: 100, seconds: 8_640_000 },
] as const;

/** Two lines of a legend: ink in the first hue, paper in the second. */
function Legend({ ink, paper }: { ink: string; paper: string }) {
  const hue = useChartHue();
  return [ink, paper].map((words, k) => (
    <g key={words}>
      <path d={`M10,${14 + 20 * k} h20`} stroke={hue(k)} strokeWidth={3.5} />
      <text x={36} y={18 + 20 * k} fontSize={13} className="fill-current">
        {words}
      </text>
    </g>
  ));
}

/** The browning over the time, in its own units. */
const PACE = { width: 360, height: 256, left: 38, right: 336, top: 72, base: 208, samples: 100 } as const;

/** How brown ink and paper get over the time, whose axis goes in powers of ten: heat shifts both curves alike. */
export function PaceChart({ sheet, shown }: { sheet: Sheet; shown: InvisibleinkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (seconds: number) => PACE.left + (Math.log10(Math.max(1, seconds)) / DECADES) * (PACE.right - PACE.left);
  const y = (delta: number) => PACE.base - (delta / MOST) * (PACE.base - PACE.top);
  const curve = (inked: boolean) =>
    Array.from({ length: PACE.samples + 1 }, (_, k) => {
      const seconds = 10 ** ((DECADES * k) / PACE.samples);
      const delta = browning({ ...sheet, seconds }, inked);
      return `${k ? "L" : "M"}${x(seconds).toFixed(2)},${y(delta).toFixed(2)}`;
    }).join(" ");
  const now = x(sheet.seconds);
  return (
    <svg
      viewBox={`0 0 ${PACE.width} ${PACE.height}`}
      role="img"
      aria-label={t("experiments.invisibleink.view_pace")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend ink={t("experiments.invisibleink.chart.ink")} paper={t("experiments.invisibleink.chart.paper")} />
      <text x={8} y={60} fontSize={13} className="fill-current">
        {t("experiments.invisibleink.chart.delta")}
      </text>
      <path d={`M${PACE.left},${PACE.top} V${PACE.base} H${PACE.right}`} fill="none" stroke="currentColor" />
      <path d={`M${PACE.left},${y(SEEN).toFixed(2)} H${PACE.right}`} stroke="currentColor" strokeDasharray="4 4" />
      <path d={`M${now.toFixed(2)},${PACE.top} V${PACE.base}`} stroke="currentColor" strokeOpacity={0.5} />
      <path d={curve(false)} fill="none" stroke={hue(1)} strokeWidth={3.5} />
      <path d={curve(true)} fill="none" stroke={hue(0)} strokeWidth={3.5} />
      <circle cx={now} cy={y(shown.paper_delta)} r={5} fill={hue(1)} stroke="currentColor" />
      <circle cx={now} cy={y(shown.ink_delta)} r={5} fill={hue(0)} stroke="currentColor" />
      {[0, 20, 40, 60].map((delta) => (
        <text key={delta} x={PACE.left - 6} y={y(delta) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(delta, 0, locale)}
        </text>
      ))}
      {TIME_MARKS.map(({ key, count, seconds }) => (
        <text
          key={seconds}
          x={x(seconds)}
          y={PACE.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {`${count}${NBSP}${t(`experiments.invisibleink.unit.${key}`)}`}
        </text>
      ))}
      <text x={PACE.right} y={PACE.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.invisibleink.chart.time")}
      </text>
    </svg>
  );
}

/** The window over the temperature, in its own units: from the sliders' lowest to their highest temperature. */
const WINDOW = { width: 360, height: 256, left: 56, right: 340, top: 52, base: 208, from: 100, to: 220, samples: 24 };

/** When ink and paper turn, over the temperature: between the two lines the writing stands on a white sheet. */
export function WindowChart({ sheet }: { sheet: Sheet }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (celsius: number) =>
    WINDOW.left + ((celsius - WINDOW.from) / (WINDOW.to - WINDOW.from)) * (WINDOW.right - WINDOW.left);
  const y = (seconds: number) =>
    WINDOW.base - (Math.log10(Math.max(1, seconds)) / DECADES) * (WINDOW.base - WINDOW.top);
  const turns = Array.from({ length: WINDOW.samples + 1 }, (_, k) => {
    const celsius = WINDOW.from + ((WINDOW.to - WINDOW.from) * k) / WINDOW.samples;
    const { ink_turns_s: ink, paper_turns_s: paper } = figures({ ...sheet, temperature_c: celsius });
    const at = x(celsius).toFixed(2);
    return { ink: `${at},${y(ink).toFixed(2)}`, paper: `${at},${y(paper).toFixed(2)}` };
  });
  const [inkLine, paperLine] = [turns.map((p) => p.ink), turns.map((p) => p.paper)];
  const now = figures(sheet);
  const at = x(sheet.temperature_c);
  return (
    <svg
      viewBox={`0 0 ${WINDOW.width} ${WINDOW.height}`}
      role="img"
      aria-label={t("experiments.invisibleink.view_window")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend
        ink={t("experiments.invisibleink.chart.ink_turns")}
        paper={t("experiments.invisibleink.chart.paper_turns")}
      />
      <polygon points={[...inkLine, ...[...paperLine].reverse()].join(" ")} fill={hue(0)} fillOpacity={0.15} />
      <path d={`M${WINDOW.left},${WINDOW.top} V${WINDOW.base} H${WINDOW.right}`} fill="none" stroke="currentColor" />
      <polyline points={paperLine.join(" ")} fill="none" stroke={hue(1)} strokeWidth={3.5} />
      <polyline points={inkLine.join(" ")} fill="none" stroke={hue(0)} strokeWidth={3.5} />
      <circle cx={at} cy={y(now.paper_turns_s)} r={5} fill={hue(1)} stroke="currentColor" />
      <circle cx={at} cy={y(now.ink_turns_s)} r={5} fill={hue(0)} stroke="currentColor" />
      {TIME_MARKS.map(({ key, count, seconds }) => (
        <text
          key={seconds}
          x={WINDOW.left - 6}
          y={y(seconds) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {`${count}${NBSP}${t(`experiments.invisibleink.unit.${key}`)}`}
        </text>
      ))}
      {[100, 140, 180, 220].map((celsius) => (
        <text
          key={celsius}
          x={x(celsius)}
          y={WINDOW.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      <text x={WINDOW.right} y={WINDOW.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.invisibleink.chart.temperature")}
      </text>
    </svg>
  );
}
