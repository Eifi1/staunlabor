/**
 * The text below the ball in the loop's play: `LoopModel`, `LoopComputed`, `LoopTrick`.
 *
 * Apart from `loop-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `loop-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./loop-views";
import type { Loop } from "./simulate/loop";

/** The top, the spin, the rails and the least start. */
function LeastEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.loop.model.${key}`);
  const s = (key: string) => t(`experiments.loop.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`v^2 \ge g\,\rho, \qquad \rho = R - r_c`}
        reads={m("top")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r_c", meaning: s("rc"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`m g h = \tfrac12 m v^2 + \tfrac12 I \omega^2, \quad I = k\,m\,r^2,\ \ \omega = \frac{v}{r_c} \ \Rightarrow\ g h = \tfrac12 (1 + \kappa)\,v^2, \quad \kappa = k\,\frac{r^2}{r_c^2}`}
        reads={m("spin")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
        ]}
      />
      <p>{m("spin_numbers")}</p>
      <Equation
        tex={String.raw`r_c = \sqrt{r^2 - (w/2)^2}`}
        reads={m("rails")}
        symbols={[{ tex: "w", meaning: s("w"), unit: "m" }]}
      />
      <p>{m("rails_numbers")}</p>
      <Equation
        tex={String.raw`g\,(h_{\min} - 2\rho) = \tfrac12 (1 + \kappa)\,g\,\rho \ \Rightarrow\ h_{\min} = \rho\,\frac{5 + \kappa}{2}`}
        reads={m("least")}
        symbols={[{ tex: String.raw`h_{\min}`, meaning: s("hmin"), unit: "m" }]}
      />
      <p>{m("least_numbers")}</p>
    </>
  );
}

/** The push round the circle, falling off, and the roller coaster's loop. */
function PushEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.loop.model.${key}`);
  const s = (key: string) => t(`experiments.loop.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{N}{m g} = \frac{2\,(h - \rho\,(1 - \cos\varphi))}{(1 + \kappa)\,\rho} + \cos\varphi`}
        reads={m("push")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("push_numbers")}</p>
      <Equation
        tex={String.raw`\cos\varphi_a = -\frac{2\,(h - \rho)}{(3 + \kappa)\,\rho}, \qquad v_a^2 = -g\,\rho\cos\varphi_a, \qquad \tau = \frac{4\,v_a \sin\varphi_a}{g}`}
        reads={m("leave")}
        symbols={[
          { tex: String.raw`\varphi_a`, meaning: s("phia"), unit: "°" },
          { tex: "v_a", meaning: s("va"), unit: "m/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("leave_numbers")}</p>
      <p>{m("coaster_intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\theta}{\mathrm{d}s} = \frac{1}{r_k} = \frac{h_0}{r_0\,h_t}`}
        reads={m("coaster")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "r_k", meaning: s("rk"), unit: "m" },
          { tex: "h_t", meaning: s("ht"), unit: "m" },
          { tex: "r_0, h_0", meaning: s("top0"), unit: "m" },
        ]}
      />
    </>
  );
}

export function LoopModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.loop.model.intro")}</p>
      <LeastEquations />
      <PushEquations />
    </>
  );
}

export function LoopComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.loop.computed.${key}`);
  const s = (key: string) => t(`experiments.loop.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`(1 + \kappa)\,\ddot s = -g \sin\theta(s), \qquad \frac{N}{m} = \dot s^{\,2}\,c(s) + g \cos\theta(s)`}
        reads={c("motion")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "c", meaning: s("c"), unit: "1/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LoopTrick({ loop }: { loop: Loop | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.loop.sweet.trick")}</p>
      <p>{t("experiments.loop.sweet.numbers")}</p>
      {loop && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView loop={loop} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.loop.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
