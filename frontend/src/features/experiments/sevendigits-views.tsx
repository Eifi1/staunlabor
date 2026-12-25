/**
 * The drawings of the page "How much fits into the head": `RunView` (the card with the digits, and the
 * lengths of the visitor's lists), `CountView` (the pieces of a list in their places) and `SpansView`
 * (the spans found beside those a fixed information would give).
 *
 * Apart from `sevendigits-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every
 * number drawn is the port's (`simulate/sevendigits.ts`) or the visitor's own answer.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FIRST, KINDS, LISTS, SPANS, cut, drawn, sameBitsSpan, type Setup, type Trial } from "./simulate/sevendigits";
import { STAGE, VIEW_FRAME } from "./stage";

/** How the test shows its digits: one at a time, or a group at a time. */
export type Mode = "single" | "grouped";

/** What the card shows. */
export type Face =
  | { kind: "sign"; text: string }
  | { kind: "typed"; typed: readonly number[]; length: number }
  | { kind: "told"; list: readonly number[]; typed: readonly number[] };

/** The card is dark in both appearances, as the other pages' cards. */
const PAPER = "#16181d";
const PRINT = "#f1f3f7";
const MISSED = "#ff8a80";

const SINGLE_HUE = 2;
const GROUPED_HUE = 4;
const hueOf = (mode: Mode) => (mode === "single" ? SINGLE_HUE : GROUPED_HUE);

/** The run's drawing in its own units: the card, and under it the chart of the lengths. */
const RUN = { width: 400, height: 240, left: 40, right: 352, top: 144, bottom: 214 } as const;

/** `digits` with a gap between their groups. */
const spaced = (digits: readonly string[], group: number) =>
  cut(digits, group)
    .map((piece) => piece.join(""))
    .join(" ");

/** The digits typed so far, a line for every one still missing. */
function TypedLine({ typed, length, group }: { typed: readonly number[]; length: number; group: number }) {
  const all = Array.from({ length }, (_, k) => (k < typed.length ? String(typed[k]) : "_"));
  return (
    <text x={200} y={67} fontSize={20} textAnchor="middle" fill={PRINT} className="font-mono">
      {spaced(all, group)}
    </text>
  );
}

/** The list as it was over the list as it came back, every wrong digit marked. */
function ToldLines({ list, typed, group }: { list: readonly number[]; typed: readonly number[]; group: number }) {
  const right = list.every((digit, k) => typed[k] === digit);
  const places = list.map((digit, k) => ({ digit: typed[k], wrong: typed[k] !== digit }));
  return (
    <g fontSize={18} textAnchor="middle" fill={PRINT}>
      <text x={200} y={50} className="font-mono">
        {spaced(list.map(String), group)}
      </text>
      <text x={200} y={86} className="font-mono">
        {cut(places, group).map((piece, g) => (
          <tspan key={g}>
            {g > 0 ? " " : ""}
            {piece.map(({ digit, wrong }, k) => (
              <tspan key={k} fill={wrong ? MISSED : PRINT} textDecoration={wrong ? "underline" : undefined}>
                {digit}
              </tspan>
            ))}
          </tspan>
        ))}
      </text>
      <text x={364} y={86}>
        {right ? "✓" : "✗"}
      </text>
    </g>
  );
}

/** The lengths of one or two runs, list by list: a filled dot came back whole, a ring did not. */
function Lengths({ runs }: { runs: Record<Mode, readonly Trial[]> }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = [...runs.single, ...runs.grouped].map((trial) => trial.length);
  const low = Math.min(FIRST - 2, ...shown);
  const high = Math.max(FIRST + 4, ...shown);
  const step = high - low <= 7 ? 1 : high - low <= 12 ? 2 : 4;
  const ticks = Array.from({ length: high - low + 1 }, (_, k) => low + k).filter((n) => n % step === 0);
  const x = (k: number) => RUN.left + 14 + (k / (LISTS - 1)) * (RUN.right - RUN.left - 28);
  const y = (length: number) => RUN.bottom - 5 - ((length - low) / (high - low)) * (RUN.bottom - RUN.top - 10);
  const modes = (["single", "grouped"] as const).map((mode) => ({
    mode,
    trials: runs[mode],
    colour: hue(hueOf(mode)),
  }));
  return (
    <g>
      <text x={6} y={132} fontSize={11} className="fill-current">
        {t("experiments.sevendigits.chart.digits")}
      </text>
      {modes.map(({ mode, colour }, k) => (
        <g key={mode}>
          <rect x={130 + k * 130} y={123} width={9} height={9} fill={colour} />
          <text x={144 + k * 130} y={132} fontSize={11} className="fill-current">
            {t(`experiments.sevendigits.chart.${mode}`)}
          </text>
        </g>
      ))}
      {ticks.map((n) => (
        <g key={n}>
          <line x1={RUN.left} y1={y(n)} x2={RUN.right} y2={y(n)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={RUN.left - 6} y={y(n) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {n}
          </text>
        </g>
      ))}
      {Array.from({ length: LISTS }, (_, k) => (
        <text key={k} x={x(k)} y={231} fontSize={10} textAnchor="middle" className="fill-current">
          {k + 1}
        </text>
      ))}
      <text x={394} y={231} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.sevendigits.chart.list")}
      </text>
      {modes.map(({ mode, trials, colour }) => (
        <g key={mode} data-testid={trials.length > 0 ? `lengths-${mode}` : undefined}>
          <polyline
            points={trials.map((trial, k) => `${x(k).toFixed(1)},${y(trial.length).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={1.4}
          />
          {trials.map((trial, k) => (
            <circle
              key={k}
              cx={x(k)}
              cy={y(trial.length)}
              r={4}
              fill={trial.right ? colour : "var(--bg-surface-2)"}
              stroke={colour}
              strokeWidth={1.6}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

/** The test: the card on top, under it the lengths of the lists, or while a run is on only how far it is. */
export function RunView({
  face,
  group,
  progress,
  runs,
}: {
  face: Face;
  /** How the card's digits are spaced. */
  group: number;
  /** While a run is on: which list it is at and how long that one is, in words. */
  progress: readonly [string, string] | null;
  runs: Record<Mode, readonly Trial[]>;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.sevendigits.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={16} y={8} width={368} height={102} rx={8} fill={PAPER} />
      {face.kind === "sign" && (
        <text x={200} y={78} fontSize={54} fontWeight={700} textAnchor="middle" fill={PRINT} className="font-mono">
          {face.text}
        </text>
      )}
      {face.kind === "typed" && <TypedLine typed={face.typed} length={face.length} group={group} />}
      {face.kind === "told" && <ToldLines list={face.list} typed={face.typed} group={group} />}
      {progress ? (
        <g fontSize={15} textAnchor="middle">
          <text x={200} y={158} className="fill-current">
            {progress[0]}
          </text>
          <text x={200} y={184} className="fill-current">
            {progress[1]}
          </text>
        </g>
      ) : (
        <Lengths runs={runs} />
      )}
    </svg>
  );
}

/** The count's drawing: six places to a row, and under them what found none. */
const COUNT = { width: 400, height: 214, left: 10, place: 60, tall: 38, gap: 4, row: 6 } as const;
/** How large a piece without a place is drawn, the largest first. */
const OUTSIDE_SCALES = [1.7, 1.35, 1] as const;
/** The list drawn: always the same one, so that a slider changes only what it says. */
const LIST_SEED = 1956;

/** Item `i` as it is written: a digit, or a letter from A. */
const written = (setup: Setup, i: number) => (setup.kind === "letters" ? String.fromCharCode(65 + i) : String(i));

/** The pieces of the list in their places, and those left over beside them. */
export function CountView({ setup, shown = setup.items }: { setup: Setup; shown?: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const list = drawn(LIST_SEED, setup.items, KINDS[setup.kind]).slice(0, shown);
  const pieces = cut(list, setup.group).map((piece) => piece.map((i) => written(setup, i)).join(""));
  const outside = pieces.slice(setup.slots);
  // The pieces left over are drawn as large as they all fit.
  const chips = OUTSIDE_SCALES.map((scale) => {
    const chip = (setup.group * 7 + 6) * scale;
    const across = Math.floor((COUNT.width - 2 * COUNT.left + 2) / (chip + 2));
    return { scale, chip, across, down: Math.ceil(outside.length / across) * 24 * scale };
  });
  const { scale, chip, across } = chips.find(({ down }) => down <= COUNT.height - 136) ?? chips[chips.length - 1];
  const placeX = (k: number) => COUNT.left + (k % COUNT.row) * (COUNT.place + COUNT.gap);
  const placeY = (k: number) => 24 + Math.floor(k / COUNT.row) * (COUNT.tall + COUNT.gap);
  return (
    <svg
      viewBox={`0 0 ${COUNT.width} ${COUNT.height}`}
      role="img"
      aria-label={t("experiments.sevendigits.view_count")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={COUNT.left} y={16} fontSize={12} className="fill-current">
        {t("experiments.sevendigits.chart.places")}
      </text>
      {Array.from({ length: setup.slots }, (_, k) => {
        const piece = pieces[k];
        return (
          <g key={k}>
            <rect
              x={placeX(k)}
              y={placeY(k)}
              width={COUNT.place}
              height={COUNT.tall}
              rx={5}
              fill="none"
              stroke={piece ? hue(SINGLE_HUE) : "currentColor"}
              strokeWidth={piece ? 2.5 : 1}
              strokeOpacity={piece ? 1 : 0.6}
              strokeDasharray={piece ? undefined : "4 3"}
            />
            {piece && (
              <text
                x={placeX(k) + COUNT.place / 2}
                y={placeY(k) + 25}
                fontSize={16}
                textAnchor="middle"
                className="fill-current font-mono"
              >
                {piece}
              </text>
            )}
          </g>
        );
      })}
      {outside.length > 0 && (
        <text x={COUNT.left} y={128} fontSize={12} className="fill-current">
          {t("experiments.sevendigits.chart.outside")}
        </text>
      )}
      {outside.map((piece, k) => {
        const x = COUNT.left + (k % across) * (chip + 2);
        const y = 136 + Math.floor(k / across) * 24 * scale;
        return (
          <g key={k} data-testid="outside">
            <rect
              x={x}
              y={y}
              width={chip}
              height={20 * scale}
              rx={3}
              fill="none"
              stroke={hue(GROUPED_HUE)}
              strokeWidth={1.4}
            />
            <text
              x={x + chip / 2}
              y={y + 14 * scale}
              fontSize={11 * scale}
              textAnchor="middle"
              className="fill-current font-mono"
            >
              {piece}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The spans' drawing: its rows, and how long one item is. */
const BARS = { width: 400, height: 216, left: 100, item: 10.6, top: 30, row: 46 } as const;

/** What memory was found to hold, beside what it would hold if the information were what is limited. */
export function SpansView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kinds = [
    { key: "same_bits", colour: hue(GROUPED_HUE), digits: 1 },
    { key: "found", colour: hue(SINGLE_HUE), digits: 0 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.sevendigits.view_spans")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {kinds.map(({ key, colour }, k) => (
        <g key={key}>
          <rect x={8 + k * 230} y={8} width={9} height={9} fill={colour} />
          <text x={22 + k * 230} y={17} fontSize={11} className="fill-current">
            {t(`experiments.sevendigits.trick.${key}`)}
          </text>
        </g>
      ))}
      {SPANS.map(([what, choices, found], row) => {
        const y = BARS.top + row * BARS.row;
        return (
          <g key={what}>
            <text x={8} y={y + 22} fontSize={12} className="fill-current">
              {t(`experiments.sevendigits.trick.${what}`)}
            </text>
            {[sameBitsSpan(choices), found].map((span, k) => (
              <g key={kinds[k].key}>
                <rect x={BARS.left} y={y + k * 18} width={span * BARS.item} height={14} rx={2} fill={kinds[k].colour} />
                <text x={BARS.left + span * BARS.item + 6} y={y + k * 18 + 11} fontSize={12} className="fill-current">
                  {formatNumber(span, kinds[k].digits, locale)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
