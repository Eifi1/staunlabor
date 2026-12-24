/**
 * The drawing of the trick behind who goes with whom: `CrowdView`, on which
 * place of the own list askers and those asked find their partner, for five to
 * a hundred on each side.
 *
 * Apart from `matching-people.tsx`, the drawings of the play, for the size
 * limits (Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/matching.ts`), whatever the play shows.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { crowd, CROWDS } from "./simulate/matching";
import { STAGE, VIEW_FRAME } from "./stage";

const BARS = { width: 480, height: 262, left: 14, right: 466, top: 58, foot: 214, most: 21 } as const;
/** Neither side of the play's: here it is about asking, whoever does it. */
const HUES = [2, 3] as const;

export function CrowdView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const crowds = useMemo(() => CROWDS.map((n) => ({ n, means: crowd(n) })), []);
  const slot = (BARS.right - BARS.left) / CROWDS.length;
  const bar = slot * 0.36;
  const yOf = (place: number) => BARS.foot - (place / BARS.most) * (BARS.foot - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.matching.view_crowd")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["askers", "asked"] as const).map((key, k) => (
        <g key={key}>
          <rect x={BARS.left + 4} y={11 + k * 20} width={13} height={13} fill={hue(HUES[k])} />
          <text x={BARS.left + 24} y={22 + k * 20} fontSize={13} fill="var(--text-primary)">
            {t(`experiments.matching.crowd.${key}`)}
          </text>
        </g>
      ))}
      {crowds.map(({ n, means }, i) => {
        const middle = BARS.left + (i + 0.5) * slot;
        return (
          <g key={n}>
            {means.map((place, k) => (
              <g key={HUES[k]}>
                <rect
                  x={middle + (k - 1) * bar + (k ? 1 : -1)}
                  y={yOf(place)}
                  width={bar}
                  height={BARS.foot - yOf(place)}
                  fill={hue(HUES[k])}
                />
                <text
                  x={middle + (k - 0.5) * bar + (k ? 1 : -1)}
                  y={yOf(place) - 5}
                  fontSize={13}
                  fontWeight={600}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                >
                  {formatNumber(place, 1, locale)}
                </text>
              </g>
            ))}
            <text x={middle} y={BARS.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
              {formatNumber(n, 0, locale)}
            </text>
          </g>
        );
      })}
      <path d={`M${BARS.left} ${BARS.foot}H${BARS.right}`} stroke="currentColor" />
      <text
        x={(BARS.left + BARS.right) / 2}
        y={BARS.height - 9}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.matching.crowd.axis")}
      </text>
    </svg>
  );
}
