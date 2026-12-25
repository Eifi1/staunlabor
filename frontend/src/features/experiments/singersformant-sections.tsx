/**
 * The text below the play of one voice against the orchestra: `SingersFormantModel`, `SingersFormantComputed`,
 * `SingersFormantTrick`.
 *
 * Apart from `singersformant-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `singersformant-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./singersformant-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.singersformant.${part}.${key}`),
    s: (key: string) => t(`experiments.singersformant.symbols.${key}`),
  };
}

/** The orchestra's average, the vowel's partials, the tract's resonances and what drawing them together does. */
function VoiceEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`O(f) = L_O - 9 \log_2 \frac{f}{450\ \text{Hz}}`}
        reads={m("orchestra")}
        symbols={[
          { tex: "O(f)", meaning: s("O"), unit: "dB" },
          { tex: "L_O", meaning: s("LO"), unit: "dB" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("orchestra_note")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L(f) = {} & L_0 - 6 \log_2 \frac{f}{500\ \text{Hz}} \\ & + 20 \log_{10} T(f) \end{aligned}`}
        reads={m("envelope")}
        symbols={[
          { tex: "L(f)", meaning: s("L"), unit: "dB" },
          { tex: "L_0", meaning: s("L0"), unit: "dB" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "T(f)", meaning: s("T") },
        ]}
      />
      <Equation
        tex={String.raw`T(f) \approx \prod_k \frac{1}{\left|1 - (f/F_k)^2\right|}`}
        reads={m("tract")}
        symbols={[
          { tex: "T(f)", meaning: s("T") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "F_k", meaning: s("Fk"), unit: "Hz" },
        ]}
      />
      <p>{m("tract_note")}</p>
      <Equation
        tex={String.raw`\Delta L = 2 \cdot 20 \log_{10} 2 \approx 12\ \text{dB}`}
        reads={m("nearer")}
        symbols={[{ tex: String.raw`\Delta L`, meaning: s("DeltaL"), unit: "dB" }]}
      />
    </>
  );
}

export function SingersFormantModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <VoiceEquations />
      <p>{m("numbers")}</p>
      <p>{m("larynx")}</p>
      <p>{m("measured")}</p>
      <p>{m("who")}</p>
      <p>
        {m("to_vowels")}{" "}
        <TextLink href={exhibitEntry("vowels").path}>{t("experiments.exhibits.vowels.title")}</TextLink>
      </p>
      <p>
        {m("to_masking")}{" "}
        <TextLink href={exhibitEntry("masking").path}>{t("experiments.exhibits.masking.title")}</TextLink>
      </p>
    </>
  );
}

export function SingersFormantComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("closed")}</p>
      <Equation
        tex={String.raw`L_V = 10 \log_{10} \sum_n 10^{L_n/10}`}
        reads={m("sum")}
        symbols={[
          { tex: "L_V", meaning: s("LV"), unit: "dB" },
          { tex: "L_n", meaning: s("Ln"), unit: "dB" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L_{\min} &= L_V \\ &\quad - \max_n \left[L_n - O(f_n)\right] \end{aligned}`}
        reads={m("needed")}
        symbols={[
          { tex: String.raw`L_{\min}`, meaning: s("Lmin"), unit: "dB" },
          { tex: "L_V", meaning: s("LV"), unit: "dB" },
          { tex: "L_n", meaning: s("Ln"), unit: "dB" },
          { tex: "O(f_n)", meaning: s("On"), unit: "dB" },
        ]}
      />
      <p>{m("heard")}</p>
      <p>{m("sound")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function SingersFormantTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.singersformant.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.singersformant.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("notes")}</p>
    </>
  );
}
