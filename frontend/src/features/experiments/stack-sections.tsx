/**
 * The text below the floating ring magnets' play: `StackModel`, `StackComputed`, `StackTrick`.
 *
 * Apart from `stack-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `stack-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { StackRequest } from "@/shared/types/experiments";
import { figures } from "./simulate/stack";
import { TrickView } from "./stack-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The words of the symbols the equations share. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.stack.symbols.${key}`);
}

/** A ring's magnetisation, moment and mass. */
function RingEquation() {
  const { t } = useTranslation();
  const s = useSymbols();
  return (
    <Equation
      tex={String.raw`M = \frac{B_r}{\mu_0}, \qquad V = \frac{\pi}{4}\,(D^2 - d^2)\,t, \qquad m = M\,V, \qquad m_R = \rho\,V`}
      reads={t("experiments.stack.model.ring")}
      symbols={[
        { tex: "M", meaning: s("M"), unit: "A/m" },
        { tex: "B_r", meaning: s("Br"), unit: "T" },
        { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
        { tex: "D, d", meaning: s("Dd"), unit: "m" },
        { tex: "t", meaning: s("t"), unit: "m" },
        { tex: "V", meaning: s("V"), unit: "m³" },
        { tex: "m", meaning: s("m"), unit: "A·m²" },
        { tex: "m_R", meaning: s("mR"), unit: "kg" },
        { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
      ]}
    />
  );
}

/** The force between two rings as their walls' sheets of current. */
function ForceEquation() {
  const { t } = useTranslation();
  const s = useSymbols();
  return (
    <Equation
      tex={String.raw`F(h) = \mu_0 M^2 \sum_{a,\,b} \varepsilon_a \varepsilon_b\, a\, b \int_0^{\pi} \cos\varphi\, \bigl[P(h) - 2P(h + t) + P(h + 2t)\bigr]\, d\varphi, \qquad P(s) = \ln\bigl(s + \sqrt{s^2 + c}\bigr), \qquad c = a^2 + b^2 - 2ab\cos\varphi`}
      reads={t("experiments.stack.model.force")}
      symbols={[
        { tex: "F", meaning: s("F"), unit: "N" },
        { tex: "h", meaning: s("h"), unit: "m" },
        { tex: "a, b", meaning: s("ab"), unit: "m" },
        { tex: String.raw`\varepsilon_a, \varepsilon_b`, meaning: s("eps") },
        { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        { tex: "s, c", meaning: s("sc"), unit: "m, m²" },
      ]}
    />
  );
}

/** Two point dipoles, and the stack's balances. */
function DipoleAndBalance() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stack.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("dipole_intro")}</p>
      <Equation
        tex={String.raw`F_D(h) = \frac{3\mu_0\, m^2}{2\pi\, x^4}, \qquad x = h + t`}
        reads={m("dipole")}
        symbols={[
          { tex: "F_D", meaning: s("FD"), unit: "N" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("balance_intro")}</p>
      <Equation
        tex={String.raw`\sum_{i \le c < j} (-1)^{j - i + 1}\, F(h_{ij}) = (N - 1 - c)\, m_R\, g + P, \qquad c = 0, \dots, N - 2`}
        reads={m("balance")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "i, j, c", meaning: s("ijc") },
          { tex: "h_{ij}", meaning: s("hij"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "P", meaning: s("P"), unit: "N" },
        ]}
      />
    </>
  );
}

export function StackModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stack.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <RingEquation />
      <p>{m("force_intro")}</p>
      <ForceEquation />
      <DipoleAndBalance />
      <p>{m("stack")}</p>
      <p>{m("more")}</p>
      <p>{m("neodymium")}</p>
      <p>{m("push")}</p>
      <p>{m("scale")}</p>
    </>
  );
}

export function StackComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.stack.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`U(h) = \sum_{i < j} (-1)^{j - i}\, W(h_{ij}) + \sum_c L_c\, h_c, \qquad L_c = (N - 1 - c)\, m_R\, g + P, \qquad F = -\frac{dW}{dh}`}
        reads={c("energy")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "J" },
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "L_c", meaning: s("L"), unit: "N" },
          { tex: "h_c", meaning: s("hc"), unit: "m" },
        ]}
      />
      <p>{c("newton_intro")}</p>
      <Equation
        tex={String.raw`H\, \Delta h = -\nabla U, \qquad H_{cl} = \frac{\partial^2 U}{\partial h_c\, \partial h_l}, \qquad h \leftarrow h + \lambda\, \Delta h, \quad \lambda = 1, \tfrac{1}{2}, \tfrac{1}{4}, \dots`}
        reads={c("newton")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "N/m" },
          { tex: String.raw`\Delta h`, meaning: s("dh"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{c("quadrature")}</p>
      <p>{c("cost")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StackTrick() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stack as StackRequest | undefined;
  const shown = useMemo(() => (start ? figures(start, start) : null), [start]);
  return (
    <>
      <p>{t("experiments.stack.sweet.trick")}</p>
      <p>{t("experiments.stack.sweet.numbers")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView ring={start} shown={shown} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.stack.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
