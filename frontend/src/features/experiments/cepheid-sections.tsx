/**
 * The text below the play of the star that tells how far it is: `CepheidModel`,
 * `CepheidComputed`, `CepheidTrick`.
 *
 * Apart from `cepheid-page.tsx` from the first line (the size limits): the page
 * holds the state and the play, `cepheid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LeavittChart } from "./cepheid-views";
import { exhibitEntry } from "./exhibits";

/** From the period to the true brightness, and from the two brightnesses to the distance. */
function WayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cepheid.model.${key}`);
  const s = (key: string) => t(`experiments.cepheid.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} M = {}&-2.43\,(\log_{10} P - 1) \\ &- 4.05 \end{aligned}`}
        reads={m("law")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "mag" },
          { tex: "P", meaning: s("P"), unit: "d" },
        ]}
      />
      <p>{m("law_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{F}{F_{10}} &= \left(\frac{10}{d}\right)^{2} \\ m - M &= 5\,\log_{10}\frac{d}{10} \end{aligned}`}
        reads={m("square")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "W/m²" },
          { tex: "F_{10}", meaning: s("F10"), unit: "W/m²" },
          { tex: "d", meaning: s("d"), unit: "pc" },
          { tex: "m", meaning: s("m"), unit: "mag" },
          { tex: "M", meaning: s("M"), unit: "mag" },
        ]}
      />
      <Equation
        tex={String.raw`d = 10^{(m - A - M)/5 + 1}`}
        reads={m("distance")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "pc" },
          { tex: "m", meaning: s("m"), unit: "mag" },
          { tex: "A", meaning: s("A"), unit: "mag" },
          { tex: "M", meaning: s("M"), unit: "mag" },
        ]}
      />
      <p>{m("distance_numbers")}</p>
    </>
  );
}

export function CepheidModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cepheid.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("magnitudes")}</p>
      <WayEquations />
      <p>{m("kinds")}</p>
      <Equation
        tex={String.raw`\frac{d_1}{d_2} = 10^{1.5/5} \approx 2`}
        reads={m("wrong")}
        symbols={[{ tex: "d_1, d_2", meaning: t("experiments.cepheid.symbols.d12"), unit: "pc" }]}
      />
      <p>{m("hubble")}</p>
      <p>{m("error")}</p>
      <p>
        {m("parallax_link")}{" "}
        <TextLink href={exhibitEntry("parallax").path}>{t("experiments.exhibits.parallax.title")}</TextLink>
      </p>
      <p>
        {m("hubble_link")}{" "}
        <TextLink href={exhibitEntry("hubble").path}>{t("experiments.exhibits.hubble.title")}</TextLink>
      </p>
    </>
  );
}

export function CepheidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cepheid.computed.${key}`);
  const s = (key: string) => t(`experiments.cepheid.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`b = \frac{\sum_i (x_i - \bar x)(m_i - \bar m)}{\sum_i (x_i - \bar x)^2}`}
        reads={c("slope")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "mag" },
          { tex: String.raw`x_i, \bar x`, meaning: s("xi") },
          { tex: String.raw`m_i, \bar m`, meaning: s("mi"), unit: "mag" },
        ]}
      />
      <Equation
        tex={String.raw`s = \sqrt{\tfrac{1}{10} \sum_i \big(M_i - M(P_i)\big)^2}`}
        reads={c("scatter")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "mag" },
          { tex: "M_i", meaning: s("Mi"), unit: "mag" },
          { tex: "M(P_i)", meaning: s("MP"), unit: "mag" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function CepheidTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cepheid.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LeavittChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.cepheid.chart.leavitt_caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.cepheid.sweet.numbers")}</p>
    </>
  );
}
