/**
 * The text below the play of the cooler's page: `CoolingfinsModel`, `CoolingfinsComputed`, `CoolingfinsTrick`.
 *
 * Apart from `coolingfins-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `coolingfins-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

const DELTA_T = String.raw`\Delta T`;
const LAMBDA_AIR = String.raw`\lambda_L`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.coolingfins.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.coolingfins.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function CoolingfinsModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta T = \frac{P}{h\,(\eta\,A_R + A_G)}`}
        reads={p("model.warming")}
        symbols={[
          symbol(DELTA_T, "dT", "K"),
          symbol("P", "P", "W"),
          symbol("h", "h", "W/(m²·K)"),
          symbol(String.raw`\eta`, "eta"),
          symbol("A_R", "AR", "m²"),
          symbol("A_G", "AG", "m²"),
        ]}
      />
      <p>{p("model.surface")}</p>
      <p>{p("model.choke")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \eta = \frac{\tanh(m H)}{m H} \\ m = \sqrt{\frac{2h}{\lambda\,t}\left(1 + \frac{t}{L}\right)} \end{gathered}`}
        reads={p("model.fin")}
        symbols={[
          symbol(String.raw`\eta`, "eta"),
          symbol("m", "m", "1/m"),
          symbol("H", "H", "m"),
          symbol("h", "h", "W/(m²·K)"),
          symbol(String.raw`\lambda`, "lambda", "W/(m·K)"),
          symbol("t", "t", "m"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("model.thin")}</p>
    </>
  );
}

export function CoolingfinsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} h = \frac{\lambda_L}{b}\left(N_1^{-3} + N_2^{-3}\right)^{-1/3} \\ N_1 = \frac{R\,\mathrm{Pr}}{2} \\ N_2 = 0.664\,\sqrt{R}\;\mathrm{Pr}^{1/3}\sqrt{1 + \frac{3.65}{\sqrt{R}}} \\ R = \frac{v\,b^2}{\nu\,L} \end{gathered}`}
        reads={p("computed.nusselt")}
        symbols={[
          symbol("h", "h", "W/(m²·K)"),
          symbol("N_1", "N1"),
          symbol("N_2", "N2"),
          symbol("R", "R"),
          symbol(String.raw`\mathrm{Pr}`, "Pr"),
          symbol("v", "v", "m/s"),
          symbol("b", "b", "m"),
          symbol("L", "L", "m"),
          symbol(LAMBDA_AIR, "lambdaL", "W/(m·K)"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
        ]}
      />
      <p>{p("computed.fan")}</p>
      <Equation
        tex={String.raw`p_V(Q) = \frac{\varrho\,v^2}{2}\left(f\,\frac{A_W}{F} + K\right)`}
        reads={p("computed.pressure")}
        symbols={[
          symbol("p_V", "pV", "Pa"),
          symbol("Q", "Q", "m³/s"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("v", "v", "m/s"),
          symbol("f", "f"),
          symbol("A_W", "AW", "m²"),
          symbol("F", "F", "m²"),
          symbol("K", "K"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CoolingfinsTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.steady")}</p>
      <p>{p("sweet.hob")}</p>
      <Linked text={p("sweet.link_pipe")} exhibit="heatpipe" />
      <Linked text={p("sweet.link_lung")} exhibit="lung" />
    </>
  );
}
