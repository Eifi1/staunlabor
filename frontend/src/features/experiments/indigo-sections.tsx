/**
 * The text below the play of the trousers that turn blue in the air: `IndigoModel`, `IndigoComputed`, `IndigoTrick`.
 *
 * Apart from `indigo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `indigo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DipsChart } from "./indigo-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.indigo.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.indigo.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function IndigoModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{C_{16}H_{12}N_2O_2} + \mathrm{O_2} \\ \rightarrow \mathrm{C_{16}H_{10}N_2O_2} + \mathrm{H_2O_2} \end{gathered}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{C_{16}H_{12}N_2O_2}`, "leuco"),
          symbol(String.raw`\mathrm{O_2}`, "oxygen"),
          symbol(String.raw`\mathrm{C_{16}H_{10}N_2O_2}`, "indigo"),
          symbol(String.raw`\mathrm{H_2O_2}`, "peroxide"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} t = \frac{c\,R^2}{4\,D\,c_\mathrm{O}} \\ \times \left[X + (1-X)\ln(1-X)\right] \end{gathered}`}
        reads={p("model.front")}
        symbols={[
          symbol("t", "t", "s"),
          symbol("c", "c", "mol/m³"),
          symbol("R", "R", "m"),
          symbol("D", "D", "m²/s"),
          symbol(String.raw`c_\mathrm{O}`, "cO", "mol/m³"),
          symbol("X", "X"),
        ]}
      />
      <p>{p("model.minute")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m_{n+1} = q\,m_n + p\,c_g\,f \\ q = e^{-t_d/\tau} \end{gathered}`}
        reads={p("model.dips")}
        symbols={[
          symbol("m_n", "mn", "g/kg"),
          symbol("q", "q"),
          symbol("p", "p", "L/kg"),
          symbol("c_g", "cg", "g/L"),
          symbol("f", "f"),
          symbol("t_d", "td", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`\frac{K}{S} = \frac{(1-r)^2}{2\,r}`}
        reads={p("model.colour")}
        symbols={[symbol(String.raw`\frac{K}{S}`, "KS"), symbol("r", "r")]}
      />
      <p>{p("model.green")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="dyecolour" />, <ExhibitLink to="handwarmer" />
      </p>
    </>
  );
}

export function IndigoComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}m}{\mathrm{d}t} = -\frac{m}{\tau}`}
        reads={p("computed.loss")}
        symbols={[symbol("m", "m", "g/kg"), symbol("t", "tin", "s"), symbol(String.raw`\tau`, "tau", "s")]}
      />
      <p>{p("computed.bands")}</p>
      <Equation
        tex={String.raw`w = \frac{\sqrt{k^2 - (R-a)^2}}{R}`}
        reads={p("computed.bare")}
        symbols={[symbol("w", "w"), symbol("k", "k", "µm"), symbol("R", "R", "µm"), symbol("a", "a", "µm")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function IndigoTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.air")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <DipsChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.long")}</p>
      <p>{p("sweet.ring")}</p>
    </>
  );
}
