/**
 * The text below the nerve's play: `NerveModel`, `NerveComputed`, `NerveTrick`.
 *
 * Apart from `nerve-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `nerve-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./nerve-views";
import type { Fibre } from "./simulate/nerve";

/** The membrane, its gates and the temperature. */
function MembraneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nerve.model.${key}`);
  const s = (key: string) => t(`experiments.nerve.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C_M\,\frac{\mathrm{d}u}{\mathrm{d}t} = -\bigl[\bar g_{\mathrm{Na}}\,m^3 h\,(u - E_{\mathrm{Na}}) + \bar g_{\mathrm{K}}\,n^4\,(u - E_{\mathrm{K}}) + \bar g_l\,(u - E_l)\bigr]`}
        reads={m("membrane")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "mV" },
          { tex: "C_M", meaning: s("C"), unit: "µF/cm²" },
          { tex: String.raw`\bar g_{\mathrm{Na}}, \bar g_{\mathrm{K}}, \bar g_l`, meaning: s("g"), unit: "mS/cm²" },
          { tex: String.raw`E_{\mathrm{Na}}, E_{\mathrm{K}}, E_l`, meaning: s("E"), unit: "mV" },
          { tex: "m, h, n", meaning: s("gates") },
          { tex: "t", meaning: s("t"), unit: "ms" },
        ]}
      />
      <p>{m("membrane_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}m}{\mathrm{d}t} = \varphi\,\bigl[\alpha_m(u)\,(1 - m) - \beta_m(u)\,m\bigr], \qquad \varphi = 3^{(T - 6.3\,^\circ\mathrm{C})/10}`}
        reads={m("gates")}
        symbols={[
          { tex: String.raw`\alpha_m, \beta_m`, meaning: s("rates"), unit: "1/ms" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "T", meaning: s("T"), unit: "°C" },
        ]}
      />
      <p>{m("gates_numbers")}</p>
    </>
  );
}

/** The cable, its speed, and the nodes with myelin. */
function FibreEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nerve.model.${key}`);
  const s = (key: string) => t(`experiments.nerve.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{a}{2R_2}\,\frac{\partial^2 u}{\partial x^2} = C_M\,\frac{\partial u}{\partial t} + I_{\mathrm{ion}}`}
        reads={m("cable")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "cm" },
          { tex: "R_2", meaning: s("R2"), unit: "Ω·cm" },
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: String.raw`I_{\mathrm{ion}}`, meaning: s("I"), unit: "µA/cm²" },
        ]}
      />
      <p>{m("cable_numbers")}</p>
      <Equation
        tex={String.raw`\theta = \sqrt{\frac{K\,a}{2R_2\,C_M}} \ \propto\ \sqrt{d}`}
        reads={m("speed")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "m/s" },
          { tex: "K", meaning: s("K"), unit: "1/ms" },
          { tex: "d", meaning: s("d"), unit: "µm" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u_k}{\mathrm{d}t} = \kappa\,(u_{k-1} - 2u_k + u_{k+1}) - \frac{I_{\mathrm{ion},k}}{C_M}, \qquad \kappa = \frac{d}{4R_2\,L\,w\,C_M}, \quad L = 100\,D, \ d = 0.6\,D`}
        reads={m("myelin")}
        symbols={[
          { tex: "u_k", meaning: s("uk"), unit: "mV" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/ms" },
          { tex: "D", meaning: s("D"), unit: "µm" },
          { tex: "L", meaning: s("L"), unit: "µm" },
          { tex: "w", meaning: s("w"), unit: "µm" },
        ]}
      />
      <p>{m("myelin_numbers")}</p>
    </>
  );
}

export function NerveModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.nerve.model.intro")}</p>
      <MembraneEquations />
      <FibreEquations />
    </>
  );
}

export function NerveComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.nerve.computed.${key}`);
  const s = (key: string) => t(`experiments.nerve.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m' = m_\infty + (m - m_\infty)\,e^{-\varphi(\alpha_m + \beta_m)\,\Delta t}, \qquad \Bigl(1 + \Delta t\,\kappa\,s_k + \frac{\Delta t\,G_k}{C_M}\Bigr)\,u_k' - \Delta t\,\kappa\,(u_{k-1}' + u_{k+1}') = u_k + \frac{\Delta t\,J_k}{C_M}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`m_\infty`, meaning: s("m_inf") },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "ms" },
          { tex: "s_k", meaning: s("sk") },
          { tex: "G_k", meaning: s("G"), unit: "mS/cm²" },
          { tex: "J_k", meaning: s("J"), unit: "µA/cm²" },
          { tex: "u_k'", meaning: s("u_new"), unit: "mV" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\theta = \frac{40\,\Delta x}{t_{70} - t_{30}}`}
        reads={c("measure")}
        symbols={[
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "mm" },
          { tex: "t_{30}, t_{70}", meaning: s("t_marks"), unit: "ms" },
        ]}
      />
      <p>{c("threshold")}</p>
      <p>{c("left_out")}</p>
      <p>{c("living")}</p>
    </>
  );
}

export function NerveTrick({ fibre }: { fibre: Fibre | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.nerve.sweet.trick")}</p>
      <p>{t("experiments.nerve.sweet.numbers")}</p>
      {fibre && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView fibre={fibre} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.nerve.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
