/**
 * The text below the play of when a slope lets go: `AvalancheModel`,
 * `AvalancheComputed`, `AvalancheTrick`.
 *
 * Apart from `avalanche-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `avalanche-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./avalanche-views";
import type { Snowpack } from "./simulate/avalanche";

/** The slab on its layer: before the crack glue and friction, after it friction alone. */
function LayerEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.avalanche.model.${key}`);
  const s = (key: string) => t(`experiments.avalanche.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\tau = \rho\,g\,h\,\sin\psi, \qquad \sigma = \rho\,g\,h\,\cos\psi`}
        reads={m("forces")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\tau < c + \mu\,\sigma`}
        reads={m("glued")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: "c", meaning: s("c"), unit: "Pa" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
        ]}
      />
      <p>{m("glued_numbers")}</p>
      <Equation
        tex={String.raw`\tau > \mu\,\sigma \quad\Longleftrightarrow\quad \tan\psi > \mu`}
        reads={m("cracked")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{m("cracked_numbers")}</p>
    </>
  );
}

/** The slide as a block, the flowing snow's resistance and the speed it ends at. */
function RunEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.avalanche.model.${key}`);
  const s = (key: string) => t(`experiments.avalanche.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a = g\,(\sin\psi - \mu\cos\psi)`}
        reads={m("start")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <Equation
        tex={String.raw`S_f = \mu_f\cos\psi + \frac{v^2}{\xi\,h}`}
        reads={m("flow")}
        symbols={[
          { tex: "S_f", meaning: s("Sf") },
          { tex: String.raw`\mu_f`, meaning: s("muf") },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`v_{\text{end}} = \sqrt{\xi\,h\,(\sin\psi - \mu_f\cos\psi)}`}
        reads={m("end")}
        symbols={[
          { tex: String.raw`v_{\text{end}}`, meaning: s("vend"), unit: "m/s" },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: String.raw`\mu_f`, meaning: s("muf") },
        ]}
      />
      <p>{m("run_numbers")}</p>
    </>
  );
}

export function AvalancheModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.avalanche.model.intro")}</p>
      <LayerEquations />
      <p>{t("experiments.avalanche.model.run_intro")}</p>
      <RunEquations />
    </>
  );
}

export function AvalancheComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.avalanche.computed.${key}`);
  const s = (key: string) => t(`experiments.avalanche.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}v}{\mathrm{d}t} = g\left(\sin\psi - \mu_f\cos\psi - \frac{v^2}{\xi\,h}\right) \\[4pt] \frac{\mathrm{d}s}{\mathrm{d}t} = v \end{gathered}`}
        reads={c("motion")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\psi`, meaning: s("psis"), unit: "°" },
          { tex: String.raw`\mu_f`, meaning: s("muf") },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AvalancheTrick({ snow }: { snow: Snowpack | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.avalanche.sweet.trick")}</p>
      <p>{t("experiments.avalanche.sweet.numbers")}</p>
      {snow && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView snow={snow} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.avalanche.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.avalanche.sweet.steeper")}</p>
      <p>{t("experiments.avalanche.sweet.real")}</p>
    </>
  );
}
