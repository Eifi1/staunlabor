/**
 * The drawing of "The one comes first most often": `DigitsView`, a decade on a
 * logarithmic ruler with every number of the list as a dot where its digits
 * put it, and under it the shares of the digits as bars against the law.
 *
 * Apart from `benford-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `benford-sections.tsx`
 * the text below it, and this file the drawing. Every share drawn is the
 * port's (`simulate/benford.ts`); a dot's place is its significand's logarithm.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Tally } from "./simulate/benford";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing's box, the ruler's and the bars' spans in it. */
const W = 420;
const H = 300;
const X0 = 34;
const X1 = 410;
const RULER = { top: 18, bottom: 74, labels: 87 };
const FUNNEL = { top: 93, bottom: 120 };
const BARS = { top: 128, bottom: 272, labels: 287 };
/** The hues of the observed bars, of the law and of the broken stick's own law. */
export const BAR_HUE = 0;
export const LAW_HUE = 3;
export const EXACT_HUE = 5;
/** Where the dots of a list stand in the ruler's height: the golden ratio's steps, so none pile up. */
const GOLDEN = 0.6180339887498949;

const xOf = (logS: number) => X0 + (X1 - X0) * logS;

/** The decade 1 to 10 on a logarithmic scale: a band for every first digit,
 *  its edges marked, the second digit's tenths as ticks when it is counted. */
function Ruler({ position }: { position: number }) {
  const hue = useChartHue();
  const firsts = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <g>
      {firsts.map((d) => (
        <rect
          key={d}
          x={xOf(Math.log10(d))}
          y={RULER.top}
          width={xOf(Math.log10(d + 1)) - xOf(Math.log10(d))}
          height={RULER.bottom - RULER.top}
          fill={hue(BAR_HUE)}
          fillOpacity={d % 2 ? 0.16 : 0.08}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeWidth={0.6}
        />
      ))}
      {position === 2 &&
        firsts.flatMap((a) =>
          [1, 2, 3, 4, 5, 6, 7, 8, 9].map((b) => (
            <line
              key={`${a}.${b}`}
              x1={xOf(Math.log10(a + b / 10))}
              x2={xOf(Math.log10(a + b / 10))}
              y1={RULER.bottom - 6}
              y2={RULER.bottom}
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeWidth={0.5}
            />
          )),
        )}
      {[...firsts, 10].map((d) => (
        <text
          key={d}
          x={xOf(Math.log10(d))}
          y={RULER.labels}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {d}
        </text>
      ))}
    </g>
  );
}

/** Every number as a dot on the ruler, one path, at its significand's logarithm. */
function Dots({ places }: { places: readonly number[] }) {
  const radius = places.length > 600 ? 1.3 : places.length > 150 ? 1.8 : 2.4;
  const span = RULER.bottom - RULER.top - 2 * radius - 4;
  let path = "";
  places.forEach((logS, i) => {
    const y = RULER.top + radius + 2 + span * ((i * GOLDEN) % 1);
    path += `M${xOf(logS).toFixed(1)} ${y.toFixed(1)}h0`;
  });
  return <path d={path} stroke="currentColor" strokeOpacity={0.85} strokeWidth={2 * radius} strokeLinecap="round" />;
}

/** The funnels from each first digit's band down to its column: a band's width is the law's share. */
function Funnels({ columns }: { columns: number }) {
  const hue = useChartHue();
  const width = (X1 - X0) / columns;
  return (
    <g aria-hidden>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d, i) => (
        <polygon
          key={d}
          points={[
            `${xOf(Math.log10(d)).toFixed(1)},${FUNNEL.top}`,
            `${xOf(Math.log10(d + 1)).toFixed(1)},${FUNNEL.top}`,
            `${(X0 + (i + 0.9) * width).toFixed(1)},${FUNNEL.bottom}`,
            `${(X0 + (i + 0.1) * width).toFixed(1)},${FUNNEL.bottom}`,
          ].join(" ")}
          fill={hue(BAR_HUE)}
          fillOpacity={d % 2 ? 0.14 : 0.07}
        />
      ))}
    </g>
  );
}

/** The bars' scale: up to the next ten per cent above every share drawn, at least 40 %. */
function topOf(tally: Tally): number {
  const most = Math.max(...tally.shares, ...tally.law, ...(tally.exact ?? []));
  return Math.max(0.4, Math.ceil((most + 0.02) * 10) / 10);
}

/** The digits' shares as bars, the law as a line across each column, the broken stick's own law dashed. */
function Bars({ tally }: { tally: Tally }) {
  const hue = useChartHue();
  const locale = useLocale();
  const top = topOf(tally);
  const width = (X1 - X0) / tally.digits.length;
  const yOf = (share: number) => BARS.bottom - ((BARS.bottom - BARS.top) * share) / top;
  const grid = Array.from({ length: Math.round(top * 10) + 1 }, (_, k) => k / 10);
  return (
    <g>
      {grid.map((g) => (
        <g key={g}>
          <line x1={X0} x2={X1} y1={yOf(g)} y2={yOf(g)} stroke="currentColor" strokeOpacity={g ? 0.15 : 0.5} />
          <text x={X0 - 4} y={yOf(g) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * g, 0, locale)} %`}
          </text>
        </g>
      ))}
      {tally.digits.map((d, i) => {
        const left = X0 + i * width;
        const share = tally.shares[i];
        const exact = tally.exact?.[i];
        return (
          <g key={d}>
            <rect
              x={left + 0.2 * width}
              y={yOf(share)}
              width={0.6 * width}
              height={BARS.bottom - yOf(share)}
              fill={hue(BAR_HUE)}
              fillOpacity={0.75}
            />
            <line
              x1={left + 0.08 * width}
              x2={left + 0.92 * width}
              y1={yOf(tally.law[i])}
              y2={yOf(tally.law[i])}
              stroke={hue(LAW_HUE)}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            {exact !== undefined && (
              <line
                x1={left + 0.08 * width}
                x2={left + 0.92 * width}
                y1={yOf(exact)}
                y2={yOf(exact)}
                stroke={hue(EXACT_HUE)}
                strokeWidth={1.6}
                strokeDasharray="3 2"
              />
            )}
            <text x={left + width / 2} y={BARS.labels} fontSize={11} textAnchor="middle" className="fill-current">
              {d}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The list on the ruler and its digits against the law: `places` are the
 *  numbers' significands' logarithms (none for Benford's tables, which are
 *  shares), `tally` the port's count. */
export function DigitsView({ tally, places, position }: { tally: Tally; places: readonly number[]; position: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={t("experiments.benford.view_digits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ruler position={position} />
      {places.length > 0 ? (
        <Dots places={places} />
      ) : (
        <text
          x={(X0 + X1) / 2}
          y={(RULER.top + RULER.bottom) / 2 + 4}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {t("experiments.benford.play.shares_only")}
        </text>
      )}
      {position === 1 && <Funnels columns={tally.digits.length} />}
      <Bars tally={tally} />
    </svg>
  );
}
