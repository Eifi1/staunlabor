/**
 * The text below the bungee jump's play: `BungeeModel`, `BungeeComputed`, `BungeeTrick`.
 *
 * Apart from `bungee-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bungee-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { FallView, TrickView } from "./bungee-views";
import type { Jump } from "./simulate/bungee";

/** The rope's cords, the fall while it is slack and its speed at the rope's end. */
function FallEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bungee.model.${key}`);
  const s = (key: string) => t(`experiments.bungee.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`k = \frac{n\,kL}{L}, \qquad m = n\,L\,\lambda`}
        reads={m("cords")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "n", meaning: s("n") },
          { tex: "kL", meaning: s("kL"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "kg/m" },
        ]}
      />
      <p>{m("cords_numbers")}</p>
      <Equation
        tex={String.raw`a = g + \frac{\tfrac12\,\mu\,v^2}{\mu\,(L - y) + 2L}, \qquad \mu = \frac{m}{M}`}
        reads={m("fall")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} v^2 = g\,y\,\frac{4L + \mu\,(2L - y)}{2L + \mu\,(L - y)} \\[1ex] a(L) = g\,\Bigl(1 + \frac{\mu\,(4 + \mu)}{8}\Bigr) \end{gathered}`}
        reads={m("speed")}
        symbols={[{ tex: "a(L)", meaning: s("aL"), unit: "m/s²" }]}
      />
      <p>{m("speed_numbers")}</p>
    </>
  );
}

/** The lowest point from the energy, the pull there, and where the jumper comes to hang. */
function StretchEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bungee.model.${key}`);
  const s = (key: string) => t(`experiments.bungee.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\tfrac12\,k\,x^2 = M\,g\,\Bigl(L\,\bigl(1 + \tfrac{\mu}{4}\bigr) + x\Bigr)`}
        reads={m("energy")}
        symbols={[{ tex: "x", meaning: s("x"), unit: "m" }]}
      />
      <p>{m("energy_numbers")}</p>
      <Equation
        tex={String.raw`T = k\,x, \qquad \frac{T}{M\,g} = \frac{2\,\bigl(L\,(1 + \mu/4) + x\bigr)}{x}`}
        reads={m("pull")}
        symbols={[{ tex: "T", meaning: s("T"), unit: "N" }]}
      />
      <p>{m("pull_numbers")}</p>
      <Equation
        tex={String.raw`x_h = \frac{M\,g}{k}, \qquad T_p = 2\pi\,\sqrt{\frac{M}{k}}`}
        reads={m("hang")}
        symbols={[
          { tex: "x_h", meaning: s("xh"), unit: "m" },
          { tex: "T_p", meaning: s("Tp"), unit: "s" },
        ]}
      />
      <p>{m("hang_numbers")}</p>
    </>
  );
}

export function BungeeModel({ jump }: { jump: Jump | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bungee.model.intro")}</p>
      <FallEquations />
      {jump && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FallView jump={jump} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.bungee.fall.caption")}
          </figcaption>
        </figure>
      )}
      <StretchEquations />
    </>
  );
}

export function BungeeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bungee.computed.${key}`);
  const s = (key: string) => t(`experiments.bungee.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \ddot y = \begin{cases} g + \dfrac{\tfrac12\,\mu\,\dot y^2}{\mu\,(L - y) + 2L}, & t < t_L \\[1ex] g - T/M, & t \ge t_L \end{cases} \\[1ex] T = \begin{cases} \max\bigl(0,\ k\,(y - L) + c\,\min(\dot y,\,0)\bigr), & y > L \\ 0, & y \le L \end{cases} \\[1ex] c = 2\,\zeta\,\sqrt{k\,M} \end{gathered}`}
        reads={c("equation")}
        symbols={[
          { tex: String.raw`\dot y, \ddot y`, meaning: s("ydot"), unit: "m/s, m/s²" },
          { tex: "t_L", meaning: s("tL"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "c", meaning: s("c"), unit: "N·s/m" },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BungeeTrick({ jump }: { jump: Jump | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bungee.sweet.trick")}</p>
      <p>{t("experiments.bungee.sweet.numbers")}</p>
      {jump && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView jump={jump} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.bungee.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
