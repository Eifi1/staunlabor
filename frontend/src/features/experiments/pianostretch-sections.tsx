/**
 * The text below the play of the piano whose octaves are too wide: `PianostretchModel`, `PianostretchComputed`,
 * `PianostretchTrick`.
 *
 * Apart from `pianostretch-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `pianostretch-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PartialChart } from "./pianostretch-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.pianostretch.${part}.${key}`),
    s: (key: string) => t(`experiments.pianostretch.symbols.${key}`),
  };
}

/** The stiff string: where its partials lie, and what its stiffness comes from. */
function StringEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`f_n = n F_0 \sqrt{1 + B n^2}`}
        reads={m("partials")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "F_0", meaning: s("F0"), unit: "Hz" },
          { tex: "B", meaning: s("B") },
        ]}
      />
      <Equation
        tex={String.raw`B = \frac{\pi^3 E d^4}{64\, T L^2}`}
        reads={m("stiffness")}
        symbols={[
          { tex: "B", meaning: s("B") },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "d", meaning: s("diameter"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Two strings an octave apart: how often a pair of partials beats, and the width that silences it. */
function OctaveEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`b_\rho = \left| f_{2\rho} - f'_\rho \right|`}
        reads={m("beats")}
        symbols={[
          { tex: String.raw`b_\rho`, meaning: s("b"), unit: "Hz" },
          { tex: String.raw`f_{2\rho}`, meaning: s("f2r"), unit: "Hz" },
          { tex: String.raw`f'_\rho`, meaning: s("fr"), unit: "Hz" },
          { tex: String.raw`\rho`, meaning: s("rho") },
        ]}
      />
      <Equation
        tex={String.raw`s_\rho = 600 \log_2 \frac{(1 + 4\rho^2 B)(1 + B')}{(1 + \rho^2 B')(1 + B)}`}
        reads={m("width")}
        symbols={[
          { tex: String.raw`s_\rho`, meaning: s("s"), unit: "ct" },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "B", meaning: s("Blow") },
          { tex: "B'", meaning: s("Bup") },
        ]}
      />
    </>
  );
}

export function PianostretchModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <StringEquations />
      <OctaveEquations />
      <p>{m("bass")}</p>
      <p>{m("ear")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("beats").path}>{t("experiments.exhibits.beats.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("temperament").path}>{t("experiments.exhibits.temperament.title")}</TextLink>
      </p>
    </>
  );
}

export function PianostretchComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} B(m) &= e^{s_B m + y_B} + e^{s_T m + y_T} \\ s_T &= 0.0926, \quad y_T = -13.64 \end{aligned}`}
        reads={m("strings")}
        symbols={[
          { tex: "B", meaning: s("B") },
          { tex: "m", meaning: s("m") },
          { tex: "s_B,\\ y_B", meaning: s("bassline") },
          { tex: "s_T,\\ y_T", meaning: s("trebleline") },
        ]}
      />
      <Equation
        tex={String.raw`\rho(m) = 1 + \frac{\kappa}{2} \left( 1 - \operatorname{erf} \frac{m - m_0}{\alpha} \right)`}
        reads={m("tuner")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "m_0", meaning: s("m0") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\operatorname{erf}`, meaning: s("erf") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} d(m + 12) &= d(m) + s_{\rho(m)} \\ d(69) &= 0 \end{aligned}`}
        reads={m("sum")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "ct" },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`s_{\rho(m)}`, meaning: s("stuner"), unit: "ct" },
        ]}
      />
      <p>{m("pianos")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function PianostretchTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pianostretch.sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <PartialChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.pianostretch.sweet.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.pianostretch.sweet.compromise")}</p>
      <p>{t("experiments.pianostretch.sweet.sum")}</p>
    </>
  );
}
