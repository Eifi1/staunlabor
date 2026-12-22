/**
 * The text below the ring the water holds' play: `TensionModel`, `TensionComputed`, `TensionTrick`.
 *
 * Apart from `tension-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tension-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./tension-views";
import type { TensionFigures } from "./simulate/tension";

/** The thin-ring rule, the capillary length and the straight edge. */
function EdgeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tension.model.${key}`);
  const s = (key: string) => t(`experiments.tension.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = w + 2\pi\,(r_i + r_a)\,\gamma \approx w + 4\pi R\,\gamma`}
        reads={m("thin")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "w", meaning: s("w"), unit: "N" },
          { tex: "r_i, r_a", meaning: s("ria"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
        ]}
      />
      <p>{m("thin_numbers")}</p>
      <Equation
        tex={String.raw`a = \sqrt{\frac{\gamma}{\rho\,g}}`}
        reads={m("capillary")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("capillary_numbers")}</p>
      <Equation
        tex={String.raw`\cos\theta = 1 - \frac{z^2}{2a^2}, \qquad F_1 = \gamma\sin\theta = \gamma\,\frac{z}{a}\sqrt{1 - \frac{z^2}{4a^2}}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "F_1", meaning: s("F1"), unit: "N/m" },
        ]}
      />
      <p>{m("edge_numbers")}</p>
    </>
  );
}

/** The surface round the axis, the pull as the weight held, the correction and water's tension. */
function RingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tension.model.${key}`);
  const s = (key: string) => t(`experiments.tension.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{z}{a^2} = \frac{\mathrm{d}\psi}{\mathrm{d}s} + \frac{\sin\psi}{x}`}
        reads={m("laplace")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
        ]}
      />
      <p>{m("laplace_numbers")}</p>
      <Equation
        tex={String.raw`F - w = \rho\,g\,V, \qquad V = \pi \oint x^2\,\mathrm{d}z`}
        reads={m("weight")}
        symbols={[{ tex: "V", meaning: s("V"), unit: "m³" }]}
      />
      <p>{m("weight_numbers")}</p>
      <Equation
        tex={String.raw`f = \frac{4\pi R\,\gamma}{F_{\max} - w}, \qquad (f - 0.7250)^2 = \frac{4 \cdot 0.0009075}{\pi^2 R^2}\,\frac{P}{D} + 0.04534 - 1.679\,\frac{r}{R}`}
        reads={m("factor")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: String.raw`F_{\max}`, meaning: s("Fmax"), unit: "N" },
          { tex: "P", meaning: s("P"), unit: "dyn/cm" },
          { tex: "R, r", meaning: s("Rr"), unit: "cm" },
          { tex: "D", meaning: s("D"), unit: "g/cm³" },
        ]}
      />
      <p>{m("factor_numbers")}</p>
      <Equation
        tex={String.raw`\gamma_w = B\,\tau^{\mu}\,(1 + b\,\tau), \qquad \tau = 1 - \frac{T}{T_c}`}
        reads={m("iapws")}
        symbols={[
          { tex: String.raw`\gamma_w`, meaning: s("gamma_w"), unit: "mN/m" },
          { tex: "B, b, \\mu", meaning: s("Bbmu") },
          { tex: "T, T_c", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("iapws_numbers")}</p>
    </>
  );
}

export function TensionModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tension.model.intro")}</p>
      <EdgeEquations />
      <p>{t("experiments.tension.model.ring_intro")}</p>
      <RingEquations />
    </>
  );
}

export function TensionComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tension.computed.${key}`);
  const s = (key: string) => t(`experiments.tension.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}}{\mathrm{d}s}\begin{pmatrix} x \\ z \\ \psi \\ J \end{pmatrix} = \begin{pmatrix} \cos\psi \\ \sin\psi \\ z/a^2 - \sin\psi/x \\ x^2 \sin\psi \end{pmatrix}`}
        reads={c("ode")}
        symbols={[{ tex: "J", meaning: s("J"), unit: "m³" }]}
      />
      <Equation
        tex={String.raw`z'' + \frac{z'}{x} - \frac{z}{a^2} = 0 \ \Rightarrow\ z = A\,K_0(x/a) \ \text{(outside)}, \quad z = A\,I_0(x/a) \ \text{(inside)}`}
        reads={c("far")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: "K_0, I_0", meaning: s("K0I0") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TensionTrick({
  curve,
  figures,
}: {
  curve: [number, number, number][] | null;
  figures: TensionFigures | null;
}) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tension.sweet.trick")}</p>
      <p>{t("experiments.tension.sweet.numbers")}</p>
      {curve && figures && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView curve={curve} figures={figures} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tension.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
