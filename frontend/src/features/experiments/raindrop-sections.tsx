/**
 * The text below the play of how fast rain falls: `RaindropModel`,
 * `RaindropComputed`, `RaindropTrick`.
 *
 * Apart from `raindrop-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `raindrop-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./raindrop-views";
import type { Drop } from "./simulate/raindrop";

/** The weight against Stokes's drag, and the two factors a larger drop's drag carries. */
function DragEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.raindrop.model.${key}`);
  const s = (key: string) => t(`experiments.raindrop.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} F_g = \rho_w\,\frac{\pi d^3}{6}\,g \\[4pt] F_d = 3\pi\,d\,\mu\,V\,C_t\,C_d \end{gathered}`}
        reads={m("forces")}
        symbols={[
          { tex: "F_g", meaning: s("Fg"), unit: "N" },
          { tex: "F_d", meaning: s("Fd"), unit: "N" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\rho_w`, meaning: s("rhow"), unit: "kg/m³" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "C_t", meaning: s("Ct") },
          { tex: "C_d", meaning: s("Cd") },
        ]}
      />
      <Equation
        tex={String.raw`C_t = 1 + 0.16\,Re^{2/3}, \qquad Re = \frac{\rho_a V d}{\mu}`}
        reads={m("stirring")}
        symbols={[
          { tex: "C_t", meaning: s("Ct") },
          { tex: "Re", meaning: s("Re") },
          { tex: String.raw`\rho_a`, meaning: s("rhoa"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} C_d = 1 + a\,(We + b)^c - a\,b^c \\[4pt] We = \frac{\rho_a V^2 d}{\sigma} \end{gathered}`}
        reads={m("flattening")}
        symbols={[
          { tex: "C_d", meaning: s("Cd") },
          { tex: "We", meaning: s("We") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: "a, b, c", meaning: s("abc") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The end speed of the smallest drops, the fall without air and the drop's shape. */
function LimitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.raindrop.model.${key}`);
  const s = (key: string) => t(`experiments.raindrop.symbols.${key}`);
  return (
    <>
      <p>{m("small_intro")}</p>
      <Equation
        tex={String.raw`V_{\text{end}} = \frac{\rho_w\,g\,d^2}{18\,\mu}`}
        reads={m("stokes")}
        symbols={[
          { tex: String.raw`V_{\text{end}}`, meaning: s("Vend"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\rho_w`, meaning: s("rhow"), unit: "kg/m³" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("small_numbers")}</p>
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,h}`}
        reads={m("bare")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("shape_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{d}{2} = \sqrt{\frac{\sigma}{g\,(\rho_w - \rho_a)}}\;f(q) \\[4pt] f(q) = q^{-1/6}\,\sqrt{q^{-2} - 2\,q^{-1/3} + 1} \end{gathered}`}
        reads={m("shape")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\rho_w, \rho_a`, meaning: s("rhos"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("shape_numbers")}</p>
    </>
  );
}

export function RaindropModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.raindrop.model.intro")}</p>
      <DragEquations />
      <LimitEquations />
    </>
  );
}

export function RaindropComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.raindrop.computed.${key}`);
  const s = (key: string) => t(`experiments.raindrop.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}V}{\mathrm{d}t} = g - \frac{18\,\mu\,V}{\rho_w d^2}\,C_t\,C_d \\[4pt] \frac{\mathrm{d}z}{\mathrm{d}t} = V, \qquad V(0) = z(0) = 0 \end{gathered}`}
        reads={c("motion")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: String.raw`\rho_w`, meaning: s("rhow"), unit: "kg/m³" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "C_t, C_d", meaning: s("factors") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RaindropTrick({ drop }: { drop: Drop | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.raindrop.sweet.trick")}</p>
      <p>{t("experiments.raindrop.sweet.numbers")}</p>
      {drop && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView drop={drop} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.raindrop.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.raindrop.sweet.size")}</p>
    </>
  );
}
