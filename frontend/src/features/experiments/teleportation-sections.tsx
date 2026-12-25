/**
 * The text below the play of the state that is sent, not copied: `TeleportationModel`,
 * `TeleportationComputed`, `TeleportationTrick`.
 *
 * Apart from `teleportation-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `teleportation-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LabsView, TiltChart } from "./teleportation-views";

/** The page's words, and a symbol with its own. */
function useWords() {
  const { t } = useTranslation();
  const e = (key: string) => t(`experiments.teleportation.${key}`);
  const symbol = (tex: string, key: string, unit?: string) => ({ tex, meaning: e(`symbols.${key}`), unit });
  return { t, e, symbol };
}

/** The arrow, the three atoms' state against the four results, and why no copy is left. */
function StateEquations() {
  const { e, symbol } = useWords();
  return (
    <>
      <p>{e("model.arrow_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} |\psi\rangle = \alpha\,|0\rangle + \beta\,|1\rangle \\[1ex] \alpha = \cos\tfrac{\theta}{2}, \quad \beta = e^{i\varphi}\sin\tfrac{\theta}{2} \end{gathered}`}
        reads={e("model.arrow")}
        symbols={[
          symbol(String.raw`|\psi\rangle`, "psi"),
          symbol(String.raw`|0\rangle,\,|1\rangle`, "kets"),
          symbol(String.raw`\alpha,\,\beta`, "amplitudes"),
          symbol(String.raw`\theta`, "tilt", "rad"),
          symbol(String.raw`\varphi`, "turn", "rad"),
          symbol("i", "i"),
        ]}
      />
      <p>{e("model.pair")}</p>
      <Equation
        tex={String.raw`\begin{gathered} |\psi\rangle_1\,|\Phi^+\rangle_{23} = \tfrac{1}{2}\,\bigl[ \\ \begin{aligned} & \Phi^+_{12}\,(\alpha|0\rangle + \beta|1\rangle)_3 \\ {} + {} & \Phi^-_{12}\,(\alpha|0\rangle - \beta|1\rangle)_3 \\ {} + {} & \Psi^+_{12}\,(\alpha|1\rangle + \beta|0\rangle)_3 \\ {} + {} & \Psi^-_{12}\,(\alpha|1\rangle - \beta|0\rangle)_3 \,\bigr] \end{aligned} \end{gathered}`}
        reads={e("model.expand")}
        symbols={[
          symbol(String.raw`|\Phi^+\rangle_{23}`, "pair"),
          symbol(String.raw`\Phi^{\pm}_{12},\,\Psi^{\pm}_{12}`, "bell"),
          symbol(String.raw`\alpha,\,\beta`, "amplitudes"),
          symbol(String.raw`(\ldots)_3`, "third"),
        ]}
      />
      <p>{e("model.turns")}</p>
      <p>{e("model.silence")}</p>
      <Equation
        tex={String.raw`\tfrac{1}{4}\,(\vec r_{00} + \vec r_{01} + \vec r_{10} + \vec r_{11}) = 0`}
        reads={e("model.cancel")}
        symbols={[symbol(String.raw`\vec r_{00} \ldots \vec r_{11}`, "arrows")]}
      />
      <p>{e("model.clone_intro")}</p>
      <Equation
        tex={String.raw`|\langle\varphi|\psi\rangle| = |\langle\varphi|\psi\rangle|^2`}
        reads={e("model.clone")}
        symbols={[symbol(String.raw`|\langle\varphi|\psi\rangle|`, "overlap")]}
      />
    </>
  );
}

/** A pair with noise, measuring and phoning, and the real experiments beside it. */
function RealEquations() {
  const { e, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`F = \frac{1 + V}{2}`}
        reads={e("model.noise")}
        symbols={[symbol("F", "F"), symbol("V", "V")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} F_{\text{m}} &= \cos^4\tfrac{\theta}{2} + \sin^4\tfrac{\theta}{2} \\[1ex] &= \frac{1 + \cos^2\theta}{2} \end{aligned}`}
        reads={e("model.measure")}
        symbols={[symbol(String.raw`F_{\text{m}}`, "Fm"), symbol(String.raw`\theta`, "tilt", "rad")]}
      />
      <p>{e("model.labs")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LabsView />
        <figcaption className="text-center text-caption text-muted">{e("labs.caption")}</figcaption>
      </figure>
      <p>{e("model.meaning")}</p>
    </>
  );
}

export function TeleportationModel() {
  return (
    <>
      <StateEquations />
      <RealEquations />
    </>
  );
}

export function TeleportationComputed() {
  const { e, symbol } = useWords();
  return (
    <>
      <p>{e("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} b_k = \sum_{i,j} B_{ij}\,\psi_i\,P_{jk} \\[1ex] p = |b_0|^2 + |b_1|^2 \end{gathered}`}
        reads={e("computed.project")}
        symbols={[
          symbol("b_k", "b"),
          symbol("B_{ij}", "B"),
          symbol(String.raw`\psi_i`, "psi_i"),
          symbol("P_{jk}", "P"),
          symbol("p", "p"),
        ]}
      />
      <p>{e("computed.mixture")}</p>
      <Equation
        tex={String.raw`F = \frac{1 + \vec s \cdot \vec r}{2}`}
        reads={e("computed.match")}
        symbols={[symbol("F", "F"), symbol(String.raw`\vec s`, "s"), symbol(String.raw`\vec r`, "r")]}
      />
      <p>{e("computed.draw")}</p>
      <p>{e("computed.left_out")}</p>
    </>
  );
}

export function TeleportationTrick() {
  const { t, e } = useWords();
  return (
    <>
      <p>{e("sweet.answer")}</p>
      <p>{e("sweet.question")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TiltChart />
        <figcaption className="text-center text-caption text-muted">{e("tilt.caption")}</figcaption>
      </figure>
      <p>{e("sweet.bits")}</p>
      <p>
        {e("sweet.more")}{" "}
        {(["entangled", "photonkey", "iontrap"] as const).map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}
