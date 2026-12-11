/**
 * The text below the decay exhibit's play: `DecayModel`, `DecayComputed`, `DecayTrick`.
 *
 * Apart from `decay-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `decay-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { DiceDecayRequest } from "@/shared/types";
import { Figures } from "@/shared/ui/widget";
import { chance, continuous, expected, figures } from "./simulate/decay";
import { Equation } from "@eifi1/ui-kit/math";

export const EXPECT_HUE = 4;
const CONTINUOUS_HUE = 6;

/** The chart's samples between two throws, for the decay law drawn smooth,
 *  and the half-lives it shows before the throws carry it further. */
export const PER_THROW = 4;

export type Build = Omit<DiceDecayRequest, "seed">;

export function DecayModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.decay.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.decay.model.intro")}</p>
      <Equation
        tex={String.raw`p = \frac{m}{s}`}
        reads={t("experiments.decay.model.chance")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "1" },
          { tex: "m", meaning: s("m"), unit: "1" },
          { tex: "s", meaning: s("s"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \langle N_k \rangle = N_0\,(1-p)^k = N_0\,e^{-\lambda k} \\ \lambda = \ln\frac{1}{1-p} \end{gathered}`}
        reads={t("experiments.decay.model.law")}
        symbols={[
          { tex: String.raw`\langle N_k \rangle`, meaning: s("mean"), unit: "1" },
          { tex: "N_0", meaning: s("n0"), unit: "1" },
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: s("per_throw") },
          { tex: "e", meaning: s("e"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`k_{1/2} = \frac{\ln 2}{\lambda} = \frac{\ln 2}{\ln\frac{1}{1-p}}`}
        reads={t("experiments.decay.model.half_life")}
        symbols={[{ tex: "k_{1/2}", meaning: s("half"), unit: s("throws") }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sigma = \sqrt{N\,p\,(1-p)} \\ \sigma_k = \sqrt{N_0\,(1-p)^k\,\bigl(1-(1-p)^k\bigr)} \end{gathered}`}
        reads={t("experiments.decay.model.spread")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1" },
          { tex: "N", meaning: s("n"), unit: "1" },
          { tex: String.raw`\sigma_k`, meaning: s("sigma_k"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dN}{dt} = -\lambda\,N`}
        reads={t("experiments.decay.model.limit")}
        symbols={[
          { tex: String.raw`\frac{dN}{dt}`, meaning: s("rate"), unit: s("per_throw") },
          { tex: "t", meaning: s("t"), unit: s("throws") },
        ]}
      />
    </>
  );
}

export function DecayComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.decay.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \langle N_{k+1} \rangle = (1-p)\,\langle N_k \rangle \\ \sigma_{k+1}^2 = (1-p)^2\,\sigma_k^2 + p\,(1-p)\,\langle N_k \rangle \end{gathered}`}
        reads={c("steps")}
        symbols={[{ tex: String.raw`\sigma_k^2`, meaning: c("variance"), unit: "1" }]}
      />
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a = \lfloor u\,s \rfloor + 1`}
        reads={c("face")}
        symbols={[
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DecayTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dice, sides, marked } = build;
  const f = figures(dice, sides, marked);
  const rows = useMemo(() => {
    const p = chance(sides, marked);
    const end = Math.ceil(3 * f.continuous_half_life);
    return Array.from({ length: end * PER_THROW + 1 }, (_, j) => {
      const x = j / PER_THROW;
      return {
        x,
        dice: (100 * expected(dice, p, x)) / dice,
        continuous: (100 * continuous(dice, p, x)) / dice,
      };
    });
  }, [dice, sides, marked, f.continuous_half_life]);
  return (
    <>
      <p>{t("experiments.decay.sweet.memory")}</p>
      <p>{t("experiments.decay.sweet.rate")}</p>
      <Figures
        tiles={[
          { key: "half", label: t("experiments.decay.sweet.half"), value: f.half_life, digits: 2 },
          {
            key: "continuous",
            label: t("experiments.decay.sweet.continuous"),
            value: f.continuous_half_life,
            digits: 2,
          },
          { key: "life", label: t("experiments.decay.sweet.life"), value: f.mean_life, digits: 2 },
          { key: "empty", label: t("experiments.decay.sweet.empty", { dice }), value: f.empty_after, digits: 1 },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.decay.chart.trick_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          {
            key: "dice",
            label: t("experiments.decay.chart.law"),
            color: hue(EXPECT_HUE),
            dot: (point) =>
              Number.isInteger(point.x) ? <circle cx={point.cx} cy={point.cy} r={2.5} fill={point.color} /> : null,
          },
          {
            key: "continuous",
            label: t("experiments.decay.chart.continuous"),
            color: hue(CONTINUOUS_HUE),
            dashed: true,
          },
        ]}
        references={[{ value: 50, label: t("experiments.decay.chart.half") }]}
        axes={[
          {
            id: "y",
            title: t("experiments.decay.chart.share"),
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "x", title: t("experiments.decay.chart.throws"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <p>{t("experiments.decay.sweet.band")}</p>
      <p>{t("experiments.decay.sweet.empty_text")}</p>
    </>
  );
}
