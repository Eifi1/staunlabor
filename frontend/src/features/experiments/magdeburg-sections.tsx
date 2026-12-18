/**
 * The text below the Magdeburg hemispheres' play: `MagdeburgModel`, `MagdeburgComputed`, `MagdeburgTrick`.
 *
 * Apart from `magdeburg-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `magdeburg-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./magdeburg-views";
import { figures, type Hemispheres } from "./simulate/magdeburg";

/** The force on the shell and the horses it takes. */
function ForceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.magdeburg.model.${key}`);
  const s = (key: string) => t(`experiments.magdeburg.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = \int (p_0 - p)\cos\theta\,\mathrm{d}A = (p_0 - p)\,\pi r^2`}
        reads={m("force")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The pump, stroke by stroke and in closed form. */
function PumpEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.magdeburg.model.${key}`);
  const s = (key: string) => t(`experiments.magdeburg.symbols.${key}`);
  return (
    <>
      <p>{m("pump_intro")}</p>
      <Equation
        tex={String.raw`p_{n+1}\,(V + v + d) = p_n\,V + p_0\,d`}
        reads={m("stroke")}
        symbols={[
          { tex: "p_n", meaning: s("pn"), unit: "Pa" },
          { tex: "V", meaning: s("V"), unit: "L" },
          { tex: "v", meaning: s("v"), unit: "L" },
          { tex: "d", meaning: s("d"), unit: "L" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`p_n = p^* + (p_0 - p^*)\,q^n, \qquad q = \frac{V}{V + v + d}, \qquad p^* = p_0\,\frac{d}{v + d}`}
        reads={m("closed")}
        symbols={[
          { tex: "p^*", meaning: s("pstar"), unit: "Pa" },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{m("pump_numbers")}</p>
    </>
  );
}

/** The air outside, the horses and a sudden stroke's chill. */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.magdeburg.model.${key}`);
  const s = (key: string) => t(`experiments.magdeburg.symbols.${key}`);
  return (
    <>
      <p>{m("air_intro")}</p>
      <Equation
        tex={String.raw`p_0(H) = P_b\left(\frac{T_b}{T_b + L\,H}\right)^{g_0 M/(R^* L)}, \quad P_b = 101\,325\ \text{Pa},\ T_b = 288.15\ \text{K},\ L = -6.5\ \text{K/km}`}
        reads={m("air")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "P_b", meaning: s("Pb"), unit: "Pa" },
          { tex: "T_b", meaning: s("Tb"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "K/m" },
          { tex: "g_0", meaning: s("g0"), unit: "m/s²" },
          { tex: "M", meaning: s("M"), unit: "kg/kmol" },
          { tex: "R^*", meaning: s("R"), unit: "J/(kmol·K)" },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <p>{m("horses_intro")}</p>
      <Equation
        tex={String.raw`S = N\,F_H, \quad F_H = 180\ \text{lbf} = 800.7\ \text{N}, \qquad N_{\min} = \left\lfloor \frac{F}{F_H} \right\rfloor + 1`}
        reads={m("horses")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "N" },
          { tex: "N", meaning: s("N") },
          { tex: "F_H", meaning: s("FH"), unit: "N" },
          { tex: String.raw`N_{\min}`, meaning: s("Nmin") },
        ]}
      />
      <p>{m("heat_intro")}</p>
      <Equation
        tex={String.raw`T' = T\left(\frac{V + d}{V + d + v}\right)^{\gamma - 1}, \qquad \gamma = \frac{7}{5}`}
        reads={m("chill")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T'", meaning: s("Tp"), unit: "K" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
    </>
  );
}

export function MagdeburgModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.magdeburg.model.intro")}</p>
      <ForceEquations />
      <PumpEquations />
      <AirEquations />
    </>
  );
}

export function MagdeburgComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.magdeburg.computed.${key}`);
  const s = (key: string) => t(`experiments.magdeburg.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`p_{n+1} - p^* = q\,(p_n - p^*) \ \Rightarrow\ p_n - p^* = (p_0 - p^*)\,q^n, \qquad n_{1/10} = \left\lceil \frac{\ln\!\big((p_0/10 - p^*)/(p_0 - p^*)\big)}{\ln q} \right\rceil`}
        reads={c("recursion")}
        symbols={[
          { tex: "p_n", meaning: s("pn"), unit: "Pa" },
          { tex: "p^*", meaning: s("pstar"), unit: "Pa" },
          { tex: "q", meaning: s("q") },
          { tex: "n_{1/10}", meaning: s("ntenth") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MagdeburgTrick({ ball }: { ball: Hemispheres | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.magdeburg.sweet.trick")}</p>
      <p>{t("experiments.magdeburg.sweet.numbers")}</p>
      {ball && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={figures(ball, 0, 0)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.magdeburg.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
