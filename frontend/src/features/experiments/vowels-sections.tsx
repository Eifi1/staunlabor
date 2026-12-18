/**
 * The text below the talking tubes' play: `VowelsModel`, `VowelsComputed`,
 * `VowelsTrick`.
 *
 * Apart from `vowels-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `vowels-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TEMPERATURE_C, formantsHz, nomogram, preset, speedOfSoundMS } from "./simulate/vowels";
import { NomogramView } from "./vowels-views";

export function VowelsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vowels.model.${key}`);
  const s = (key: string) => t(`experiments.vowels.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`c = 331.3\ \tfrac{\text{m}}{\text{s}}\cdot\sqrt{1 + \frac{\theta}{273.15\ ^\circ\text{C}}}`}
        reads={m("air")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
      <p>{m("closed_intro")}</p>
      <Equation
        tex={String.raw`f_n = (2n - 1)\,\frac{c}{4L}, \qquad n = 1, 2, 3, \dots`}
        reads={m("closed")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("sections_intro")}</p>
      <Equation
        tex={String.raw`\begin{pmatrix} p_i \\ U_i \end{pmatrix} = \begin{pmatrix} \cos kl & j\,\frac{\rho c}{A_i}\sin kl \\ j\,\frac{A_i}{\rho c}\sin kl & \cos kl \end{pmatrix} \begin{pmatrix} p_{i+1} \\ U_{i+1} \end{pmatrix}, \qquad k = \frac{2\pi f}{c}, \quad l = \frac{L}{N}`}
        reads={m("sections")}
        symbols={[
          { tex: "p_i", meaning: s("p"), unit: "Pa" },
          { tex: "U_i", meaning: s("U"), unit: "m³/s" },
          { tex: "A_i", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "N", meaning: s("N") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("ends_intro")}</p>
      <Equation
        tex={String.raw`\mathbf{M} = \mathbf{M}_1 \mathbf{M}_2 \cdots \mathbf{M}_N, \qquad p_N = j\,\frac{\omega\rho\,\delta}{A_N}\,U_N, \quad \delta = 0.6133\,r_N, \qquad \frac{U_g}{U_N} = D(f) = M_{21}\,Z + M_{22}, \quad D(F_n) = 0`}
        reads={m("ends")}
        symbols={[
          { tex: String.raw`\mathbf{M}`, meaning: s("M") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: "r_N", meaning: s("rN"), unit: "m" },
          { tex: "U_g", meaning: s("Ug"), unit: "m³/s" },
          { tex: "Z", meaning: s("Z"), unit: "Pa·s/m³" },
          { tex: "F_n", meaning: s("Fn"), unit: "Hz" },
        ]}
      />
      <p>{m("tubes")}</p>
      <p>{m("chart")}</p>
      <p>{m("sound_intro")}</p>
      <Equation
        tex={String.raw`P(f) = S(f)\,T(f)\,R(f), \qquad S = \frac{1}{1 + (2f/B_G)^2}, \qquad |T| = \prod_n \frac{|s_n|^2}{|(s + s_n)(s + s_n^*)|}, \quad s_n = \pi B_n + j\,2\pi F_n, \qquad R \propto f`}
        reads={m("sound")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "S", meaning: s("S") },
          { tex: "T", meaning: s("T") },
          { tex: "R", meaning: s("R") },
          { tex: "B_G", meaning: s("BG"), unit: "Hz" },
          { tex: "B_n", meaning: s("Bn"), unit: "Hz" },
          { tex: "s", meaning: s("s"), unit: "1/s" },
        ]}
      />
    </>
  );
}

export function VowelsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vowels.computed.${key}`);
  const s = (key: string) => t(`experiments.vowels.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2 p}{\partial t^2} = c^2\,\frac{\partial^2 p}{\partial x^2}, \qquad U(0) = 0, \qquad p(L) = Z\,U(L) \quad\Rightarrow\quad p(x, t) = P(x)\cos(2\pi F_n t)`}
        reads={c("eigen")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "P(x)", meaning: s("Px"), unit: "Pa" },
        ]}
      />
      <p>{c("scan")}</p>
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VowelsTrick() {
  const { t } = useTranslation();
  const rows = useMemo(() => nomogram(), []);
  const straight = useMemo(() => formantsHz(preset("straight", "a"), speedOfSoundMS(TEMPERATURE_C), true), []);
  return (
    <>
      <p>{t("experiments.vowels.sweet.trick")}</p>
      <p>{t("experiments.vowels.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <NomogramView rows={rows} straight={straight} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.vowels.nomogram.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.vowels.sweet.perception")}</p>
    </>
  );
}
