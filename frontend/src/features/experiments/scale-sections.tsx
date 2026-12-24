/**
 * The text below the chain falling on a scale's play: `ScaleModel`,
 * `ScaleComputed`, `ScaleTrick`.
 *
 * Apart from `scale-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `scale-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { ScaleRequest } from "@/shared/types/experiments";
import { TrickView } from "./scale-views";
import { chainOf, figures, samples } from "./simulate/scale";

/** The ideal chain: each link's free fall, the push that stops it, the reading. */
function IdealEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.scale.model.${key}`);
  const s = (key: string) => t(`experiments.scale.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`v^2 = 2\,g\,x`}
        reads={m("free")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{\mu\,v\,\Delta t \cdot v}{\Delta t} = \mu\,v^2, \qquad \mu = \frac{M}{L}`}
        reads={m("push")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`W = \mu\,g\,x + \mu\,v^2 = 3\,\mu\,g\,x, \qquad T = \sqrt{2L/g}, \quad W(T) = 3\,M\,g`}
        reads={m("three")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("three_numbers")}</p>
    </>
  );
}

/** A real chain: the curl's pull, the law of motion, the reading, the bound. */
function RealEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.scale.model.${key}`);
  const s = (key: string) => t(`experiments.scale.symbols.${key}`);
  return (
    <>
      <p>{m("real")}</p>
      <Equation
        tex={String.raw`\Gamma = (1 - \gamma)\,\mu\,\dot y^2, \qquad \ddot y = -g + (\gamma - 1)\,\frac{\dot y^2}{y}`}
        reads={m("curl")}
        symbols={[
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "N" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: String.raw`\dot y, \ddot y`, meaning: s("ydot"), unit: "m/s, m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`W = \mu\,(L - y)\,g + \gamma\,\mu\,\dot y^2`}
        reads={m("reading")}
        symbols={[{ tex: "W", meaning: s("W"), unit: "N" }]}
      />
      <p>{m("ball_numbers")}</p>
      <p>{m("ball_reading")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}E}{\mathrm{d}t} = \bigl(\gamma - \tfrac12\bigr)\,\mu\,\dot y^3 \le 0 \ \Rightarrow\ \tfrac12 \le \gamma \le 1`}
        reads={m("bound")}
        symbols={[{ tex: "E", meaning: s("E"), unit: "J" }]}
      />
      <p>{m("bound_numbers")}</p>
    </>
  );
}

export function ScaleModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.scale.model.intro")}</p>
      <IdealEquations />
      <RealEquations />
    </>
  );
}

export function ScaleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.scale.computed.${key}`);
  const s = (key: string) => t(`experiments.scale.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \ddot y = -g - (1 - \gamma)\,\frac{\dot y^2}{y + \ell} \\[1ex] \dot y^2 = \frac{2g}{a + 1}\Bigl(\frac{(L + \ell)^{a+1}}{(y + \ell)^a} - (y + \ell)\Bigr), \quad a = 2\,(1 - \gamma) \\[1ex] W = \mu\,g\,(L - y) + \mu\,\dot y^2 - (1 - \gamma)\,\mu\,\dot y^2\,\frac{y}{y + \ell} \end{gathered}`}
        reads={c("equation")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "a", meaning: s("a") },
        ]}
      />
      <Equation
        tex={String.raw`t(y) = \int_y^L \frac{\mathrm{d}y'}{|\dot y(y')|}`}
        reads={c("time")}
        symbols={[{ tex: "t(y)", meaning: s("t"), unit: "s" }]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ScaleTrick({ request }: { request: ScaleRequest | null }) {
  const { t } = useTranslation();
  const drawn = useMemo(() => {
    if (!request) return null;
    const chain = chainOf(request.chain, request.length_m, request.mass_kg);
    return { shown: figures(chain), course: samples(chain) };
  }, [request]);
  return (
    <>
      <p>{t("experiments.scale.sweet.trick")}</p>
      <p>{t("experiments.scale.sweet.numbers")}</p>
      {drawn && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={drawn.shown} course={drawn.course} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.scale.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
