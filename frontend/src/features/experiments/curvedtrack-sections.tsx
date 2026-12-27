/**
 * The text below the bent track's play: `CurvedtrackModel`, `CurvedtrackComputed`, `CurvedtrackTrick`.
 *
 * Apart from `curvedtrack-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `curvedtrack-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TwinView } from "./curvedtrack-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.curvedtrack.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.curvedtrack.${key}`), symbol };
}

export function CurvedtrackModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = q\,v\,B, \qquad p = q\,B\,r`}
        reads={p("model.bend")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("q", "q", "C"),
          symbol("v", "v", "m/s"),
          symbol("B", "B", "T"),
          symbol("p", "p", "kg·m/s"),
          symbol("r", "r", "m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\frac{n}{n_0} = \frac{1}{\beta^2} = 1 + \Bigl(\frac{m\,c}{p}\Bigr)^{2}`}
        reads={p("model.drops")}
        symbols={[
          symbol("n", "n", "1/cm"),
          symbol("n_0", "n0", "1/cm"),
          symbol(String.raw`\beta`, "beta"),
          symbol("m", "m", "MeV/c²"),
          symbol("c", "c", "m/s"),
          symbol("p", "p", "MeV/c"),
        ]}
      />
      <p>{p("model.mass")}</p>
      <Equation
        tex={String.raw`E = (E_0 + E_c)\,e^{-x/X_0} - E_c`}
        reads={p("model.lead")}
        symbols={[
          symbol("E", "E", "MeV"),
          symbol("E_0", "E0", "MeV"),
          symbol("E_c", "Ec", "MeV"),
          symbol("x", "x", "cm"),
          symbol("X_0", "X0", "cm"),
        ]}
      />
      <p>{p("model.heavy")}</p>
    </>
  );
}

export function CurvedtrackComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\frac{d\varphi}{ds} = \frac{q\,B}{p}, \qquad \frac{dT}{ds} = -S(T)`}
        reads={p("computed.steps")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("s", "s", "cm"),
          symbol("q", "q", "C"),
          symbol("B", "B", "T"),
          symbol("p", "p", "kg·m/s"),
          symbol("T", "T", "MeV"),
          symbol("S", "S", "MeV/cm"),
        ]}
      />
      <p>{p("computed.bethe_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S = \rho\,K\,\frac{Z}{A}\,\frac{1}{\beta^2}\,(L - \beta^2) \\ L = \frac12 \ln\frac{2\,m_e c^2 \beta^2\gamma^2\,W}{I^2} \end{gathered}`}
        reads={p("computed.bethe")}
        symbols={[
          symbol("S", "S", "MeV/cm"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol("K", "K", "MeV·cm²/mol"),
          symbol("Z/A", "ZA", "mol/g"),
          symbol(String.raw`\beta`, "beta"),
          symbol("L", "L"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("m_e c^2", "me", "MeV"),
          symbol("W", "W", "MeV"),
          symbol("I", "I", "MeV"),
        ]}
      />
      <p>{p("computed.tested")}</p>
      <p>{p("computed.real")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CurvedtrackTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "cloud" | "beam" | "cyclotron") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TwinView />
        <figcaption className="text-center text-caption text-muted">{p("twin.caption")}</figcaption>
      </figure>
      <p>{p("sweet.lead")}</p>
      <p>{p("sweet.anderson")}</p>
      <p>
        {p("sweet.link")} {link("cloud")} · {link("beam")} · {link("cyclotron")}
      </p>
    </>
  );
}
