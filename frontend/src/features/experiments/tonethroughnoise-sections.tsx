/**
 * The text below the play of the tone behind the noise: `ToneThroughNoiseModel`, `ToneThroughNoiseComputed`,
 * `ToneThroughNoiseTrick`.
 *
 * Apart from `tonethroughnoise-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `tonethroughnoise-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./tonethroughnoise-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.tonethroughnoise.${part}.${key}`),
    s: (key: string) => t(`experiments.tonethroughnoise.symbols.${key}`),
  };
}

/** The ear's filter, what of the noise passes it, and the loudest tone that noise hides. */
function LimitEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} W = (1 + p\,g)\,e^{-p\,g} \\[4pt] g = \frac{|f - f_0|}{f_0}, \quad p = \frac{4 f_0}{b} \end{gathered}`}
        reads={m("filter")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "g", meaning: s("g") },
          { tex: "p", meaning: s("p") },
          { tex: "b", meaning: s("b"), unit: "Hz" },
        ]}
      />
      <p>{m("filter_numbers")}</p>
      <Equation
        tex={String.raw`B = \int_{f_1}^{f_2} W\,\mathrm{d}f`}
        reads={m("passed")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "Hz" },
          { tex: "W", meaning: s("W") },
          { tex: String.raw`f_1,\ f_2`, meaning: s("edges"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} 10^{L_{\max}/10} = {} & 10^{T/10} \\ & + K\,\frac{B}{f_2 - f_1}\,10^{N/10} \end{aligned}`}
        reads={m("limit")}
        symbols={[
          { tex: String.raw`L_{\max}`, meaning: s("Lmax"), unit: "dB" },
          { tex: "T", meaning: s("T"), unit: "dB" },
          { tex: "K", meaning: s("K") },
          { tex: "B", meaning: s("B"), unit: "Hz" },
          { tex: String.raw`f_1,\ f_2`, meaning: s("edges"), unit: "Hz" },
          { tex: "N", meaning: s("N"), unit: "dB" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

export function ToneThroughNoiseModel() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <LimitEquations />
      <Equation
        tex={String.raw`\Delta = 10 \log_{10}\!\left(1 + K\,10^{(L - L_{\max})/10}\right)`}
        reads={m("louder")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "dB" },
          { tex: "K", meaning: s("K") },
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: String.raw`L_{\max}`, meaning: s("Lmax"), unit: "dB" },
        ]}
      />
      <p>{m("warren")}</p>
      <p>{m("notch")}</p>
      <p>{m("time")}</p>
      <p>
        {m("to_masking")}{" "}
        <TextLink href={exhibitEntry("masking").path}>{t("experiments.exhibits.masking.title")}</TextLink>
      </p>
      <p>
        {m("to_cochlea")}{" "}
        <TextLink href={exhibitEntry("cochlea").path}>{t("experiments.exhibits.cochlea.title")}</TextLink>
      </p>
    </>
  );
}

export function ToneThroughNoiseComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} B = R(f_0) - R(f_1) \\ {} + R(f_0) - R(f_2) \\[4pt] R(f) = \frac{f_0}{p}\,(2 + p\,g)\,e^{-p\,g} \end{gathered}`}
        reads={m("rest")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "Hz" },
          { tex: "R(f)", meaning: s("R"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`f_1,\ f_2`, meaning: s("edges"), unit: "Hz" },
          { tex: "p", meaning: s("p") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("rule")}</p>
      <p>{m("sound")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function ToneThroughNoiseTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.tonethroughnoise.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tonethroughnoise.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("picture")}</p>
    </>
  );
}
