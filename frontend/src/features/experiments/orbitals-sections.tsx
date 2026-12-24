/**
 * The text below the play of hydrogen's electron: `OrbitalsModel`, `OrbitalsComputed`,
 * `OrbitalsTrick`.
 *
 * Apart from `orbitals-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `orbitals-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./orbitals-views";

/** The words of a part of the page and of the symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.orbitals.${part}.${key}`),
    s: (key: string) => t(`experiments.orbitals.symbols.${key}`),
  };
}

/** Schrödinger's equation, and the chance Born read off its solution. */
function WaveEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("wave_intro")}</p>
      <Equation
        tex={String.raw`-\frac{\hbar^2}{2m_e}\,\nabla^2\psi \;-\; \frac{e^2}{4\pi\varepsilon_0\,r}\,\psi \;=\; E\,\psi`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "1/√pm³" },
          { tex: String.raw`\nabla^2`, meaning: s("nabla"), unit: "1/m²" },
          { tex: "r", meaning: s("r"), unit: "pm" },
          { tex: "E", meaning: s("E"), unit: "eV" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "J·s" },
          { tex: "m_e", meaning: s("me"), unit: "kg" },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps"), unit: "C²/(J·m)" },
        ]}
      />
      <Equation
        tex={String.raw`|\psi|^2 = R(r)^2 \cdot \frac{\Theta(\theta)^2}{2\pi}`}
        reads={m("chance")}
        symbols={[
          { tex: String.raw`|\psi|^2`, meaning: s("psi2"), unit: "1/pm³" },
          { tex: "R", meaning: s("R"), unit: "1/√pm³" },
          { tex: String.raw`\Theta`, meaning: s("Theta") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("shapes")}</p>
      <p>{m("empty")}</p>
    </>
  );
}

/** The chance of a distance, its mean, and the energy. */
function DistanceEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} P(r) = r^2 R(r)^2 \\ n = 1:\ \ P(r) = \frac{4r^2}{a_0^3}\,e^{-2r/a_0} \end{gathered}`}
        reads={m("distance")}
        symbols={[
          { tex: "P(r)", meaning: s("P"), unit: "1/pm" },
          { tex: "a_0", meaning: s("a0"), unit: "pm" },
        ]}
      />
      <Equation
        tex={String.raw`\langle r\rangle = \frac{3n^2 - l(l+1)}{2}\,a_0`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\langle r\rangle`, meaning: s("mean"), unit: "pm" },
          { tex: "n", meaning: s("n") },
          { tex: "l", meaning: s("l") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`E_n = -\frac{13.6\ \text{eV}}{n^2}`}
        reads={m("energy")}
        symbols={[{ tex: "E_n", meaning: s("En"), unit: "eV" }]}
      />
      <p>{m("bohr")}</p>
    </>
  );
}

export function OrbitalsModel() {
  return (
    <>
      <WaveEquations />
      <DistanceEquations />
    </>
  );
}

export function OrbitalsComputed() {
  const { m: c, s } = useWords("computed");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (k+1)\,L_{k+1} = (2k + 2l + 2 - \varrho)\,L_k \\ {} - (k + 2l + 1)\,L_{k-1}, \quad \varrho = \frac{2r}{n\,a_0} \end{gathered}`}
        reads={c("ladder")}
        symbols={[
          { tex: "L_k", meaning: s("L") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\varrho`, meaning: s("rho") },
        ]}
      />
      <p>{c("draw")}</p>
      <p>{c("left_out")}</p>
      <p>{c("leaves")}</p>
    </>
  );
}

export function OrbitalsTrick() {
  const { t } = useTranslation();
  const sweet = (key: string) => t(`experiments.orbitals.sweet.${key}`);
  return (
    <>
      <p>{sweet("riddle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.orbitals.trick.caption")}
        </figcaption>
      </figure>
      <p>{sweet("room")}</p>
      <p>{sweet("bohr")}</p>
      <p>{sweet("measured")}</p>
      <p>{sweet("argued")}</p>
    </>
  );
}
