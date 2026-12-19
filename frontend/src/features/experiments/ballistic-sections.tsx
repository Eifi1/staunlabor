/**
 * The text below the ballistic pendulum's play: `BallisticModel`, `BallisticComputed`, `BallisticTrick`.
 *
 * Apart from `ballistic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ballistic-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./ballistic-views";
import { box, figures } from "./simulate/ballistic";
import type { BallisticRequest } from "@/shared/types/experiments";

/** The legend's words: `experiments.ballistic.symbols.<key>`. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ballistic.symbols.${key}`);
}

/** The hit: the ball staying in the sand, or bouncing back off the hard face. */
function HitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ballistic.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`m\,v = (m + M)\,V`}
        reads={m("stays")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`V = \frac{(1 + e)\,m\,v}{m + M}, \qquad v' = \frac{(m - e\,M)\,v}{m + M}, \qquad e = \frac{V - v'}{v}`}
        reads={m("bounces")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: "v'", meaning: s("vp"), unit: "m/s" },
        ]}
      />
      <p>{m("hit_numbers")}</p>
    </>
  );
}

/** The swing up, the speed read back from it, and where the ball's energy goes. */
function SwingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ballistic.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\tfrac{1}{2}\,V^2 = g\,h, \qquad h = L\,(1 - \cos\theta_{\max}), \qquad c = 2L\sin\frac{\theta_{\max}}{2}`}
        reads={m("swing")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\theta_{\max}`, meaning: s("theta_max"), unit: "°" },
          { tex: "c", meaning: s("c"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`v = \frac{m + M}{m}\,\sqrt{2gL\,(1 - \cos\theta_{\max})} = \frac{m + M}{m}\,\frac{c}{L}\,\sqrt{gL}`}
        reads={m("back")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "c", meaning: s("c"), unit: "m" },
        ]}
      />
      <p>{m("back_numbers")}</p>
      <Equation
        tex={String.raw`\frac{E_S}{E} = \frac{m}{m + M}, \qquad \frac{E_W}{E} = (1 - e^2)\,\frac{M}{m + M}, \qquad E = \tfrac{1}{2}\,m\,v^2`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "E_S", meaning: s("ES"), unit: "J" },
          { tex: "E_W", meaning: s("EW"), unit: "J" },
        ]}
      />
      <p>{m("energy_numbers")}</p>
    </>
  );
}

/** Robins' iron pendulum: its mass at the point struck, and the speed from his ribbon. */
function RobinsEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ballistic.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("robins_intro")}</p>
      <Equation
        tex={String.raw`M_s = \frac{M\,a\,o}{i^2}, \qquad v = \frac{c}{r}\,\frac{\sqrt{g\,\mu\,J}}{m\,i}, \qquad \mu = M\,a + m\,i, \quad J = M\,a\,o + m\,i^2`}
        reads={m("compound")}
        symbols={[
          { tex: "M_s", meaning: s("Ms"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "o", meaning: s("o"), unit: "m" },
          { tex: "i", meaning: s("i"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg·m" },
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
        ]}
      />
      <Equation
        tex={String.raw`v = 614.58\,g\,c\,\frac{p + b}{b\,i\,r\,n}`}
        reads={m("hutton")}
        symbols={[
          { tex: "v", meaning: s("v_ft"), unit: "ft/s" },
          { tex: "g", meaning: s("g_hutton"), unit: "in" },
          { tex: "c, i, r", meaning: s("cir_hutton"), unit: "in" },
          { tex: "p, b", meaning: s("pb_hutton"), unit: "lb" },
          { tex: "n", meaning: s("n_hutton"), unit: "1/min" },
        ]}
      />
      <p>{m("robins_numbers")}</p>
    </>
  );
}

export function BallisticModel() {
  return (
    <>
      <HitEquations />
      <SwingEquations />
      <RobinsEquations />
    </>
  );
}

export function BallisticComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ballistic.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`J\,\ddot\theta = -\mu\,g\sin\theta, \quad \theta(0) = 0, \quad \dot\theta(0) = \omega \ \Rightarrow\ \theta(t) = 2\,\mathrm{am}\!\left(\frac{\omega t}{2},\ \frac{2\omega_0}{\omega}\right), \quad \omega_0^2 = \frac{\mu\,g}{J}`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "1/s" },
          { tex: String.raw`\mathrm{am}`, meaning: s("am") },
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{4\,K(\kappa^2)}{\omega_0}, \qquad \kappa = \sin\frac{\theta_{\max}}{2} = \frac{\omega}{2\,\omega_0}; \qquad T_{\circlearrowright} = \frac{2\,K(1/\kappa^2)}{\kappa\,\omega_0} \ \ (\kappa > 1)`}
        reads={c("period")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "K", meaning: s("K") },
          { tex: String.raw`T_{\circlearrowright}`, meaning: s("Tturn"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BallisticTrick({ start }: { start: BallisticRequest | null }) {
  const { t } = useTranslation();
  const p = start ? box(start.mass_kg, start.length_m) : null;
  const shot = start ? { ball_kg: start.ball_kg, speed_m_s: start.speed_m_s } : null;
  return (
    <>
      <p>{t("experiments.ballistic.sweet.trick")}</p>
      <p>{t("experiments.ballistic.sweet.numbers")}</p>
      {p && shot && start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView
            stays={figures(p, { ...shot, restitution: 0 })}
            bounces={figures(p, { ...shot, restitution: start.restitution })}
            mv={shot.ball_kg * shot.speed_m_s}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.ballistic.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
