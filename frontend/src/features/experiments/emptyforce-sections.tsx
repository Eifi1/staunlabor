/**
 * The text below the play on two mirrors in empty space: `EmptyforceModel`, `EmptyforceComputed`, `EmptyforceTrick`. The page holds the
 * state and the play, `emptyforce-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./emptyforce-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.emptyforce.${part}.${key}`);
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** Which waves fit, and how hard the mirrors press together. */
function ForceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\lambda_n = \frac{2d}{n}, \qquad n = 1, 2, 3, \dots`}
        reads={m("waves")}
        symbols={[
          { tex: String.raw`\lambda_n`, meaning: s("wave"), unit: "m" },
          { tex: "d", meaning: s("gap"), unit: "m" },
          { tex: "n", meaning: s("halves") },
        ]}
      />
      <p>{m("push")}</p>
      <Equation
        tex={String.raw`P = \frac{\pi^2 \hbar c}{240\,d^4}`}
        reads={m("force")}
        symbols={[
          { tex: "P", meaning: s("pressure"), unit: "Pa" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "J·s" },
          { tex: "c", meaning: s("light"), unit: "m/s" },
          { tex: "d", meaning: s("gap"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The gap at which the force carries the lower mirror. */
function HangingEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`P(d) = \rho\,g\,t`}
      reads={m("hanging")}
      symbols={[
        { tex: "P", meaning: s("pressure"), unit: "Pa" },
        { tex: "d", meaning: s("gap"), unit: "m" },
        { tex: String.raw`\rho`, meaning: s("density"), unit: "kg/m³" },
        { tex: "g", meaning: s("gravity"), unit: "m/s²" },
        { tex: "t", meaning: s("thickness"), unit: "m" },
      ]}
    />
  );
}

export function EmptyforceModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ForceEquations />
      <p>{m("numbers")}</p>
      <HangingEquation />
      <p>{m("hanging_numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("two_ways")}</p>
      <Linked text={m("to_gecko")} to="gecko" />
    </>
  );
}

/** The share a metal keeps: the sum over the waves, and how well a metal reflects them. */
function MetalEquations() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned}\eta = \frac{120}{\pi^4}&\int_0^\infty\! K^2 \int_0^K \\ &\sum_{p} \frac{r_p^2}{e^{2K} - r_p^2}\,\mathrm{d}\Omega\,\mathrm{d}K\end{aligned}`}
        reads={c("share")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("kept") },
          { tex: "K", meaning: s("across") },
          { tex: String.raw`\Omega`, meaning: s("frequency") },
          { tex: "p", meaning: s("polarisation") },
          { tex: "r_p", meaning: s("reflection") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} r_\perp = -\frac{R - K}{R + K}, \quad r_\parallel = \frac{R - \varepsilon K}{R + \varepsilon K}, \\ R = \sqrt{K^2 + w^2}, \quad \varepsilon = 1 + \frac{w^2}{\Omega^2}, \\ w = \frac{2\pi d}{\lambda_P} \end{gathered}`}
        reads={c("metal")}
        symbols={[
          { tex: String.raw`r_\perp,\ r_\parallel`, meaning: s("reflections") },
          { tex: "R", meaning: s("inside") },
          { tex: String.raw`\varepsilon`, meaning: s("permittivity") },
          { tex: "w", meaning: s("ratio") },
          { tex: "d", meaning: s("gap"), unit: "m" },
          { tex: String.raw`\lambda_P`, meaning: s("plasma"), unit: "m" },
        ]}
      />
    </>
  );
}

export function EmptyforceComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("perfect")}</p>
      <MetalEquations />
      <p>{c("nodes")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EmptyforceTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("answer")}</p>
      <Equation
        tex={String.raw`\frac{\text{J}\cdot\text{m}}{\text{m}^4} = \frac{\text{J}}{\text{m}^3} = \text{Pa} \;\Rightarrow\; P \sim \frac{\hbar c}{d^4}`}
        reads={w("units")}
        symbols={[
          { tex: "P", meaning: s("pressure"), unit: "Pa" },
          { tex: String.raw`\hbar c`, meaning: s("quantum"), unit: "J·m" },
          { tex: "d", meaning: s("gap"), unit: "m" },
        ]}
      />
      <p>{w("metals")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.emptyforce.trick.caption")}
        </figcaption>
      </figure>
      <Linked text={w("to_lightsail")} to="lightsail" />
    </>
  );
}
