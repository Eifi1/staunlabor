/**
 * The text below the play of the blue without a dye: `MorphoModel`, `MorphoComputed`, `MorphoTrick`.
 *
 * Apart from `morpho-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `morpho-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function MorphoModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.morpho.model.${key}`);
  const s = (key: string) => t(`experiments.morpho.symbols.${key}`);
  const light = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" };
  const stack = [
    { tex: "n_1", meaning: s("n1") },
    { tex: "d_1", meaning: s("d1"), unit: "nm" },
    { tex: "n_2", meaning: s("n2") },
    { tex: "d_2", meaning: s("d2"), unit: "nm" },
  ];
  return (
    <>
      <p>{m("scales")}</p>
      <p>{m("step")}</p>
      <Equation tex={String.raw`\lambda = 2\,(n_1 d_1 + n_2 d_2)`} reads={m("condition")} symbols={[light, ...stack]} />
      <p>{m("liquid")}</p>
      <p>{m("oil")}</p>
      <p>{m("brown")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \lambda &= 2 n_1 d_1 \cos\theta_1 \\ &\quad + 2 n_2 d_2 \cos\theta_2 \end{aligned}`}
        reads={m("slant")}
        symbols={[
          light,
          ...stack,
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "°" },
          { tex: String.raw`\theta_2`, meaning: s("theta2"), unit: "°" },
        ]}
      />
      <p>{m("real")}</p>
      <Leads says={m("bubble")} to="bubblecolours" />
      <Leads says={m("noglare")} to="noglare" />
      <Leads says={m("cd")} to="cdrainbow" />
      <Leads says={m("dye")} to="dyecolour" />
    </>
  );
}

export function MorphoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.morpho.computed.${key}`);
  const s = (key: string) => t(`experiments.morpho.symbols.${key}`);
  const wave = { tex: String.raw`\lambda`, meaning: s("wave"), unit: "nm" };
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \begin{pmatrix} A & iB \\ iC & D \end{pmatrix} = S_1 (S_2 S_1)^{N-1} \\ S_j = \begin{pmatrix} \cos\varphi_j & \tfrac{i}{n_j} \sin\varphi_j \\ i n_j \sin\varphi_j & \cos\varphi_j \end{pmatrix} \\ \varphi_j = 2\pi n_j d_j / \lambda \end{gathered}`}
        reads={c("matrix")}
        symbols={[
          { tex: "S_j", meaning: s("S") },
          { tex: "A, B, C, D", meaning: s("ABCD") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\varphi_j`, meaning: s("phi"), unit: "rad" },
          { tex: "n_j", meaning: s("nj") },
          { tex: "d_j", meaning: s("dj"), unit: "nm" },
          wave,
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{n_2^2 (A - D)^2 + (n_2^2 B - C)^2}{n_2^2 (A + D)^2 + (n_2^2 B + C)^2}`}
        reads={c("share")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "A, B, C, D", meaning: s("ABCD") },
          { tex: "n_2", meaning: s("n2") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} M = e^{-4\pi k d/\lambda} \\ k = 2.5\,e^{-\lambda/270\ \text{nm}} \end{gathered}`}
        reads={c("pigment")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: "k", meaning: s("k") },
          { tex: "d", meaning: s("d"), unit: "nm" },
          wave,
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MorphoTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.morpho.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("many")}</p>
      <p>{s("water")}</p>
    </>
  );
}
