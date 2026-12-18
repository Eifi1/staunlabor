/**
 * The text below the birthday paradox's play: `BirthdayModel`, `BirthdayComputed`, `BirthdayTrick`.
 *
 * Apart from `birthday-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `birthday-views.tsx`
 * the calendar.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MATCH_HUE, PERSON_HUE, YOURS_HUE } from "./birthday-views";
import { MOST_PEOPLE, VARIANTS, chances, evenOdds, type Variant } from "./simulate/birthday";

export function BirthdayModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.birthday.model.${key}`);
  const s = (key: string) => t(`experiments.birthday.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\bar P(n) = \prod_{k=1}^{n-1}\left(1 - \frac{k}{365}\right), \qquad P(n) = 1 - \bar P(n)`}
        reads={m("product")}
        symbols={[
          { tex: String.raw`\bar P(n)`, meaning: s("Pbar") },
          { tex: "P(n)", meaning: s("P") },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`P(n) \approx 1 - e^{-\binom{n}{2}/365}, \qquad \binom{n}{2} = \frac{n\,(n-1)}{2}`}
        reads={m("pairs")}
        symbols={[
          { tex: String.raw`\binom{n}{2}`, meaning: s("pairs") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <Equation
        tex={String.raw`q(n) = 1 - \left(\frac{364}{365}\right)^{n}`}
        reads={m("yours")}
        symbols={[
          { tex: "q(n)", meaning: s("q") },
          { tex: "n", meaning: s("others") },
        ]}
      />
      <p>{m("three")}</p>
      <Equation
        tex={String.raw`\bar P(n) = n!\; e_n(p_1, \dots, p_{366}) = n! \sum_{d_1 < \dots < d_n} p_{d_1} \cdots p_{d_n}`}
        reads={m("uneven")}
        symbols={[
          { tex: "p_d", meaning: s("pd") },
          { tex: "e_n", meaning: s("en") },
          { tex: String.raw`d_1, \dots, d_n`, meaning: s("days") },
        ]}
      />
      <p>{m("real")}</p>
      <Equation
        tex={String.raw`\bar n = \sum_{n \ge 0} \bar P(n) = 1 + Q(365), \qquad Q(M) = \sum_{k=1}^{M} \frac{M!}{(M-k)!\,M^k}`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\bar n`, meaning: s("mean") },
          { tex: "Q(M)", meaning: s("Q") },
          { tex: "M", meaning: s("M") },
        ]}
      />
    </>
  );
}

export function BirthdayComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.birthday.computed.${key}`);
  const s = (key: string) => t(`experiments.birthday.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`Q_k \leftarrow Q_k + \sum_{j=1}^{m} \binom{k}{j}\, p_d^{\,j}\, Q_{k-j} \qquad Q_0 = 1`}
        reads={c("days")}
        symbols={[
          { tex: "Q_k", meaning: s("Qk") },
          { tex: "m", meaning: s("m") },
          { tex: "j", meaning: s("j") },
          { tex: "p_d", meaning: s("pd") },
        ]}
      />
      <Equation
        tex={String.raw`d_i = \min\left\{d : W_d > \lfloor u_i\, W \rfloor\right\}, \qquad W_d = \sum_{e \le d} w_e, \qquad W = W_{366}`}
        reads={c("draw")}
        symbols={[
          { tex: "d_i", meaning: s("di") },
          { tex: "u_i", meaning: s("u") },
          { tex: "W_d", meaning: s("Wd") },
          { tex: "w_e", meaning: s("w") },
          { tex: "W", meaning: s("W") },
        ]}
      />
      <p>{c("data")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Where the trick's chart samples the people: about sixty a decade, each once. */
function sampled(): number[] {
  const out = new Set<number>();
  for (let i = 0; i <= 200; i++)
    out.add(Math.min(MOST_PEOPLE, Math.round(10 ** ((i / 200) * Math.log10(MOST_PEOPLE)))));
  return [...out];
}

const TRICK_HUE: Record<Variant, number> = { pair: MATCH_HUE, triple: PERSON_HUE, you: YOURS_HUE };

/** The chance of a match for every match the page knows, even days, against
 *  the people on a logarithmic axis: 23, 88 and 253 where each crosses half. */
function TrickChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => VARIANTS.map((v) => chances(v, "even", MOST_PEOPLE)), []);
  const odds = useMemo(() => VARIANTS.map((v) => evenOdds(v, "even")), []);
  const rows = useMemo(
    () =>
      sampled().map((n) => ({
        x: Math.log10(n),
        ...Object.fromEntries(VARIANTS.map((v, i) => [v, 100 * curves[i][n]])),
      })),
    [curves],
  );
  const k = (key: string) => t(`experiments.birthday.trick.${key}`);
  const series = VARIANTS.map((v) => ({ key: v, label: k(v), color: hue(TRICK_HUE[v]) }));
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: k("axis_chance"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={logX({ key: "x", title: k("axis_people"), locale })}
        references={[
          { axis: "y", value: 50, label: k("even") },
          ...odds.map((n, i) => ({ key: VARIANTS[i], axis: "x", value: Math.log10(n), label: String(n) })),
        ]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function BirthdayTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.birthday.sweet.trick")}</p>
      <p>{t("experiments.birthday.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.birthday.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
