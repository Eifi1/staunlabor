/**
 * The text below the play of the boat against the wind: `SailModel`, `SailComputed`, `SailTrick`.
 * The page holds the state and the play, `sail-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./sail-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.sail.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.sail.${key}`), symbol };
}

export function SailModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`W_A = \sqrt{W^2 + V^2 + 2\,W V \cos\gamma}, \qquad \tan\beta = \frac{W \sin\gamma}{W \cos\gamma + V}`}
        reads={p("model.felt")}
        symbols={[
          symbol("W_A", "WA", "m/s"),
          symbol("W", "W", "m/s"),
          symbol("V", "V", "m/s"),
          symbol(String.raw`\gamma`, "gamma", "°"),
          symbol(String.raw`\beta`, "beta", "°"),
        ]}
      />
      <Equation
        tex={String.raw`F_V = L \sin\beta - D \cos\beta, \qquad F_S = L \cos\beta + D \sin\beta`}
        reads={p("model.parts")}
        symbols={[
          symbol("F_V", "FV", "N"),
          symbol("F_S", "FS", "N"),
          symbol("L", "L", "N"),
          symbol("D", "D", "N"),
          symbol(String.raw`\beta`, "beta", "°"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`V_W = V \cos\gamma`}
        reads={p("model.windward")}
        symbols={[symbol("V_W", "VW", "m/s"), symbol("V", "V", "m/s"), symbol(String.raw`\gamma`, "gamma", "°")]}
      />
      <p>{p("model.best")}</p>
      <Equation
        tex={String.raw`\beta = \delta_S + \delta_R, \qquad \tan\delta_S = \frac{D}{L}, \quad \tan\delta_R = \frac{R}{F_S}`}
        reads={p("model.theorem")}
        symbols={[
          symbol(String.raw`\beta`, "beta", "°"),
          symbol(String.raw`\delta_S`, "deltaS", "°"),
          symbol(String.raw`\delta_R`, "deltaR", "°"),
          symbol("D", "D", "N"),
          symbol("L", "L", "N"),
          symbol("R", "R", "N"),
          symbol("F_S", "FS", "N"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{V}{W} = \frac{\sin(\gamma - \beta)}{\sin\beta} \;\Rightarrow\; \gamma^* = 45^\circ + \frac{\beta}{2}`}
        reads={p("model.rule")}
        symbols={[
          symbol("V", "V", "m/s"),
          symbol("W", "W", "m/s"),
          symbol(String.raw`\gamma`, "gamma", "°"),
          symbol(String.raw`\gamma^*`, "gammaBest", "°"),
          symbol(String.raw`\beta`, "beta", "°"),
        ]}
      />
      <p>
        {p("model.wing")} <TextLink href={exhibitEntry("wing").path}>{t("experiments.exhibits.wing.title")}</TextLink>
      </p>
    </>
  );
}

export function SailComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`L = \tfrac12\,\rho\,W_A^2\,S\,c_L(\beta - s), \qquad D = \tfrac12\,\rho\,W_A^2\,\bigl(S\,c_D(\beta - s) + S_T\bigr)`}
        reads={p("computed.sail")}
        symbols={[
          symbol("L", "L", "N"),
          symbol("D", "D", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("W_A", "WA", "m/s"),
          symbol("S", "S", "m²"),
          symbol("S_T", "ST", "m²"),
          symbol("c_L,\\, c_D", "c"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol("s", "s", "°"),
        ]}
      />
      <p>{p("computed.sail_numbers")}</p>
      <Equation
        tex={String.raw`R = q\,S_B\,c_F\left(1.3 + \frac{V^4}{V_R^4}\right) + \frac{F_S^2}{q\,\pi\,T^2}, \qquad q = \tfrac12\,\rho_W V^2, \quad V_R = \sqrt{\frac{g\,l}{2\pi}}`}
        reads={p("computed.water")}
        symbols={[
          symbol("R", "R", "N"),
          symbol("q", "q", "Pa"),
          symbol("S_B", "SB", "m²"),
          symbol("c_F", "cF"),
          symbol("V", "V", "m/s"),
          symbol("V_R", "VR", "m/s"),
          symbol("F_S", "FS", "N"),
          symbol("T", "T", "m"),
          symbol(String.raw`\rho_W`, "rhoW", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("l", "l", "m"),
        ]}
      />
      <Equation
        tex={String.raw`R = \mu\,m\,g`}
        reads={p("computed.ice")}
        symbols={[
          symbol("R", "R", "N"),
          symbol(String.raw`\mu`, "mu"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("computed.balance")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SailTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.zigzag")}</p>
      <p>{p("sweet.ice")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.real")}</p>
    </>
  );
}
