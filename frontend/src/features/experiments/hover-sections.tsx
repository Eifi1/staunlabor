/**
 * The text below the air cushion's play: `HoverModel`, `HoverComputed`, `HoverTrick`.
 *
 * Apart from `hover-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hover-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./hover-views";

export function HoverModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hover.model.${key}`);
  const s = (key: string) => t(`experiments.hover.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p = \frac{m\,g}{A} < p_s, \qquad A = \frac{\pi D^2}{4}`}
        reads={m("lift")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "p_s", meaning: s("ps"), unit: "Pa" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("lift_numbers")}</p>
      <p>{m("feed_intro")}</p>
      <Equation
        tex={String.raw`q = \varphi\,C_d\,\sqrt{\frac{2\,(p_s - p)}{\rho}}, \qquad \varphi = \frac{\pi\,d^2}{4\,s^2}`}
        reads={m("feed")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "C_d", meaning: s("Cd") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{m("gap_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} -\frac{dp}{dr} &= \frac{12\,\mu}{h^3}\cdot\frac{q\,r}{2} \\ p(r) &= \frac{\rho\,V^2}{2} + \frac{3\,\mu\,q\,(R^2 - r^2)}{h^3} \end{aligned}`}
        reads={m("profile")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{\rho\,V^2}{2} + \frac{3\,\mu\,q\,R^2}{2\,h^3}, \qquad V = \frac{Q}{\pi D\,h}, \qquad Q = q\,A`}
        reads={m("gap")}
        symbols={[{ tex: "Q", meaning: s("Q"), unit: "m³/s" }]}
      />
      <p>{m("gap_numbers")}</p>
      <p>{m("glide_intro")}</p>
      <Equation
        tex={String.raw`F = \frac{\mu\,A}{h}\,v + \frac{\rho\,c_d\,D\,H}{2}\,v^2`}
        reads={m("drag")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "c_d", meaning: s("cd") },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`d_0 = \frac{v_0^2}{2\,\mu_k\,g}`}
        reads={m("slide")}
        symbols={[
          { tex: "d_0", meaning: s("d0"), unit: "m" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\mu_k`, meaning: s("muk") },
        ]}
      />
      <p>{m("glide_numbers")}</p>
    </>
  );
}

export function HoverComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hover.computed.${key}`);
  const s = (key: string) => t(`experiments.hover.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,\dot v &= -k\,v - c\,v^2, \qquad E = e^{-k t/m} \\ v &= \frac{k\,v_0\,E}{k + c\,v_0\,(1 - E)} \\ x &= \frac{m}{c}\,\ln\!\left(1 + \frac{c\,v_0}{k}\,(1 - E)\right) \end{aligned}`}
        reads={c("ode")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "kg/s" },
          { tex: "c", meaning: s("c"), unit: "kg/m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "E", meaning: s("E") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HoverTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hover.sweet.trick")}</p>
      <p>{t("experiments.hover.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.hover.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
