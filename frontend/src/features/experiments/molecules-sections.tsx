/**
 * The text below the play of the bent water: `MoleculesModel`, `MoleculesComputed`,
 * `MoleculesTrick`.
 *
 * Apart from `molecules-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `molecules-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { PushView } from "./molecules-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.molecules.${part}.${key}`);
}

export function MoleculesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`U = \sum_{i<j} \frac{w_i\,w_j}{r_{ij}}`}
        reads={m("energy")}
        symbols={[
          { tex: "U", meaning: s("U") },
          { tex: "w_i", meaning: s("w") },
          { tex: "r_{ij}", meaning: s("r") },
        ]}
      />
      <p>{m("order")}</p>
      <p>{m("history")}</p>
      <p>{m("thomson")}</p>
      <Equation
        tex={String.raw`\cos\theta = -\tfrac{1}{3}, \qquad \theta \approx 109.5^\circ`}
        reads={m("tetra")}
        symbols={[{ tex: String.raw`\theta`, meaning: s("theta"), unit: "°" }]}
      />
      <p>{m("many")}</p>
      <Equation
        tex={String.raw`p = 2\,\mu\,\cos\frac{\theta}{2}`}
        reads={m("dipole")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "D" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "D" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("cloud")}</p>
      <p>{m("quantum")}</p>
    </>
  );
}

export function MoleculesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("rule")}</p>
      <Equation
        tex={String.raw`\vec n_i \;\leftarrow\; \frac{\vec n_i + h\,\vec F_i}{\left|\vec n_i + h\,\vec F_i\right|}, \qquad \vec F_i = \Big(\sum_{j \ne i} w_i w_j\,\frac{\vec n_i - \vec n_j}{r_{ij}^{\,3}}\Big)_{\!\perp}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\vec n_i`, meaning: s("n") },
          { tex: String.raw`\vec F_i`, meaning: s("F") },
          { tex: "h", meaning: s("h") },
          { tex: "w_i", meaning: s("w") },
          { tex: "r_{ij}", meaning: s("r") },
          { tex: String.raw`\perp`, meaning: s("perp") },
        ]}
      />
      <p>{c("valleys")}</p>
      <p>{c("law")}</p>
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MoleculesTrick({ push }: { push: number }) {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("push")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PushView push={push} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.molecules.chart.caption")}
        </figcaption>
      </figure>
      <p>{w("rule")}</p>
      <p>{w("polar")}</p>
    </>
  );
}
