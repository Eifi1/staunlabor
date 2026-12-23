/**
 * The text below the truss bridge's play: `TrussModel`, `TrussComputed`, `TrussTrick`.
 *
 * `truss-page.tsx` holds the state and the play, `truss-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrianglesView } from "./truss-views";

export function TrussModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.truss.model.${key}`);
  const s = (key: string) => t(`experiments.truss.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\sum_k N_k\cos\alpha_k = 0, \qquad \sum_k N_k\sin\alpha_k = W_j`}
        reads={m("joint")}
        symbols={[
          { tex: "N_k", meaning: s("N"), unit: "kN" },
          { tex: String.raw`\alpha_k`, meaning: s("alpha"), unit: "rad" },
          { tex: "W_j", meaning: s("Wj"), unit: "kN" },
        ]}
      />
      <p>{m("joint_numbers")}</p>
      <Equation
        tex={String.raw`2j = b + 3`}
        reads={m("count")}
        symbols={[
          { tex: "j", meaning: s("j") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <Equation
        tex={String.raw`N = \frac{W L}{4 h}`}
        reads={m("chord")}
        symbols={[
          { tex: "N", meaning: s("chord"), unit: "kN" },
          { tex: "W", meaning: s("W"), unit: "kN" },
          { tex: "L", meaning: s("span"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("chord_numbers")}</p>
      <Equation
        tex={String.raw`N_\text{E} = \frac{\pi^2 E I}{\ell^2}, \qquad I = \frac{\pi d^4}{64}`}
        reads={m("euler")}
        symbols={[
          { tex: String.raw`N_\text{E}`, meaning: s("NE"), unit: "N" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "I", meaning: s("I"), unit: "m⁴" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("euler_numbers")}</p>
      <p>{m("patterns")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function TrussComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.truss.computed.${key}`);
  const s = (key: string) => t(`experiments.truss.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`A\,\begin{pmatrix} N \\ R \end{pmatrix} = W`}
        reads={c("system")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "N, R", meaning: s("NR"), unit: "kN" },
          { tex: "W", meaning: s("Wall"), unit: "kN" },
        ]}
      />
      <Equation
        tex={String.raw`A^{\mathsf T} v = e_k \quad\Rightarrow\quad \sum_j W_j\,u_j = N_k\,\dot\ell_k`}
        reads={c("motion")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "e_k", meaning: s("ek") },
          { tex: "u_j", meaning: s("uj"), unit: "m/s" },
          { tex: "W_j", meaning: s("Wj"), unit: "kN" },
          { tex: "N_k", meaning: s("Nk"), unit: "kN" },
          { tex: String.raw`\dot\ell_k`, meaning: s("elldot"), unit: "m/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TrussTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.truss.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrianglesView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.truss.trick.caption")}</figcaption>
      </figure>
      <p>{w("along")}</p>
      <p>{w("missing")}</p>
    </>
  );
}
