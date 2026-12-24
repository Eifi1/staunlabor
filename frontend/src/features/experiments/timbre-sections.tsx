/**
 * The text below the play of the one tone made of many: `TimbreModel`, `TimbreComputed`, `TimbreTrick`.
 *
 * Apart from `timbre-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `timbre-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PhaseChart } from "./timbre-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.timbre.${part}.${key}`),
    s: (key: string) => t(`experiments.timbre.symbols.${key}`),
  };
}

/** The sum of the partials, why it repeats, and the three mixes. */
function SumEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p(t) = \sum_{n=1}^{10} a_n \sin(2\pi n f t + \varphi_n)`}
        reads={m("sum")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "n", meaning: s("n") },
          { tex: "a_n", meaning: s("a") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\varphi_n`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`p\!\left(t + \tfrac{1}{f}\right) = p(t)`}
        reads={m("period")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("missing")}</p>
      <Equation
        tex={String.raw`a_n = \tfrac{1}{n^2}\ (n = 1, 3, 5, \dots)\,, \quad a_n = \tfrac{1}{n}\ (n = 1, 3, 5, \dots)\,, \quad a_n = \tfrac{1}{n}\ (n = 1, 2, 3, \dots)`}
        reads={m("mixes")}
        symbols={[
          { tex: "a_n", meaning: s("a") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("instruments")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("pipes").path}>{t("experiments.exhibits.pipes.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("pluck").path}>{t("experiments.exhibits.pluck.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("vowels").path}>{t("experiments.exhibits.vowels.title")}</TextLink>
      </p>
    </>
  );
}

/** What the phases do not change, and the overshoot at a jump. */
function StrengthEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`p_{\text{rms}} = \sqrt{\tfrac{1}{2} \sum_{n=1}^{10} a_n^2}`}
        reads={m("power")}
        symbols={[
          { tex: String.raw`p_{\text{rms}}`, meaning: s("rms") },
          { tex: "a_n", meaning: s("a") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("share")}</p>
      <Equation
        tex={String.raw`\delta = \frac{1}{\pi} \int_0^{\pi} \frac{\sin x}{x}\,\mathrm{d}x - \frac{1}{2} = 0.0895`}
        reads={m("gibbs")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "x", meaning: s("x"), unit: "rad" },
        ]}
      />
    </>
  );
}

export function TimbreModel() {
  return (
    <>
      <SumEquations />
      <StrengthEquations />
    </>
  );
}

export function TimbreComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("wave")}</p>
      <Equation
        tex={String.raw`f_{\text{rep}} = \gcd\{\,n : a_n > 0\,\} \cdot f`}
        reads={m("repeats")}
        symbols={[
          { tex: String.raw`f_{\text{rep}}`, meaning: s("frep"), unit: "Hz" },
          { tex: String.raw`\gcd`, meaning: s("gcd") },
          { tex: "n", meaning: s("n") },
          { tex: "a_n", meaning: s("a") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("sound")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function TimbreTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.timbre.sweet.note")}</p>
      <p>{t("experiments.timbre.sweet.phase")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <PhaseChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.timbre.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.timbre.sweet.ear")}</p>
      <p>{t("experiments.timbre.sweet.end")}</p>
    </>
  );
}
