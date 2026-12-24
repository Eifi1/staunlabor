/**
 * The text below the rubber band's play: `RubberModel`, `RubberComputed`, `RubberTrick`.
 *
 * Apart from `rubber-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rubber-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./rubber-views";

/** The pull, the rest length, Thomson's formula and the pull's slope in the temperature. */
function PullEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rubber.model.${key}`);
  const s = (key: string) => t(`experiments.rubber.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = \frac{n\,k\,T}{\ell(T)}\left(\lambda - \frac{1}{\lambda^2}\right), \qquad \lambda = \frac{L}{\ell(T)}`}
        reads={m("pull")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "n\\,k", meaning: s("nk"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`\ell(T)`, meaning: s("ell"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{m("pull_numbers")}</p>
      <Equation
        tex={String.raw`\ell(T) = \ell_r\,\bigl(1 + \beta\,(T - T_r)\bigr)^{1/3}`}
        reads={m("rest")}
        symbols={[
          { tex: String.raw`\ell_r`, meaning: s("ell_r"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/K" },
          { tex: "T_r", meaning: s("Tr"), unit: "K" },
        ]}
      />
      <p>{m("rest_numbers")}</p>
      <Equation
        tex={String.raw`\mathrm{d}T = \frac{T}{m\,c}\left(\frac{\partial F}{\partial T}\right)_{\!L}\mathrm{d}L`}
        reads={m("thomson")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
          { tex: String.raw`\left(\partial F/\partial T\right)_L`, meaning: s("dFdT"), unit: "N/K" },
        ]}
      />
      <p>{m("thomson_numbers")}</p>
      <Equation
        tex={String.raw`\left(\frac{\partial F}{\partial T}\right)_{\!L} = \frac{n\,k}{\ell}\left[\lambda - \frac{1}{\lambda^2} - a\,T\left(2\lambda + \frac{1}{\lambda^2}\right)\right] = 0 \ \Leftrightarrow\ \lambda^3 = \frac{1 + a\,T}{1 - 2a\,T}`}
        reads={m("inversion")}
        symbols={[{ tex: "a", meaning: s("a"), unit: "1/K" }]}
      />
      <p>{m("inversion_numbers")}</p>
    </>
  );
}

/** The chains alone, Newton's cooling and the weight under the lamp. */
function MoreEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rubber.model.${key}`);
  const s = (key: string) => t(`experiments.rubber.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ln\frac{T_1}{T_0} = \frac{s}{c\,T_r}\cdot\frac{\lambda^2 + 2/\lambda - 3}{2}, \qquad s = \frac{G_r}{\rho}`}
        reads={m("chains")}
        symbols={[
          { tex: "T_0, T_1", meaning: s("T01"), unit: "K" },
          { tex: "s", meaning: s("s"), unit: "J/kg" },
          { tex: "G_r", meaning: s("Gr"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("chains_numbers")}</p>
      <Equation
        tex={String.raw`T = T_a + (T_1 - T_a)\,e^{-t/\tau}, \qquad \tau = \frac{m\,c}{h\,A}, \quad A \propto \sqrt{\lambda}`}
        reads={m("newton")}
        symbols={[
          { tex: "T_a", meaning: s("Ta"), unit: "K" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{m("newton_numbers")}</p>
      <Equation
        tex={String.raw`\frac{n\,k\,T}{\ell(T)}\left(\lambda - \frac{1}{\lambda^2}\right) = M\,g, \qquad \Delta L_{\mathrm{steel}} = \alpha\,\ell_r\,\Delta T`}
        reads={m("weight")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/K" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
        ]}
      />
      <p>{m("weight_numbers")}</p>
    </>
  );
}

export function RubberModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rubber.model.intro")}</p>
      <p>{t("experiments.rubber.model.rubber")}</p>
      <PullEquations />
      <MoreEquations />
    </>
  );
}

export function RubberComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rubber.computed.${key}`);
  const s = (key: string) => t(`experiments.rubber.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}T}{\mathrm{d}\lambda} = \frac{B}{1 - B\,\lambda\,a}, \quad B = \frac{s\,T}{c\,T_r}\left[\lambda - \frac{1}{\lambda^2} - a\,T\left(2\lambda + \frac{1}{\lambda^2}\right)\right]`}
        reads={c("ode")}
        symbols={[{ tex: "B", meaning: s("B"), unit: "K" }]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RubberTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.rubber.sweet.trick")}</p>
      <p>{t("experiments.rubber.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.rubber.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
