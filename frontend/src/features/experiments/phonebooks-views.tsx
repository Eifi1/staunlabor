/**
 * The drawings of the page of two books that will not part: `SceneView` (both books from the side, their sheets coloured by the pull each
 * carries, above them the whole pull on a scale with a person, a car and two armoured vehicles) and `SheetsChart` (the pull against the number
 * of sheets, whole and with every other one out); and the words for a force and a weight (`useBookWords`).
 *
 * Apart from `phonebooks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `phonebooks-sections.tsx` the text. Every number drawn is the port's (`simulate/phonebooks.ts`); ten sheets stand for all of a book's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHART_SHEETS, ladder, OUTER_N, sheetN, SHEETS, type BookFigures, type Setup } from "./simulate/phonebooks";
import { STAGE, VIEW_FRAME } from "./stage";

/** A sheet that carries next to nothing, and one at its limit: the same in both themes. */
const SLACK = "rgb(120 134 150)";
const TAUT = "rgb(222 70 40)";

/** The page's words, and a force and a weight in the unit that suits them, with a hard space. */
export function useBookWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return {
    say: (key: string, values: Record<string, string> = {}) => t(`experiments.phonebooks.${key}`, values),
    n,
    force: (newton: number) =>
      newton >= 1000
        ? `${n(newton / 1000, 1)}\u00a0kN`
        : `${n(newton, newton >= 100 ? 0 : newton >= 1 ? 1 : 2)}\u00a0N`,
    weight: (kg: number) => (kg < 1 ? `${n(1000 * kg, 0)}\u00a0g` : `${n(kg, kg < 10 ? 1 : 0)}\u00a0kg`),
  };
}

/** The scene in its own units: its middle, units a millimetre along the books, and how long a page is, mm. */
const SCENE = { width: 400, height: 316, cx: 200, cy: 208, perMm: 0.74, page: 250 } as const;
/** So many sheets stand for a book's, or half as many with every other one out. */
const DRAWN = 10;
/** The scale: from a hundredth of a newton to 100 kN, a power of ten as wide as the next. */
const SCALE = { left: 20, right: 380, top: 50, low: -2, high: 5 } as const;

const along = (newton: number) => {
  const share = (Math.log10(newton) - SCALE.low) / (SCALE.high - SCALE.low);
  return SCALE.left + Math.min(1, Math.max(0, share)) * (SCALE.right - SCALE.left);
};

/** The whole pull on a scale of powers of ten; it stays empty where the paper tears first. */
function ForceScale({ f }: { f: BookFigures }) {
  const { say, force } = useBookWords();
  const names = ["person", "car", "tanks"] as const;
  return (
    <g fontSize={11} className="fill-current">
      {names.map((name, k) => {
        const x = along(f.marks_n[k]);
        const y = 42 - 14 * k;
        return (
          <g key={name}>
            <text x={x - 4} y={y} textAnchor="end">
              {say(`scene.${name}`)}
            </text>
            <line x1={x} y1={y - 8} x2={x} y2={SCALE.top + 12} stroke="currentColor" />
          </g>
        );
      })}
      <rect
        x={SCALE.left}
        y={SCALE.top}
        width={SCALE.right - SCALE.left}
        height={12}
        fill="none"
        stroke="currentColor"
      />
      {f.slide_n !== null && (
        <rect
          data-testid="pull-bar"
          x={SCALE.left}
          y={SCALE.top}
          width={along(f.slide_n) - SCALE.left}
          height={12}
          fill={TAUT}
          opacity={0.8}
        />
      )}
      {[0.01, 1, 100, 10_000].map((newton) => (
        <text key={newton} x={along(newton)} y={SCALE.top + 25} textAnchor="middle">
          {newton === 1 ? "1\u00a0N" : newton === 10_000 ? "10\u00a0kN" : force(newton)}
        </text>
      ))}
      <text x={SCENE.cx} y={98} fontSize={14} fontWeight={600} textAnchor="middle">
        {f.slide_n === null ? say("scene.tears") : say("scene.pull", { force: force(f.slide_n) })}
      </text>
    </g>
  );
}

/** One book: its sheets from the spine through the gap into the overlap, the other book's between them. */
function Book({ setup, f, side, half }: { setup: Setup; f: BookFigures; side: 1 | -1; half: number }) {
  const whole = setup.books === "whole";
  const count = whole ? DRAWN : DRAWN / 2;
  const step = (2 * half) / DRAWN;
  const spine = SCENE.cx + (side * (SCENE.page + setup.gap_mm) * SCENE.perMm) / 2;
  const meets = spine - side * setup.gap_mm * SCENE.perMm;
  const ends = spine - side * SCENE.page * SCENE.perMm;
  const middle = (count - 1) / 2;
  return (
    <g data-testid={side === 1 ? "book-right" : "book-left"}>
      {Array.from({ length: count }, (_, k) => {
        const from = k - middle;
        const pull = sheetN(setup, Math.abs(from) / middle);
        const taut = Math.log(pull / OUTER_N) / Math.log(f.strength_n / OUTER_N);
        const over = f.tears && pull >= f.strength_n;
        const lies = SCENE.cy + (2 * from + side / 2) * step;
        const bound = whole ? SCENE.cy + from * step : lies;
        return (
          <polyline
            key={k}
            data-testid={over ? "sheet-over" : "sheet"}
            points={`${spine.toFixed(1)},${bound.toFixed(1)} ${meets.toFixed(1)},${lies.toFixed(1)} ${ends.toFixed(1)},${lies.toFixed(1)}`}
            fill="none"
            stroke={`color-mix(in srgb, ${TAUT} ${(100 * taut).toFixed(0)}%, ${SLACK})`}
            strokeWidth={1.5 + 1.5 * taut}
            strokeDasharray={over ? "7 3" : undefined}
          />
        );
      })}
      <rect
        x={side === 1 ? spine : spine - 8}
        y={SCENE.cy - half - 4}
        width={8}
        height={2 * half + 8}
        fill="currentColor"
      />
      <path
        d={`M${(spine + side * 11).toFixed(1)} ${SCENE.cy}h${side * 14}m${-side * 6} -5l${side * 6} 5l${-side * 6} 5`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** Both books from the side, pulled at their spines; heights are drawn larger than lengths. */
export function SceneView({ setup, f }: { setup: Setup; f: BookFigures }) {
  const { say } = useBookWords();
  const half = 20 + 0.85 * (setup.sheets / 2) * setup.thickness_mm;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ForceScale f={f} />
      <Book setup={setup} f={f} side={-1} half={half} />
      <Book setup={setup} f={f} side={1} half={half} />
    </svg>
  );
}

/** The chart's frame in its own units. */
const CHART = { width: 330, height: 262, left: 54, right: 314, top: 78, base: 218, low: -2, high: 5 } as const;
const across = (sheets: number) =>
  CHART.left + ((sheets - SHEETS[0]) / (CHART_SHEETS - SHEETS[0])) * (CHART.right - CHART.left);
const up = (newton: number) =>
  CHART.base - ((Math.log10(newton) - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);

/** The pull that parts the books against the number of sheets in each, on a scale of powers of ten. */
export function SheetsChart({ setup, f }: { setup: Setup; f: BookFigures }) {
  const { say, n, force } = useBookWords();
  const hue = useChartHue();
  const rows = ladder(setup);
  const held = rows.flatMap(([sheets, whole]) => (whole === null ? [] : [[sheets, whole] as const]));
  const last = held.length < rows.length ? held.at(-1) : undefined;
  const line = (points: (readonly [number, number])[]) =>
    points.map(([sheets, newton]) => `${across(sheets).toFixed(1)},${up(newton).toFixed(1)}`).join(" ");
  const keys = [
    { name: say("chart.whole"), colour: hue(0), dash: undefined },
    { name: say("chart.thinned"), colour: hue(1), dash: "6 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_sheets")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={11}>
        {keys.map(({ name, colour, dash }, row) => (
          <g key={name}>
            <line
              x1={10}
              y1={12 + 15 * row}
              x2={30}
              y2={12 + 15 * row}
              stroke={colour}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={36} y={16 + 15 * row}>
              {name}
            </text>
          </g>
        ))}
        <path d="M16 38l8 8m0 -8l-8 8" stroke={TAUT} strokeWidth={2.5} />
        <text x={36} y={46}>
          {say("chart.tears")}
        </text>
        <text x={8} y={66}>
          {say("chart.up")}
        </text>
        <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0.01, 1, 100, 10_000].map((newton) => (
          <text key={newton} x={CHART.left - 5} y={up(newton) + 4} textAnchor="end">
            {newton === 1 ? "1\u00a0N" : newton === 10_000 ? "10\u00a0kN" : force(newton)}
          </text>
        ))}
        {[SHEETS[0], 50, 100, 150, CHART_SHEETS].map((sheets) => (
          <text key={sheets} x={across(sheets)} y={CHART.base + 16} textAnchor="middle">
            {n(sheets, 0)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 34} textAnchor="middle">
          {say("chart.sheets")}
        </text>
      </g>
      <polyline
        points={line(rows.map(([sheets, , thinned]) => [sheets, thinned] as const))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <polyline points={line(held)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      {last && (
        <path
          data-testid="chart-tears"
          d={`M${across(last[0]) - 5} ${up(last[1]) - 5}l10 10m0 -10l-10 10`}
          stroke={TAUT}
          strokeWidth={2.5}
        />
      )}
      {f.slide_n !== null && setup.sheets <= CHART_SHEETS && (
        <circle
          data-testid="chart-now"
          cx={across(setup.sheets)}
          cy={up(f.slide_n)}
          r={7}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
