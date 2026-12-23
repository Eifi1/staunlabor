/**
 * The text below the play of how water gets up a tree: `TreeModel`, `TreeComputed`, `TreeTrick`.
 *
 * Apart from `tree-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tree-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./tree-views";
import { figures, type Tree } from "./simulate/tree";

/** The three parts of the pull, and what a pore bears. */
function PullEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tree.model.${key}`);
  const s = (key: string) => t(`experiments.tree.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`z(h) = z_B + \rho\,g\,h + z_R(h)`}
        reads={m("pull")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "Pa" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "z_B", meaning: s("zB"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z_R", meaning: s("zR"), unit: "Pa" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
      <p>{m("pore_intro")}</p>
      <Equation
        tex={String.raw`z_{\max} = \frac{4\,\gamma\,\cos\theta}{D}`}
        reads={m("pore")}
        symbols={[
          { tex: String.raw`z_{\max}`, meaning: s("zmax"), unit: "Pa" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("pore_numbers")}</p>
      <Equation
        tex={String.raw`h_K = \frac{4\,\gamma\,\cos\theta}{\rho\,g\,D}`}
        reads={m("rise")}
        symbols={[
          { tex: "h_K", meaning: s("hK"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("rise_numbers")}</p>
    </>
  );
}

/** What a tube costs, how the tubes widen, and where the threads give. */
function FrictionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tree.model.${key}`);
  const s = (key: string) => t(`experiments.tree.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta p = 1.67\cdot\frac{128\,\mu\,Q\,L}{\pi\,D^4}`}
        reads={m("friction")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "L", meaning: s("Ltube"), unit: "m" },
          { tex: "D", meaning: s("Dtube"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`D(L) = \alpha\left(\frac{L}{L_0}\right)^{\beta}, \qquad \alpha = 5.62\ \text{µm},\ \beta = 0.26,\ L_0 = 1\ \text{cm}`}
        reads={m("widen")}
        symbols={[
          { tex: "L", meaning: s("Ltop"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "µm" },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
      <p>{m("friction_numbers")}</p>
      <p>{m("fitted")}</p>
      <p>{m("limit")}</p>
    </>
  );
}

export function TreeModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tree.model.intro")}</p>
      <PullEquations />
      <FrictionEquations />
    </>
  );
}

export function TreeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tree.computed.${key}`);
  const s = (key: string) => t(`experiments.tree.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`L^* = \int_0^H \left(\frac{\alpha}{D}\right)^4 \mathrm{d}L = L_0 + \frac{L_0}{4\beta - 1}\left(1 - \left(\frac{H}{L_0}\right)^{1 - 4\beta}\right), \qquad z_R = 1.67\cdot\frac{128\,\mu\,Q}{\pi\,\alpha^4}\,L^*`}
        reads={c("sum")}
        symbols={[
          { tex: "L^*", meaning: s("Lstar"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "z_R", meaning: s("zR"), unit: "Pa" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("way")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TreeTrick({ tree }: { tree: Tree | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tree.sweet.trick")}</p>
      <p>{t("experiments.tree.sweet.numbers")}</p>
      {tree && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView tree={tree} shown={figures(tree)} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.tree.trick.caption")}</figcaption>
        </figure>
      )}
      <p>{t("experiments.tree.sweet.water")}</p>
    </>
  );
}
