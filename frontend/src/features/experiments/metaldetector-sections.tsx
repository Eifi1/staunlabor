/**
 * The text below the play on the treasure in the sand: `MetaldetectorModel`, `MetaldetectorComputed`, `MetaldetectorTrick`. The page
 * holds the state and the play, `metaldetector-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./metaldetector-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.metaldetector.${part}.${key}`);
}

/** How long a current in a coin and in a ring lasts. */
function LastingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \tau_n = \frac{\mu_0\,a\,d}{2\pi\,\Lambda_n\,\varrho} \\[4pt] \Lambda_1 = 0.877 \end{gathered}`}
        reads={m("disc")}
        symbols={[
          { tex: String.raw`\tau_n`, meaning: s("taun"), unit: "s" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: String.raw`\Lambda_n`, meaning: s("Lambda") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \tau = \frac{L}{R} \qquad R = \frac{2\pi a\,\varrho}{s} \\[4pt] L = \mu_0\,a\left(\ln\frac{8a}{\sqrt{s/\pi}} - \frac{7}{4}\right) \end{gathered}`}
        reads={m("ring")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "H" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m²" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
        ]}
      />
    </>
  );
}

/** The way there and back: the coil's field, the voltage, and the depth. */
function SignalEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`B = \frac{\mu_0\,N\,I\,b^2}{2\,(z^2 + b^2)^{3/2}}`}
        reads={m("field")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "N", meaning: s("N") },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} V = \frac{B^2}{I}\,\alpha\,\sum_n \frac{p_n}{\tau_n}\,e^{-t/\tau_n} \\[4pt] \alpha = \frac{8a^3}{3\mu_0} \ \text{(I)} \\[4pt] \alpha = \frac{\pi^2 a^4}{L} \ \text{(II)} \end{gathered}`}
        reads={m("voltage")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "A·m²/T" },
          { tex: "p_n", meaning: s("pn") },
          { tex: String.raw`\tau_n`, meaning: s("taun"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "H" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
        ]}
      />
      <Equation
        tex={String.raw`V \propto \frac{1}{(z^2 + b^2)^3} \;\to\; \frac{1}{z^6}`}
        reads={m("depth")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["coins", "to_coins"],
    ["inductionhob", "to_inductionhob"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function MetaldetectorModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LastingEquations />
      <p>{m("metals")}</p>
      <SignalEquations />
      <p>{m("deep")}</p>
      <Neighbours />
    </>
  );
}

export function MetaldetectorComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`T = \frac{t_2 - t_1}{\ln(V_1/V_2)}`}
        reads={c("measured")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "µs" },
          { tex: "t_1, t_2", meaning: s("t12"), unit: "µs" },
          { tex: "V_1, V_2", meaning: s("V12"), unit: "µV" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} B = \frac{\mu_0 N I}{2\pi\sqrt{q}}\,(K + g\,E) \\[4pt] g = \frac{b^2 - x^2 - z^2}{(b - x)^2 + z^2} \\[4pt] q = (b + x)^2 + z^2 \\[4pt] m = \frac{4bx}{q} \end{gathered}`}
        reads={c("beside")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "q", meaning: s("q"), unit: "m²" },
          { tex: "g", meaning: s("g") },
          { tex: "K, E", meaning: s("KE") },
          { tex: "m", meaning: s("m") },
          { tex: "N", meaning: s("N") },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MetaldetectorTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("franc")}</p>
      <p>{w("loud")}</p>
    </>
  );
}
