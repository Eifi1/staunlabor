/**
 * The drawings of the page of uranium's chain: `ChainView`, `CourseView`, `GramView`, and how a time is written.
 *
 * Apart from `decaychain-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `decaychain-sections.tsx` the text below it. Every number drawn is the port's (`simulate/decaychain.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHAIN, END, SECONDS, YEAR_S, oldGram, type Moment, type SampleFigures } from "./simulate/decaychain";
import { STAGE, VIEW_FRAME } from "./stage";

const DAUGHTER_HUE = 0;
const FIRST_HUE = 3;

/** The largest unit a time fills, and its size, s; days and years are words of the reader's language. */
export function useTimeUnit(): (seconds: number) => { size: number; unit: string } {
  const { t } = useTranslation();
  const word = (key: string) => t(`experiments.decaychain.units.${key}`);
  const units = [
    { size: 1e9 * YEAR_S, unit: word("gyr") },
    { size: 1e6 * YEAR_S, unit: word("myr") },
    { size: YEAR_S, unit: word("years") },
    { size: 86_400, unit: word("days") },
    { size: 3600, unit: "h" },
    { size: 60, unit: "min" },
    { size: 1, unit: "s" },
  ];
  return (seconds) => units.find(({ size }) => seconds >= size) ?? { size: 1e-3, unit: "ms" };
}

/** Ten to the power of a whole number, as one writes it. */
const powerText = (power: number) => `10${[...String(power)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join("")}`;

/** The chain in its own units: a row a station, the decays' bars from `ticks`, the atoms' from `atoms`. */
const VIEW = { width: 500, height: 344, top: 36, row: 20, name: 10, life: 184, kind: 200 };
const TICKS = { left: 218, width: 122 };
const ATOMS = { left: 362, width: 126 };
/** The atoms' bars begin at this power of ten of the sample's atoms. */
const LEAST_POWER = -22;

function ChainRow({ index, first, shown }: { index: number; first: number; shown: SampleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const timeUnit = useTimeUnit();
  const station = index < CHAIN.length ? CHAIN[index] : null;
  const y = VIEW.top + index * VIEW.row;
  const middle = y + 14;
  const colour = index === first ? hue(FIRST_HUE) : hue(DAUGHTER_HUE);
  const share = shown.atoms[index];
  const filled = share > 0 ? Math.max(0, 1 - Math.log10(share) / LEAST_POWER) : 0;
  const life = () => {
    if (!station) return t("experiments.decaychain.chart.lasts");
    const { size, unit } = timeUnit(station.half_life_s);
    const short = size > 1e6 * YEAR_S ? t("experiments.decaychain.units.gyr_short") : unit;
    return `${formatSig(station.half_life_s / size, locale, 4)}\u00a0${short}`;
  };
  return (
    <g opacity={index < first ? 0.3 : 1}>
      <text x={VIEW.name} y={middle} fontSize={14} fontWeight={600} className="fill-current">
        {station?.name ?? END}
      </text>
      <text x={VIEW.life} y={middle} fontSize={12} textAnchor="end" className="fill-current">
        {life()}
      </text>
      {station && (
        <>
          <text x={VIEW.kind} y={middle} fontSize={13} textAnchor="middle" className="fill-current">
            {station.alpha ? "α" : "β"}
          </text>
          <rect x={TICKS.left} y={y + 3} width={TICKS.width} height={14} fill="currentColor" opacity={0.1} />
          <rect
            x={TICKS.left}
            y={y + 3}
            width={TICKS.width * Math.min(1, shown.ticks[index])}
            height={14}
            fill={colour}
          />
        </>
      )}
      <rect x={ATOMS.left} y={y + 3} width={ATOMS.width} height={14} fill="currentColor" opacity={0.1} />
      <rect
        x={ATOMS.left}
        y={y + 3}
        width={ATOMS.width * Math.min(1, filled)}
        height={14}
        fill={station ? colour : "currentColor"}
      />
    </g>
  );
}

/** The fourteen stations and lead, one below the other: half-life, how often each decays, how many atoms there are. */
export function ChainView({ first, shown }: { first: number; shown: SampleFigures }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.decaychain.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.decaychain.view_chain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={VIEW.life} y={24} textAnchor="end">
          {c("half_life")}
        </text>
        <text x={TICKS.left} y={24}>
          {c("ticks")}
        </text>
        <text x={ATOMS.left} y={24}>
          {c("atoms")}
        </text>
      </g>
      {[...CHAIN.map(({ name }) => name), END].map((name, index) => (
        <ChainRow key={name} index={index} first={first} shown={shown} />
      ))}
    </svg>
  );
}

const COURSE = { width: 500, height: 224, left: 42, right: 488, top: 40, bottom: 190 };
/** Where the time axis has a word: the seconds and the word's key. */
const AXIS: readonly (readonly [number, string])[] = [
  [60, "minute"],
  [3600, "hour"],
  [86_400, "day"],
  [YEAR_S, "year"],
  [1e3 * YEAR_S, "kyr"],
  [1e6 * YEAR_S, "myr"],
  [1e9 * YEAR_S, "gyr"],
];
/** Room for a station's name above the course. */
const NAME_WIDTH = 58;

const courseX = (seconds: number) =>
  COURSE.left + (Math.log(seconds / SECONDS[0]) / Math.log(SECONDS[1] / SECONDS[0])) * (COURSE.right - COURSE.left);
const courseY = (tick: number) => COURSE.bottom - tick * (COURSE.bottom - COURSE.top);

/** The daughters that come to half the first station's decays, each with the place where it does; a name too close to the
 *  one before it is left out. */
function risers(moments: readonly Moment[], first: number): { name: string; x: number }[] {
  const names: { name: string; x: number }[] = [];
  for (let i = first + 1; i < CHAIN.length; i++) {
    const at = moments.findIndex(({ ticks }) => ticks[i] >= 0.5);
    if (at < 1) continue;
    const [before, after] = [moments[at - 1], moments[at]];
    const part = (0.5 - before.ticks[i]) / (after.ticks[i] - before.ticks[i]);
    const x = courseX(before.seconds) + part * (courseX(after.seconds) - courseX(before.seconds));
    if (names.every((other) => Math.abs(other.x - x) >= NAME_WIDTH)) names.push({ name: CHAIN[i].name, x });
  }
  return names;
}

/** How often each station decays over all of time, in steps of ten, and where the sample is on it. */
export function CourseView({
  first,
  moments,
  seconds,
}: {
  first: number;
  moments: readonly Moment[];
  seconds: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = courseX(seconds);
  const lineOf = (i: number) =>
    moments.map((m) => `${courseX(m.seconds).toFixed(1)},${courseY(m.ticks[i]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.decaychain.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={COURSE.left - 6} y={courseY(1) + 4} textAnchor="end">
          1
        </text>
        <text x={COURSE.left - 6} y={courseY(0.5) + 4} textAnchor="end">
          ½
        </text>
        <text x={COURSE.left - 6} y={courseY(0) + 4} textAnchor="end">
          0
        </text>
        {AXIS.map(([at, key]) => (
          <text key={key} x={courseX(at)} y={COURSE.bottom + 20} textAnchor="middle">
            {t(`experiments.decaychain.axis.${key}`)}
          </text>
        ))}
      </g>
      <g stroke="currentColor" strokeWidth={1} opacity={0.4}>
        <line x1={COURSE.left} y1={COURSE.bottom} x2={COURSE.right} y2={COURSE.bottom} />
        {AXIS.map(([at, key]) => (
          <line key={key} x1={courseX(at)} y1={COURSE.bottom} x2={courseX(at)} y2={COURSE.bottom + 5} />
        ))}
      </g>
      {risers(moments, first).map(({ name, x }) => (
        <g key={name}>
          <line x1={x} y1={26} x2={x} y2={courseY(0.5)} stroke="currentColor" strokeDasharray="2 3" opacity={0.6} />
          <text
            x={Math.min(COURSE.right - NAME_WIDTH / 2, Math.max(COURSE.left + NAME_WIDTH / 2, x))}
            y={20}
            fontSize={13}
            textAnchor="middle"
            className="fill-current"
          >
            {name}
          </text>
        </g>
      ))}
      {CHAIN.map(({ name }, i) =>
        i < first ? null : (
          <polyline
            key={name}
            points={lineOf(i)}
            fill="none"
            stroke={hue(i === first ? FIRST_HUE : DAUGHTER_HUE)}
            strokeWidth={i === first ? 3 : 1.8}
          />
        ),
      )}
      <line x1={now} y1={COURSE.top - 8} x2={now} y2={COURSE.bottom} stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}

const GRAM = { width: 420, height: 266, top: 6, row: 18, bars: 72, bar: 236, powers: 22 };

/** The trick's drawing: how many atoms of each station there are with a gram of old uranium, in steps of ten. */
export function GramView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const count = (atoms: number) => {
    if (atoms < 1000) return formatNumber(atoms, 1, locale);
    const power = Math.floor(Math.log10(atoms));
    return `${formatNumber(atoms / 10 ** power, 1, locale)} · ${powerText(power)}`;
  };
  return (
    <svg
      viewBox={`0 0 ${GRAM.width} ${GRAM.height}`}
      role="img"
      aria-label={t("experiments.decaychain.view_gram")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {oldGram().map((atoms, i) => {
        const y = GRAM.top + i * GRAM.row;
        const long = (Math.log10(atoms) / GRAM.powers) * GRAM.bar;
        return (
          <g key={CHAIN[i].name}>
            <text x={8} y={y + 13} fontSize={13} className="fill-current">
              {CHAIN[i].name}
            </text>
            <rect x={GRAM.bars} y={y + 2} width={long} height={13} fill={hue(i === 0 ? FIRST_HUE : DAUGHTER_HUE)} />
            <text x={GRAM.bars + long + 8} y={y + 13} fontSize={13} className="fill-current">
              {count(atoms)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
