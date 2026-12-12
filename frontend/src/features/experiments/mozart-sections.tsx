/**
 * The text below the mozart exhibit's play: `MozartModel`, `MozartComputed`, `MozartTrick`.
 *
 * Apart from `mozart-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `mozart-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { formatPowerOfTen } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import { LETTERS, PICK_HUE } from "./mozart-views";
import { COLUMNS, PART, different, likeliest, sameChance } from "./simulate/mozart";
import { VIEW_FRAME } from "./stage";

export function MozartModel() {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.mozart.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.mozart.model.intro")}</p>
      <Equation
        tex={String.raw`P(S) = \frac{\min(S - 1,\; 13 - S)}{36}, \qquad P(7) = \tfrac{6}{36}, \quad P(2) = P(12) = \tfrac{1}{36}`}
        reads={t("experiments.mozart.model.sum")}
        symbols={[
          { tex: "P(S)", meaning: s("p"), unit: "1" },
          { tex: "S", meaning: s("s"), unit: "1" },
        ]}
      />
      <p>{t("experiments.mozart.model.columns")}</p>
      <Equation
        tex={String.raw`N = \prod_{k=1}^{16} n_k = 11^{14} \cdot 1 \cdot 2 = 759\,499\,667\,166\,482 \;<\; 11^{16}`}
        reads={t("experiments.mozart.model.count")}
        symbols={[
          { tex: "N", meaning: s("n"), unit: "1" },
          { tex: "n_k", meaning: s("nk"), unit: "1" },
        ]}
      />
      <p>{t("experiments.mozart.model.likely")}</p>
      <Equation
        tex={String.raw`P_{\max} = \left(\tfrac{6}{36}\right)^{14} \cdot 1 \cdot \tfrac{34}{36}`}
        reads={t("experiments.mozart.model.likeliest", {
          chance: formatPowerOfTen(likeliest().chance, { locale }),
        })}
        symbols={[{ tex: String.raw`P_{\max}`, meaning: s("pmax"), unit: "1" }]}
      />
      <Equation
        tex={String.raw`P_{=} = \prod_{k=1}^{16} \sum_{g} p_{k,g}^{2} = \left(\tfrac{146}{1296}\right)^{14} \cdot 1 \cdot \tfrac{34^2 + 2^2}{36^2}`}
        reads={t("experiments.mozart.model.same", {
          chance: formatPowerOfTen(sameChance(), { locale }),
          one_in: formatPowerOfTen(1 / sameChance(), { locale }),
        })}
        symbols={[
          { tex: "P_{=}", meaning: s("psame"), unit: "1" },
          { tex: "p_{k,g}", meaning: s("pkg"), unit: "1" },
        ]}
      />
      <p>{t("experiments.mozart.model.unheard")}</p>
    </>
  );
}

export function MozartComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mozart.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a = \lfloor 6u \rfloor + 1`}
        reads={c("face")}
        symbols={[
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
        ]}
      />
      <p>{c("notes")}</p>
      <Equation
        tex={String.raw`f = 440\ \text{Hz} \cdot 2^{(k - 69)/12}`}
        reads={c("pitch")}
        symbols={[
          { tex: "f", meaning: c("f"), unit: "Hz" },
          { tex: "k", meaning: c("k"), unit: "1" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("source")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The sixteen columns, each with how many different bars it offers. */
function ColumnsStrip() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const counts = useMemo(() => Array.from({ length: COLUMNS }, (_, column) => different(column)), []);
  const w = 21;
  return (
    <svg
      viewBox={`0 0 ${COLUMNS * w + 12} 52`}
      role="img"
      aria-label={t("experiments.mozart.sweet.strip")}
      className={`mx-auto max-w-xl select-none ${VIEW_FRAME}`}
    >
      {counts.map((n, column) => {
        const few = n < 11;
        const x = 6 + column * w;
        return (
          <g key={column}>
            <text x={x + w / 2} y={14} textAnchor="middle" fontSize={8} className="fill-current">
              {LETTERS[column % PART]}
            </text>
            <rect
              x={x + 1}
              y={20}
              width={w - 2}
              height={22}
              rx={3}
              fill={few ? hue(PICK_HUE) : "var(--bg-surface)"}
              fillOpacity={few ? 0.6 : 1}
              stroke={few ? hue(PICK_HUE) : "currentColor"}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={x + w / 2}
              y={31}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={10}
              fontWeight={few ? 700 : 400}
              className="fill-current"
            >
              {n}
            </text>
          </g>
        );
      })}
      <line
        x1={6 + PART * w}
        x2={6 + PART * w}
        y1={4}
        y2={48}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function MozartTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <p>{t("experiments.mozart.sweet.columns")}</p>
      <p className="text-sm text-secondary">{t("experiments.mozart.sweet.strip_hint")}</p>
      <ColumnsStrip />
      <p>
        {t("experiments.mozart.sweet.dice", {
          likeliest: formatPowerOfTen(likeliest().chance, { locale }),
          same: formatPowerOfTen(sameChance(), { locale }),
        })}
      </p>
    </>
  );
}
