/**
 * The text below the vortices' play: `CouetteModel`, `CouetteComputed`, `CouetteTrick`.
 *
 * Apart from `couette-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `couette-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { MomentumView } from "./couette-views";
import type { Cylinders } from "./simulate/couette";

/** The trick's apparatus: the page's cylinders, 8 and 10 cm across. */
const TRICK_CYLINDERS: Cylinders = { inner_radius_m: 0.04, outer_radius_m: 0.05, height_m: 0.3, viscosity_m2_s: 1e-6 };
/** The outer cylinder's rate over the inner's: still, on Rayleigh's line (η² = 0.64), as fast. */
const TRICK_SHARES = [0, 0.64, 1] as const;

export function CouetteModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.couette.model.${key}`);
  const s = (key: string) => t(`experiments.couette.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v(r) = A\,r + \frac{B}{r}, \qquad A = \frac{\Omega_2 R_2^2 - \Omega_1 R_1^2}{R_2^2 - R_1^2}, \qquad B = \frac{(\Omega_1 - \Omega_2)\,R_1^2 R_2^2}{R_2^2 - R_1^2}`}
        reads={m("profile")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Omega_1, \Omega_2`, meaning: s("Omega12"), unit: "1/s" },
          { tex: "R_1, R_2", meaning: s("R12"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "1/s" },
          { tex: "B", meaning: s("B"), unit: "m²/s" },
        ]}
      />
      <p>{m("reynolds_intro")}</p>
      <Equation
        tex={String.raw`Re_1 = \frac{\Omega_1 R_1\,d}{\nu}, \qquad Re_2 = \frac{\Omega_2 R_2\,d}{\nu}, \qquad d = R_2 - R_1, \qquad \eta = \frac{R_1}{R_2}, \qquad \mu = \frac{\Omega_2}{\Omega_1}`}
        reads={m("reynolds")}
        symbols={[
          { tex: "Re_1, Re_2", meaning: s("Re12") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{m("rayleigh_intro")}</p>
      <Equation
        tex={String.raw`\Phi = \frac{1}{r^3}\,\frac{d\,(r\,v)^2}{dr} = 4A\,\Omega(r) \ge 0 \iff \mu \ge \eta^2 \iff Re_1 \le \frac{Re_2}{\eta}`}
        reads={m("rayleigh")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "1/s²" },
          { tex: String.raw`\Omega(r) = A + B/r^2`, meaning: s("Omega"), unit: "1/s" },
        ]}
      />
      <p>{m("viscosity")}</p>
      <Equation
        tex={String.raw`\left(DD^* - k^2\right)^2 u = 2\,\Omega(x)\,k^2\,\hat v, \qquad \left(DD^* - k^2\right) \hat v = 2A\,u, \qquad u = Du = \hat v = 0 \ \text{at}\ x_1, x_2`}
        reads={m("linear")}
        symbols={[
          { tex: String.raw`u, \hat v`, meaning: s("uv") },
          { tex: "x", meaning: s("x") },
          { tex: "D, D^*", meaning: s("D") },
          { tex: "k", meaning: s("k") },
          { tex: "x_1, x_2", meaning: s("x12") },
        ]}
      />
      <Equation
        tex={String.raw`Re_{1,c}(Re_2) = \min_k Re_1(k), \qquad h = \frac{\pi\,d}{k_c}, \qquad N = \frac{H}{h}`}
        reads={m("onset")}
        symbols={[
          { tex: "Re_{1,c}", meaning: s("Rec") },
          { tex: "k_c", meaning: s("kc") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("thin_intro")}</p>
      <Equation
        tex={String.raw`Ta = -\frac{2A\,\Omega_1 R_2^4}{\nu^2}\,(1 - \eta)^4\,(1 + \mu), \qquad Ta_c \approx 1708`}
        reads={m("thin")}
        symbols={[{ tex: "Ta, Ta_c", meaning: s("Ta") }]}
      />
    </>
  );
}

export function CouetteComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.couette.computed.${key}`);
  const s = (key: string) => t(`experiments.couette.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`y = (u, u', g, g', \hat v, \hat v'), \quad g = \left(DD^* - k^2\right) u, \qquad y' = F(x, y), \qquad \det \begin{pmatrix} u_j & u_j' & \hat v_j \end{pmatrix}_{x_2} = 0`}
        reads={c("shooting")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: "g", meaning: s("g") },
          { tex: "F", meaning: s("F") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CouetteTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.couette.sweet.trick")}</p>
      <p>{t("experiments.couette.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MomentumView cylinders={TRICK_CYLINDERS} shares={TRICK_SHARES} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.couette.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
