/**
 * The drawings under the play about half seats: `StatesView` (Alabama, Texas and
 * Illinois at 299 and 300 seats), `BiasView` (whom each rule favours in many random
 * elections) and `CantonsView` (the remainders that decided the last thirteen seats
 * of the National Council of 2023).
 *
 * Apart from `seats-house.tsx`, the drawings of the play, for the size limits (Marcel,
 * 2026-12-11). Every number drawn is the port's (`simulate/seats.ts`), whatever the play
 * shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bias, cantons, METHODS, states, type Place } from "./simulate/seats";
import { STAGE, VIEW_FRAME } from "./stage";

const COUNCIL = 200;
const HOUSES = [299, 300] as const;
/** The three states the 300th seat moves between, the loser first. */
const THREE = ["AL", "TX", "IL"] as const;
/** Not the lists' hues: these are rules, and one hue for "got one more". */
const METHOD_HUES = [4, 5, 6] as const;
const EXTRA_HUE = 4;

const restOf = ({ share }: Place) => share % 1;

const LINES = { width: 480, height: 226, left: 96, right: 456, top: 34, row: 54, from: 0.63, to: 0.71 } as const;

/** For each state an arrow from its remainder at 299 seats to the one at 300, its ends full where it got a seat for it. */
export function StatesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const [fewer, more] = HOUSES.map((seats) => states(seats));
    const of = (places: Place[], code: string) => places.filter((place) => place.code === code);
    return THREE.map((code) => ({ code, ends: [...of(fewer, code), ...of(more, code)] }));
  }, []);
  const xOf = (rest: number) =>
    LINES.left + ((rest - LINES.from) / (LINES.to - LINES.from)) * (LINES.right - LINES.left);
  const foot = LINES.top + rows.length * LINES.row - 16;
  const ticks = [0.64, 0.66, 0.68, 0.7];
  return (
    <svg
      viewBox={`0 0 ${LINES.width} ${LINES.height}`}
      role="img"
      aria-label={t("experiments.seats.view_states")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((rest) => (
        <g key={rest}>
          <path d={`M${xOf(rest)} 12V${foot}`} stroke="currentColor" opacity={0.25} />
          <text x={xOf(rest)} y={foot + 16} fontSize={13} textAnchor="middle" className="fill-current">
            {formatNumber(rest, 2, locale)}
          </text>
        </g>
      ))}
      {rows.map(({ code, ends }, k) => {
        const y = LINES.top + k * LINES.row;
        const [from, to] = ends.map((place) => xOf(restOf(place)));
        return (
          <g key={code}>
            <text x={10} y={y - 4} fontSize={14} fontWeight={600} fill="var(--text-primary)">
              {t(`experiments.seats.states.${code}`)}
            </text>
            <text x={10} y={y + 14} fontSize={14} fill="var(--text-primary)">
              {ends.map(({ seats }) => formatNumber(seats, 0, locale)).join(" → ")}
            </text>
            <path d={`M${from} ${y}H${to - 8}`} stroke={hue(EXTRA_HUE)} strokeWidth={2.5} />
            {ends.map((place, i) => (
              <g key={HOUSES[i]}>
                <circle
                  cx={i ? to : from}
                  cy={y}
                  r={7}
                  fill={place.extra ? hue(EXTRA_HUE) : "var(--bg-surface-2)"}
                  stroke={hue(EXTRA_HUE)}
                  strokeWidth={2.5}
                />
                <text
                  x={i ? to : from}
                  y={y + 23}
                  fontSize={12.5}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  stroke="var(--bg-surface-2)"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {formatNumber(place.share, 3, locale)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
      <text
        x={(LINES.left + LINES.right) / 2}
        y={LINES.height - 7}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.seats.states_axis")}
      </text>
    </svg>
  );
}

const BARS = { width: 480, height: 268, left: 8, right: 472, naught: 142, unit: 132, gap: 10 } as const;
const RANKS = ["first", "second", "third", "last"] as const;

/** For the largest list, the second, the third and the smallest three bars: what each rule gives beyond the share. */
export function BiasView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rules = useMemo(() => METHODS.map((method) => ({ method, beyond: bias(method).beyond })), []);
  const slot = (BARS.right - BARS.left) / RANKS.length;
  const bar = (slot - BARS.gap) / METHODS.length;
  // A hair under naught read "−0.00".
  const signed = (value: number) => {
    const shown = Math.abs(value) < 0.005 ? 0 : value;
    return (shown > 0 ? "+" : "") + formatNumber(shown, 2, locale);
  };
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.seats.view_bias")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {METHODS.map((method, m) => (
        <g key={method}>
          <rect x={14 + m * 156} y={12} width={13} height={13} fill={hue(METHOD_HUES[m])} />
          <text x={33 + m * 156} y={23.5} fontSize={14} fill="var(--text-primary)">
            {t(`experiments.seats.methods.${method}`)}
          </text>
        </g>
      ))}
      {RANKS.map((rank, k) => (
        <g key={rank}>
          {rules.map(({ method, beyond }, m) => {
            const x = BARS.left + k * slot + BARS.gap / 2 + m * bar;
            const long = Math.abs(beyond[k]) * BARS.unit;
            const up = beyond[k] > 0;
            return (
              <g key={method}>
                <rect
                  x={x + 2}
                  y={up ? BARS.naught - long : BARS.naught}
                  width={bar - 4}
                  height={long}
                  fill={hue(METHOD_HUES[m])}
                />
                <text
                  x={x + bar / 2}
                  y={up ? BARS.naught - long - 6 : BARS.naught + long + 15}
                  fontSize={12.5}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                >
                  {signed(beyond[k])}
                </text>
              </g>
            );
          })}
          <text
            x={BARS.left + (k + 0.5) * slot}
            y={BARS.height - 28}
            fontSize={14}
            textAnchor="middle"
            className="fill-current"
          >
            {t(`experiments.seats.ranks.${rank}`)}
          </text>
        </g>
      ))}
      <path d={`M${BARS.left} ${BARS.naught}H${BARS.right}`} stroke="currentColor" />
      <text x={BARS.width / 2} y={BARS.height - 8} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.seats.bias_axis")}
      </text>
    </svg>
  );
}

const RESTS = { width: 480, height: 236, left: 34, right: 474, top: 14, foot: 194 } as const;

/** The cantons that shared out by remainder, the largest remainder first, those in colour with a seat for it. */
export function CantonsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sorted = useMemo(
    () =>
      cantons(COUNCIL)
        .filter((place) => !place.given)
        .sort((a, b) => restOf(b) - restOf(a)),
    [],
  );
  const slot = (RESTS.right - RESTS.left) / sorted.length;
  const yOf = (rest: number) => RESTS.foot - rest * (RESTS.foot - RESTS.top);
  return (
    <svg
      viewBox={`0 0 ${RESTS.width} ${RESTS.height}`}
      role="img"
      aria-label={t("experiments.seats.view_cantons")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((rest) => (
        <g key={rest}>
          <path d={`M${RESTS.left} ${yOf(rest)}H${RESTS.right}`} stroke="currentColor" opacity={rest ? 0.3 : 1} />
          <text x={RESTS.left - 6} y={yOf(rest) + 4.5} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(rest, rest % 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {sorted.map((place, k) => {
        const x = RESTS.left + k * slot;
        return (
          <g key={place.code}>
            <rect
              x={x + 2}
              y={yOf(restOf(place))}
              width={slot - 4}
              height={RESTS.foot - yOf(restOf(place))}
              fill={place.extra ? hue(EXTRA_HUE) : "currentColor"}
              opacity={place.extra ? 1 : 0.45}
            />
            <text
              x={x + slot / 2}
              y={RESTS.foot + 16}
              fontSize={12.5}
              textAnchor="middle"
              fontWeight={place.extra ? 600 : 400}
              fill={place.extra ? "var(--text-primary)" : "currentColor"}
            >
              {place.code}
            </text>
          </g>
        );
      })}
      <text
        x={(RESTS.left + RESTS.right) / 2}
        y={RESTS.height - 7}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.seats.cantons_axis")}
      </text>
    </svg>
  );
}
