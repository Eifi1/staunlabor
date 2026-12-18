/**
 * The text below the tuning fork's play: `TuningForkModel`, `TuningForkComputed`, `TuningForkTrick`.
 *
 * Apart from `tuningfork-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `tuningfork-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import {
  DENSITY_KG_M3,
  HARD_S,
  LENGTH_M,
  START_AT,
  START_DISTANCE_M,
  START_TURN_DEG,
  THICKNESS_M,
  YOUNGS_PA,
  type Fork,
} from "./simulate/tuningfork";
import { TrickView } from "./tuningfork-views";

export function TuningForkModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tuningfork.model.${key}`);
  const s = (key: string) => t(`experiments.tuningfork.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E I\,\frac{\partial^4 w}{\partial x^4} + \mu\,\frac{\partial^2 w}{\partial t^2} = 0, \qquad w(0) = w'(0) = 0, \qquad w''(L) = w'''(L) = 0`}
        reads={m("beam")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "I", meaning: s("I"), unit: "m⁴" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\cosh(\beta_n L)\,\cos(\beta_n L) + 1 = 0, \qquad f_n = \frac{(\beta_n L)^2}{2\pi L^2}\sqrt{\frac{E I}{\mu}}, \qquad \sqrt{\frac{E I}{\mu}} = b\,\sqrt{\frac{E}{12\,\rho}}`}
        reads={m("tones")}
        symbols={[
          { tex: String.raw`\beta_n L`, meaning: s("betaL") },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("roots")}</p>
      <Equation
        tex={String.raw`\varphi_n(\xi) = \cosh\beta_n\xi - \cos\beta_n\xi - \sigma_n\,(\sinh\beta_n\xi - \sin\beta_n\xi), \qquad \sigma_n = \frac{\cosh\beta_n + \cos\beta_n}{\sinh\beta_n + \sin\beta_n}, \qquad \xi = \frac{x}{L}`}
        reads={m("shape")}
        symbols={[
          { tex: String.raw`\varphi_n`, meaning: s("phi") },
          { tex: String.raw`\xi`, meaning: s("xi") },
          { tex: String.raw`\sigma_n`, meaning: s("sigma") },
        ]}
      />
      <p>{m("nodes")}</p>
      <p>{m("strike_intro")}</p>
      <Equation
        tex={String.raw`E_n \propto \bigl(\varphi_n(\xi_0)\,S(f_n)\bigr)^2, \qquad S(f) = \left|\frac{\cos(\pi f T)}{1 - (2 f T)^2}\right|`}
        reads={m("strike")}
        symbols={[
          { tex: "E_n", meaning: s("En"), unit: "J" },
          { tex: String.raw`\xi_0`, meaning: s("xi0") },
          { tex: "S", meaning: s("S") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("decay_intro")}</p>
      <Equation
        tex={String.raw`a_n(t) = a_n(0)\,e^{-t/\tau_n}, \qquad \tau_n = \frac{2Q}{\omega_n} = \frac{Q}{\pi f_n}, \qquad Q = 1000`}
        reads={m("decay")}
        symbols={[
          { tex: "a_n", meaning: s("an"), unit: "m" },
          { tex: String.raw`\tau_n`, meaning: s("tau"), unit: "s" },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\omega_n`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <p>{m("field_intro")}</p>
      <Equation
        tex={String.raw`p(r,\theta) = \frac{\mathcal{A}}{r}\left[(1 - 3\cos^2\theta)\left(\frac{i k}{r} - \frac{1}{r^2} + \frac{k^2}{3}\right) - \frac{k^2}{3}\right], \qquad k = \frac{2\pi f}{c}`}
        reads={m("field")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\mathcal{A}`, meaning: s("Aq"), unit: "Pa·m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "i", meaning: s("i") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("limits")}</p>
      <Equation
        tex={String.raw`\cos^2\theta^* = \frac{1 - u^*}{3}, \qquad u^* = \frac{g\,h}{g^2 + (k r)^2}, \qquad g = \frac{(k r)^2}{3} - 1, \quad h = \frac{(k r)^2}{3}`}
        reads={m("quiet")}
        symbols={[
          { tex: String.raw`\theta^*`, meaning: s("thetaq"), unit: "°" },
          { tex: "u^*", meaning: s("uq") },
          { tex: "g, h", meaning: s("gh") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function TuningForkComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tuningfork.computed.${key}`);
  const s = (key: string) => t(`experiments.tuningfork.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`w(x, t) = \sum_n q_n(t)\,\varphi_n\!\left(\frac{x}{L}\right), \qquad \ddot q_n + \frac{\omega_n}{Q}\,\dot q_n + \omega_n^2\,q_n = \frac{\varphi_n(\xi_0)}{\mu L}\,F(t)`}
        reads={c("modal")}
        symbols={[
          { tex: "q_n", meaning: s("q"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's fork: the page's start, struck hard at the tip, heard close by along the tines. */
const TRICK_FORK: Fork = {
  length_m: LENGTH_M,
  thickness_m: THICKNESS_M,
  youngs_pa: YOUNGS_PA,
  density_kg_m3: DENSITY_KG_M3,
};

export function TuningForkTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tuningfork.sweet.trick")}</p>
      <p>{t("experiments.tuningfork.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView
          fork={TRICK_FORK}
          strike={{ at: START_AT, contact_s: HARD_S }}
          ear={{ distance_m: START_DISTANCE_M, turn_deg: START_TURN_DEG }}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tuningfork.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
