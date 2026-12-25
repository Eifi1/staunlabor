/**
 * The text below the climbing wine's play: `WineglassModel`, `WineglassComputed`, `WineglassTrick`. The page
 * (`wineglass-page.tsx`) holds the state and the play, `wineglass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence that ends in another exhibit's name, a link to it. */
function LinkLine({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function WineglassModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.wineglass.model.${key}`);
  const s = (key: string) => t(`experiments.wineglass.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\bar v = \frac{\tau\,h}{2\mu} - \frac{G\,h^2}{3\mu}\\ G = \rho\,g\,\sin\alpha\end{gathered}`}
        reads={m("film")}
        symbols={[
          { tex: String.raw`\bar v`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "G", meaning: s("G"), unit: "N/m³" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\tau = \frac{S}{h\,\bar v}\\ S = \frac{F}{\rho}\Big[\gamma_w\,(1-w) + \gamma_T\,\frac{L}{c}\Big]\end{gathered}`}
        reads={m("pull")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "N/s" },
          { tex: "F", meaning: s("F"), unit: "kg/(m²·s)" },
          { tex: String.raw`\gamma_w`, meaning: s("gw"), unit: "N/m" },
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\gamma_T`, meaning: s("gT"), unit: "N/(m·K)" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{m("best")}</p>
      <p>{m("cooling")}</p>
      <Equation
        tex={String.raw`T = \frac{A}{h\,\bar v}, \qquad \lambda = 9.02\,R`}
        reads={m("tears")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("ridge")}</p>
      <LinkLine text={m("link_tension")} to="tension" />
      <LinkLine text={m("link_still")} to="still" />
    </>
  );
}

export function WineglassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wineglass.computed.${key}`);
  const s = (key: string) => t(`experiments.wineglass.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered}\bar v^2 + V\,\bar v = \frac{S}{2\mu}, \quad V = \frac{G\,h^2}{3\mu}\\ \bar v = \sqrt{\frac{V^2}{4} + \frac{S}{2\mu}} - \frac{V}{2}\end{gathered}`}
        reads={c("speed")}
        symbols={[{ tex: "V", meaning: s("V"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`F = \frac{D}{\ell}\,\frac{x\,a\,p\,M}{R_g\,T_0}`}
        reads={c("leaves")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "m²/s" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "x", meaning: s("x") },
          { tex: "a", meaning: s("a") },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: "R_g", meaning: s("Rg"), unit: "J/(mol·K)" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
        ]}
      />
      <p>{c("table")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WineglassTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.wineglass.sweet.trick")}</p>
      <p>{t("experiments.wineglass.sweet.lid")}</p>
    </>
  );
}
