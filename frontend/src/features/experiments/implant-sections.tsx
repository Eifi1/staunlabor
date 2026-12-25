/**
 * The text below the play of hearing with 20 wires: `ImplantModel`, `ImplantComputed`, `ImplantTrick`.
 *
 * Apart from `implant-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `implant-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./implant-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.implant.${part}.${key}`),
    s: (key: string) => t(`experiments.implant.symbols.${key}`),
  };
}

export function ImplantModel() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f_i = 165.4\,(10^{2.1\,x_i} - 0.88) \\[4pt] x_i = x_0 + \frac{i}{N}\,(x_N - x_0) \end{gathered}`}
        reads={m("bands")}
        symbols={[
          { tex: "f_i", meaning: s("f"), unit: "Hz" },
          { tex: "x_i", meaning: s("x") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("bands_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E_i &= \sqrt{\frac{1}{T}\int_0^T s_i(t)^2\,\mathrm{d}t} \\ &= \sqrt{\tfrac{1}{2} \textstyle\sum_h a_h^2} \end{aligned}`}
        reads={m("strength")}
        symbols={[
          { tex: "E_i", meaning: s("E") },
          { tex: "s_i(t)", meaning: s("s") },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "a_h", meaning: s("a") },
        ]}
      />
      <p>{m("lost")}</p>
      <Equation
        tex={String.raw`y(t) = \sum_{i=1}^{N} \sqrt{2}\,E_i \sin(2\pi m_i t)`}
        reads={m("output")}
        symbols={[
          { tex: "y(t)", meaning: s("y") },
          { tex: "E_i", meaning: s("E") },
          { tex: "m_i", meaning: s("m"), unit: "Hz" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("studies")}</p>
      <p>{m("nerve")}</p>
      <p>
        {m("to_cochlea")}{" "}
        <TextLink href={exhibitEntry("cochlea").path}>{t("experiments.exhibits.cochlea.title")}</TextLink>
      </p>
      <p>
        {m("to_vowels")}{" "}
        <TextLink href={exhibitEntry("vowels").path}>{t("experiments.exhibits.vowels.title")}</TextLink>
      </p>
    </>
  );
}

export function ImplantComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} D_v = \sum_i \left(d_i - \bar d\right)^2 \\[4pt] d_i = 10 \log_{10}\frac{E_i^2}{V_i} \end{gathered}`}
        reads={m("compare")}
        symbols={[
          { tex: "D_v", meaning: s("D"), unit: "dB²" },
          { tex: "d_i", meaning: s("d"), unit: "dB" },
          { tex: String.raw`\bar d`, meaning: s("mean"), unit: "dB" },
          { tex: "E_i", meaning: s("E") },
          { tex: "V_i", meaning: s("V") },
        ]}
      />
      <p>{m("listener")}</p>
      <p>{m("sound")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function ImplantTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.implant.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.implant.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("people")}</p>
    </>
  );
}
