/**
 * The text below the sounding bars' play: `XylophoneModel`, `XylophoneComputed`, `XylophoneTrick`.
 *
 * Apart from `xylophone-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `xylophone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./xylophone-views";

export function XylophoneModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.xylophone.model.${key}`);
  const s = (key: string) => t(`experiments.xylophone.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2}{\partial x^2}\!\left(E\,I(x)\,\frac{\partial^2 w}{\partial x^2}\right) = \omega^2\,\mu(x)\,w, \qquad w'' = w''' = 0 \ \text{at}\ x = 0, L`}
        reads={m("beam")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "I", meaning: s("I"), unit: "m⁴" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\cosh\lambda_n \cos\lambda_n - 1 = 0, \qquad f_n = \frac{\lambda_n^2}{2\pi L^2}\sqrt{\frac{E I}{\mu}}, \qquad \sqrt{\frac{E I}{\mu}} = t\,\sqrt{\frac{E}{12\,\rho}}`}
        reads={m("tones")}
        symbols={[
          { tex: String.raw`\lambda_n`, meaning: s("lambda") },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("roots")}</p>
      <Equation
        tex={String.raw`L_{\text{octave}} = \frac{L}{\sqrt 2}, \qquad L_s = L\cdot 2^{-s/24}, \qquad f_s = f_1\cdot 2^{s/12}`}
        reads={m("octave")}
        symbols={[
          { tex: String.raw`L_{\text{octave}}`, meaning: s("Loct"), unit: "m" },
          { tex: "s", meaning: s("s") },
          { tex: "L_s", meaning: s("Ls"), unit: "m" },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
        ]}
      />
      <p>{m("nodes")}</p>
      <Equation
        tex={String.raw`h(x) = t\,\bigl(1 - d\,(1 - u^2)\bigr), \qquad u = \frac{2x/L - 1}{c}, \quad |u| < 1`}
        reads={m("cut")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "d", meaning: s("d") },
          { tex: "u", meaning: s("u") },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{m("tuning")}</p>
      <Equation
        tex={String.raw`E_n \propto \varphi_n(\xi_0)^2, \qquad a_n(t) = a_n(0)\,e^{-\delta f_n t}, \qquad \delta = 0.008`}
        reads={m("blow")}
        symbols={[
          { tex: "E_n", meaning: s("En"), unit: "J" },
          { tex: String.raw`\varphi_n`, meaning: s("phi") },
          { tex: String.raw`\xi_0`, meaning: s("xi0") },
          { tex: "a_n", meaning: s("an"), unit: "m" },
          { tex: String.raw`\delta`, meaning: s("delta") },
        ]}
      />
      <p>{m("blow_numbers")}</p>
      <Equation
        tex={String.raw`a = \frac{g\,\sin\alpha}{1 + 2/5}, \qquad t_k = \sqrt{\frac{2 s_k}{a}}, \qquad v_k = \sqrt{\tfrac{10}{7}\,g\,h_k}`}
        reads={m("run")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "t_k", meaning: s("tk"), unit: "s" },
          { tex: "s_k", meaning: s("sk"), unit: "m" },
          { tex: "v_k", meaning: s("v"), unit: "m/s" },
          { tex: "h_k", meaning: s("drop"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function XylophoneComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.xylophone.computed.${key}`);
  const s = (key: string) => t(`experiments.xylophone.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`w(x) = w_0 S_1 + \frac{w_0'}{\beta} S_2 + \frac{M_0}{E I \beta^2} S_3 + \frac{V_0}{E I \beta^3} S_4, \qquad S_{1,3} = \frac{\cosh\beta x \pm \cos\beta x}{2}, \quad S_{2,4} = \frac{\sinh\beta x \pm \sin\beta x}{2}, \qquad \beta^4 = \frac{\omega^2 \mu}{E I}`}
        reads={c("krylov")}
        symbols={[
          { tex: "w_0, w_0'", meaning: s("w0"), unit: "m, 1" },
          { tex: "M_0", meaning: s("M"), unit: "N·m" },
          { tex: "V_0", meaning: s("V"), unit: "N" },
          { tex: String.raw`S_1 \ldots S_4`, meaning: s("S") },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function XylophoneTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.xylophone.sweet.trick")}</p>
      <p>{t("experiments.xylophone.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.xylophone.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
