/**
 * The text below the play of ten violins, twice as loud: `DecibelModel`, `DecibelComputed`,
 * `DecibelTrick`.
 *
 * Apart from `decibel-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `decibel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { StepChart } from "./decibel-views";
import { exhibitEntry } from "./exhibits";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.decibel.${part}.${key}`),
    s: (key: string) => t(`experiments.decibel.symbols.${key}`),
  };
}

/** One violin in the open, many of them, one more, and twice as far. */
function LevelEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`I = \frac{P}{4\pi r^2}, \qquad L = 10 \log_{10} \frac{I}{I_0}`}
        reads={m("one")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "W/m²" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "I_0", meaning: s("I0"), unit: "W/m²" },
        ]}
      />
      <p>{m("one_numbers")}</p>
      <Equation
        tex={String.raw`L_\Sigma = 10 \log_{10}\!\Big(10^{L_1/10} + 10^{L_2/10} + \dots\Big) = L + 10 \log_{10} n`}
        reads={m("sum")}
        symbols={[
          { tex: String.raw`L_\Sigma`, meaning: s("Lsum"), unit: "dB" },
          { tex: "L_1, L_2", meaning: s("Li"), unit: "dB" },
          { tex: "L", meaning: s("Leach"), unit: "dB" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>
        {m("in_step")}{" "}
        <TextLink href={exhibitEntry("silence").path}>{t("experiments.exhibits.silence.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`\Delta L_{+1} = 10 \log_{10}\!\Big(1 + \frac{1}{n}\Big)`}
        reads={m("step")}
        symbols={[
          { tex: String.raw`\Delta L_{+1}`, meaning: s("step"), unit: "dB" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`L(r_2) = L(r_1) - 20 \log_{10} \frac{r_2}{r_1}`}
        reads={m("far")}
        symbols={[
          { tex: "L(r)", meaning: s("Lr"), unit: "dB" },
          { tex: "r_1, r_2", meaning: s("r12"), unit: "m" },
        ]}
      />
      <p>{m("room")}</p>
    </>
  );
}

export function DecibelModel() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <LevelEquations />
      <p>{m("loud_intro")}</p>
      <Equation
        tex={String.raw`k = 2^{\,\Delta L / D}`}
        reads={m("loud")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "dB" },
          { tex: "D", meaning: s("D"), unit: "dB" },
        ]}
      />
      <p>{m("rules")}</p>
      <p>{m("sone")}</p>
      <p>
        {m("many")} <TextLink href={exhibitEntry("masking").path}>{t("experiments.exhibits.masking.title")}</TextLink>
      </p>
      <p>{m("suva")}</p>
    </>
  );
}

export function DecibelComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("order")}</p>
      <Equation
        tex={String.raw`n_{2\times} = 10^{D/10}, \qquad \frac{r_{1/2}}{r} = 10^{D/20}`}
        reads={m("turned")}
        symbols={[
          { tex: String.raw`n_{2\times}`, meaning: s("n2") },
          { tex: "D", meaning: s("D"), unit: "dB" },
          { tex: String.raw`r_{1/2}`, meaning: s("rhalf"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function DecibelTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.decibel.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("share")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StepChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.decibel.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("careful")}</p>
    </>
  );
}
