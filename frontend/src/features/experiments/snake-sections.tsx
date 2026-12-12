/**
 * The text below the snake exhibit's play: `SnakeModel`, `SnakeComputed`, `SnakeTrick`.
 *
 * Apart from `snake-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `snake-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures } from "@/shared/ui/widget";
import { DICE, fade, landing, magicianMisses } from "./simulate/snake";

export const MOST_ON_PAGE = 120;

export type Build = { dice: number; sides: number };

export function SnakeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.snake.symbols.${key}`);
  const sides = { tex: "s", meaning: s("s"), unit: "1" };
  return (
    <>
      <p>{t("experiments.snake.model.intro")}</p>
      <Equation
        tex={String.raw`\langle a \rangle = \frac{1 + 2 + \dots + s}{s} = \frac{s + 1}{2} = 3.5`}
        reads={t("experiments.snake.model.step")}
        symbols={[
          { tex: String.raw`\langle a \rangle`, meaning: s("step"), unit: "1" },
          { tex: "a", meaning: s("a"), unit: "1" },
          sides,
        ]}
      />
      <Equation
        tex={String.raw`P_{\text{meet}} = \frac{1}{s} = \frac{1}{6}`}
        reads={t("experiments.snake.model.hop")}
        symbols={[{ tex: String.raw`P_{\text{meet}}`, meaning: s("hop"), unit: "1" }, sides]}
      />
      <Equation
        tex={String.raw`u_n = \frac{1}{s} \sum_{a=1}^{s} u_{n-a} \;\longrightarrow\; \frac{1}{\langle a \rangle} = \frac{2}{7}`}
        reads={t("experiments.snake.model.landing")}
        symbols={[
          { tex: "u_n", meaning: s("u"), unit: "1" },
          { tex: "n", meaning: s("n"), unit: "1" },
          sides,
          { tex: String.raw`\langle a \rangle`, meaning: s("step"), unit: "1" },
        ]}
      />
      <p>{t("experiments.snake.model.numbers")}</p>
      <Equation
        tex={String.raw`q_N \approx C\,e^{-\alpha N}, \qquad \frac{q_{N+1}}{q_N} \to e^{-\alpha} = 0.908`}
        reads={t("experiments.snake.model.fade")}
        symbols={[
          { tex: "q_N", meaning: s("q"), unit: "1" },
          { tex: "N", meaning: s("N"), unit: "1" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/die" },
          { tex: "C", meaning: s("C"), unit: "1" },
        ]}
      />
    </>
  );
}

export function SnakeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.snake.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q(d, m) = \frac{1}{s} \Bigl[ \sum_{a < d} q(d - a,\, m) + \sum_{\substack{a > d \\ a - d \le m}} q(a - d,\, m - a + d) + \#\{a : a - d > m\} \Bigr]`}
        reads={c("chain")}
        symbols={[
          { tex: "q(d, m)", meaning: c("q"), unit: "1" },
          { tex: "d", meaning: c("d"), unit: "1" },
          { tex: "m", meaning: c("m"), unit: "1" },
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "s", meaning: c("s"), unit: "1" },
        ]}
      />
      <p>{c("many")}</p>
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a_i = \lfloor s\,u_i \rfloor + 1`}
        reads={c("face")}
        symbols={[
          { tex: "a_i", meaning: c("ai"), unit: "1" },
          { tex: "u_i", meaning: c("ui"), unit: "1" },
          { tex: "s", meaning: c("s"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SnakeTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dice, sides } = build;
  const misses = useMemo(() => DICE.map((s) => magicianMisses(s, MOST_ON_PAGE)), []);
  const rate = fade(sides);
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_ON_PAGE - DICE[0] + 1 }, (_, k) => {
        const n = DICE[0] + k;
        const row: Record<string, number | undefined> = { x: n };
        DICE.forEach((s, j) => {
          row[`d${s}`] = n >= s ? Math.log10(Math.max(misses[j][n - s], 1e-16)) : undefined;
        });
        return row;
      }),
    [misses],
  );
  const here = misses[DICE.indexOf(sides as (typeof DICE)[number])];
  const series = DICE.map((s, j) => ({
    key: `d${s}`,
    label: t("experiments.snake.change.die_option", { sides: s }),
    color: hue(j + 1),
  }));
  return (
    <>
      <p>{t("experiments.snake.sweet.trick")}</p>
      <Figures
        tiles={[
          {
            key: "magician",
            label: t("experiments.snake.sweet.magician"),
            value: 100 * (1 - here[dice - sides]),
            digits: 2,
          },
          {
            key: "landing",
            label: t("experiments.snake.sweet.landing"),
            value: 100 * landing(dice, sides),
            digits: 1,
          },
          { key: "factor", label: t("experiments.snake.sweet.factor"), value: Math.exp(-rate), digits: 3 },
          { key: "halving", label: t("experiments.snake.sweet.halving"), value: Math.LN2 / rate, digits: 1 },
        ]}
      />
      <p>{t("experiments.snake.sweet.cards")}</p>
      <p className="text-sm text-secondary">{t("experiments.snake.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: t("experiments.snake.sweet.misses"), locale: locale })]}
        x={{ key: "x", title: t("experiments.snake.length.dice"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p>{t("experiments.snake.sweet.halves")}</p>
      <p>{t("experiments.snake.sweet.last")}</p>
    </>
  );
}
