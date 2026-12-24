/**
 * The text below the play on three letters, one building block: `CodonModel`, `CodonComputed`, `CodonTrick`.
 *
 * Apart from `codon-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `codon-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Rows } from "./codon-views";
import { census, NEEDED, wordsOf } from "./simulate/codon";

/** Why three, where the words begin after a loss, the wrong letters counted, and what they cost. */
export function CodonModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.codon.model.${key}`);
  const s = (key: string) => t(`experiments.codon.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`4^{\,n} \ge 20 + 1`} reads={m("length")} symbols={[{ tex: "n", meaning: s("n") }]} />
      <p>{m("length_numbers")}</p>
      <Equation
        tex={String.raw`p_k = 3\,(k - 1) + 1 + v`}
        reads={m("frame")}
        symbols={[
          { tex: "p_k", meaning: s("p") },
          { tex: "k", meaning: s("k") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{m("frame_numbers")}</p>
      <Equation
        tex={String.raw`61 \cdot 3 \cdot 3 = 549 = N_{=} + N_{\ne} + N_{\times}`}
        reads={m("count")}
        symbols={[
          { tex: "N_{=}", meaning: s("same") },
          { tex: String.raw`N_{\ne}`, meaning: s("other") },
          { tex: String.raw`N_{\times}`, meaning: s("stop") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <Equation
        tex={String.raw`\Delta^2 = \frac{\sum_{i,j} N_{ij}\,(x_i - x_j)^2}{\sum_{i,j} N_{ij}}`}
        reads={m("cost")}
        symbols={[
          { tex: String.raw`\Delta^2`, meaning: s("cost") },
          { tex: "x_i", meaning: s("x") },
          { tex: "N_{ij}", meaning: s("Nij") },
        ]}
      />
      <p>{m("cost_numbers")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function CodonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.codon.computed.${key}`);
  const s = (key: string) => t(`experiments.codon.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("lottery")}</p>
      <Equation
        tex={String.raw`\overline{\Delta^2} = \frac{N_{\ne}}{N_{=} + N_{\ne}} \cdot \frac{1}{20 \cdot 19} \sum_{a \ne b} (x_a - x_b)^2`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\overline{\Delta^2}`, meaning: s("mean") },
          { tex: "N_{=}", meaning: s("same") },
          { tex: String.raw`N_{\ne}`, meaning: s("other") },
          { tex: "x_a", meaning: s("xa") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: words enough only from three letters on, and where the spare ones went. */
export function CodonTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.codon.sweet.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const places = useMemo(() => census(), []);
  return (
    <>
      <p>{w("three")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <Rows
          label={t("experiments.codon.view_lengths")}
          rows={[1, 2, 3].map((length) => ({
            key: String(length),
            label: w("length", { length: n(length), n: n(wordsOf(length)) }),
            parts: [{ n: wordsOf(length), hue: 0 }],
          }))}
          most={wordsOf(3)}
          mark={NEEDED}
        />
        <figcaption className="text-center text-caption text-muted">{w("lengths_caption")}</figcaption>
      </figure>
      <p>{w("spare")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <Rows
          label={t("experiments.codon.view_places")}
          rows={places.map((place, i) => ({
            key: String(i),
            label: w("place", { i: n(i + 1), same: n(place.same), other: n(place.other), stop: n(place.stop) }),
            parts: [
              { n: place.same, hue: 2 },
              { n: place.other, hue: 1 },
              { n: place.stop, hue: 3 },
            ],
          }))}
          most={places[0].same + places[0].other + places[0].stop}
        />
        <figcaption className="text-center text-caption text-muted">{w("places_caption")}</figcaption>
      </figure>
      <p>{w("near")}</p>
    </>
  );
}
