/**
 * The text below the bubbles in thick oil's play: `BubblesModel`, `BubblesComputed`, `BubblesTrick`.
 *
 * Apart from `bubbles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bubbles-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bubbles-views";
import type { Bubbles } from "./simulate/bubbles";

/** The force balance, the clean bubble's speed and the rigid sphere's. */
function SpeedEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bubbles.model.${key}`);
  const s = (key: string) => t(`experiments.bubbles.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`(\rho - \rho_b)\,g\,\tfrac{4}{3}\pi R^3 = k\,\pi\,\mu\,R\,u, \qquad k \in \{4,\,6\}`}
        reads={m("balance")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\rho_b`, meaning: s("rhob"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`u = \frac{2}{3}\,\frac{R^2 g\,(\rho - \rho_b)}{\mu}\,\frac{\mu + \mu_b}{2\mu + 3\mu_b} \approx \frac{g\,R^2}{3\,\nu}`}
        reads={m("hadamard")}
        symbols={[
          { tex: String.raw`\mu_b`, meaning: s("mub"), unit: "Pa·s" },
          { tex: String.raw`\nu = \mu/\rho`, meaning: s("nu"), unit: "m²/s" },
        ]}
      />
      <p>{m("hadamard_numbers")}</p>
      <p>{m("surface")}</p>
      <Equation
        tex={String.raw`u_s = \frac{2}{9}\,\frac{(\rho - \rho_b)\,g\,R^2}{\mu} \approx \frac{2}{3}\,u`}
        reads={m("stokes")}
        symbols={[{ tex: "u_s", meaning: s("us"), unit: "m/s" }]}
      />
      <p>{m("stokes_numbers")}</p>
    </>
  );
}

/** The catch, the merged bubble, equal bubbles; a little inertia. */
function CatchEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bubbles.model.${key}`);
  const s = (key: string) => t(`experiments.bubbles.symbols.${key}`);
  return (
    <>
      <p>{m("catch_intro")}</p>
      <Equation
        tex={String.raw`z_1 = u_1 t,\quad z_2 = u_2\,(t - \Delta t),\quad z_1 - z_2 = \frac{d_1 + d_2}{2} \ \Rightarrow\ t_c = \Delta t + \frac{u_1 \Delta t - (d_1 + d_2)/2}{u_2 - u_1}, \qquad d^3 = d_1^3 + d_2^3`}
        reads={m("catch")}
        symbols={[
          { tex: "z_1, z_2", meaning: s("z"), unit: "m" },
          { tex: "u_1, u_2", meaning: s("u12"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "d_1, d_2", meaning: s("d12"), unit: "m" },
          { tex: "t_c", meaning: s("tc"), unit: "s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("catch_numbers")}</p>
      <p>{m("equal")}</p>
      <p>{m("inertia_intro")}</p>
      <Equation
        tex={String.raw`Re = \frac{u\,d}{\nu},\quad We = \frac{\rho\,u^2 d}{\sigma},\qquad \chi = 1 + \frac{5}{32}\,We,\quad C_D = \frac{16}{Re}\left(1 + \frac{Re}{8} + \frac{We}{12}\right)`}
        reads={m("inertia")}
        symbols={[
          { tex: "Re", meaning: s("Re") },
          { tex: "We", meaning: s("We") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\chi`, meaning: s("chi") },
          { tex: "C_D", meaning: s("CD") },
        ]}
      />
      <p>{m("inertia_numbers")}</p>
    </>
  );
}

export function BubblesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bubbles.model.intro")}</p>
      <SpeedEquations />
      <CatchEquations />
    </>
  );
}

export function BubblesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bubbles.computed.${key}`);
  const s = (key: string) => t(`experiments.bubbles.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u}{\mathrm{d}t} = \frac{u_\infty - u}{\tau},\quad \tau = \frac{(\rho_b + \rho/2)\,V}{k\,\pi\,\mu\,R} \approx \frac{d^2}{24\,\nu} \ \Rightarrow\ u = u_\infty\left(1 - e^{-t/\tau}\right)`}
        reads={c("relax")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: String.raw`u_\infty`, meaning: s("uinf"), unit: "m/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "t", meaning: s("trel"), unit: "s" },
        ]}
      />
      <p>{c("relax_numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BubblesTrick({ bubbles }: { bubbles: Bubbles | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bubbles.sweet.trick")}</p>
      <p>{t("experiments.bubbles.sweet.numbers")}</p>
      {bubbles && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView bubbles={bubbles} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.bubbles.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
