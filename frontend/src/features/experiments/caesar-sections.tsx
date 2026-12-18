/**
 * The text below Caesar's shift's play: `CaesarModel`, `CaesarComputed`, `CaesarTrick`.
 *
 * Apart from `caesar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `caesar-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MARK_HUE, USED_HUE } from "./caesar-views";
import {
  CAESAR_KEYS,
  NINE_IN_TEN,
  REDUNDANCY_BITS,
  SUBSTITUTION_KEYS,
  TEXTS_A_PRESS,
  TRICK_LETTERS,
  chances,
  unicityLetters,
} from "./simulate/caesar";
import { useExperimentsDefaults } from "./use-experiments";

export function CaesarModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.caesar.model.${key}`);
  const s = (key: string) => t(`experiments.caesar.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E_k(x) = (x + k) \bmod 26, \qquad D_k(y) = (y - k) \bmod 26`}
        reads={m("wheel")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y", meaning: s("y") },
          { tex: "k", meaning: s("k") },
          { tex: "E_k, D_k", meaning: s("ED") },
        ]}
      />
      <p>{m("fold")}</p>
      <p>{m("shares")}</p>
      <Equation
        tex={String.raw`\chi^2(k) = \sum_{j=0}^{25} \frac{\left(C_{(j+k) \bmod 26} - n\,p_j\right)^2}{n\,p_j}, \qquad \hat k = \operatorname{arg\,min}_k \chi^2(k)`}
        reads={m("chi")}
        symbols={[
          { tex: String.raw`\chi^2(k)`, meaning: s("chi") },
          { tex: "C_i", meaning: s("C") },
          { tex: "n", meaning: s("n") },
          { tex: "p_j", meaning: s("p") },
          { tex: String.raw`\hat k`, meaning: s("khat") },
        ]}
      />
      <p>{m("chance")}</p>
      <Equation
        tex={String.raw`P(n) \approx \frac{1}{T} \sum_{t=1}^{T} \frac{[\,k \in K_t\,]}{|K_t|}, \qquad P(1) = p_e`}
        reads={m("run")}
        symbols={[
          { tex: "P(n)", meaning: s("P") },
          { tex: "T", meaning: s("T") },
          { tex: "K_t", meaning: s("K") },
          { tex: "p_e", meaning: s("pe") },
        ]}
      />
      <p>{m("keys")}</p>
      <Equation
        tex={String.raw`U = \frac{\log_2 N}{D}: \qquad \frac{\log_2 26}{${REDUNDANCY_BITS}} = ${unicityLetters(CAESAR_KEYS).toFixed(2)}, \qquad \frac{\log_2 26!}{${REDUNDANCY_BITS}} = ${unicityLetters(SUBSTITUTION_KEYS).toFixed(1)}`}
        reads={m("unicity")}
        symbols={[
          { tex: "U", meaning: s("U") },
          { tex: "N", meaning: s("N") },
          { tex: "D", meaning: s("D"), unit: "bit" },
        ]}
      />
    </>
  );
}

export function CaesarComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.caesar.computed.${key}`);
  const s = (key: string) => t(`experiments.caesar.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`S_k = \sum_{j} \frac{C_{(j+k) \bmod 26}^2}{w_j}, \qquad \chi^2(k) = \frac{W}{n}\,S_k - n, \qquad S_k \leftarrow S_k + \frac{2c + 1}{w_{(i-k) \bmod 26}}`}
        reads={c("shortcut")}
        symbols={[
          { tex: "S_k", meaning: s("S") },
          { tex: "w_j", meaning: s("w") },
          { tex: "W", meaning: s("W") },
          { tex: "i", meaning: s("i") },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <Equation
        tex={String.raw`i = \min\left\{ j : W_j > \lfloor u\,W \rfloor \right\}, \qquad W_j = \sum_{l \le j} w_l`}
        reads={c("draw")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "W_j", meaning: s("Wj") },
        ]}
      />
      <p>{c("data")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's chart: a thousand German texts from the page's seed, cracked by
 *  χ² over every letter and by the commonest letter alone, against their length. */
function TrickChart({ seed }: { seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const run = useMemo(() => chances("de", seed, TEXTS_A_PRESS, TRICK_LETTERS), [seed]);
  const rows = useMemo(() => run.chi.map((c, i) => ({ x: i + 1, chi: 100 * c, top: 100 * run.top[i] })), [run]);
  const k = (key: string) => t(`experiments.caesar.trick.${key}`);
  const series = [
    { key: "chi", label: k("chi"), color: hue(USED_HUE) },
    { key: "top", label: k("top"), color: hue(MARK_HUE), dashed: true },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: k("axis_share"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "x", title: k("axis_letters"), format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "y", value: 100 * NINE_IN_TEN, label: k("nine") }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function CaesarTrick() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const seed = defaults.data?.caesar.seed;
  return (
    <>
      <p>{t("experiments.caesar.sweet.trick")}</p>
      <p>{t("experiments.caesar.sweet.numbers")}</p>
      {seed !== undefined && (
        <figure className="mx-auto w-full max-w-2xl space-y-1">
          <TrickChart seed={seed} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.caesar.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
