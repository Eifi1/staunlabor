/**
 * The text below the electric eel's play: `ElectriceelModel`, `ElectriceelComputed`, `ElectriceelTrick`.
 *
 * Apart from `electriceel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `electriceel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CellView } from "./electriceel-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.electriceel.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.electriceel.${key}`), symbol };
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

export function ElectriceelModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`U_0 = n\,e, \quad R_i = r\,\frac{n}{m}`}
        reads={p("model.stack")}
        symbols={[
          symbol("U_0", "U0", "V"),
          symbol("n", "n"),
          symbol("e", "e", "V"),
          symbol("R_i", "Ri", "Ω"),
          symbol("r", "r", "Ω"),
          symbol("m", "m"),
        ]}
      />
      <p>{p("model.stack_numbers")}</p>
      <p>{p("model.counted")}</p>
      <Equation
        tex={String.raw`I = \frac{U_0}{R_i + R_a}, \quad U = R_a\,I`}
        reads={p("model.circuit")}
        symbols={[symbol("I", "I", "A"), symbol("R_a", "Ra", "Ω"), symbol("U", "U", "V")]}
      />
      <p>{p("model.circuit_numbers")}</p>
      <Equation tex={String.raw`P = R_a\,I^2`} reads={p("model.power")} symbols={[symbol("P", "P", "W")]} />
      <p>{p("model.power_numbers")}</p>
      <p>{p("model.ray")}</p>
      <Linked text={p("model.voltaic")} exhibit="voltaic" />
    </>
  );
}

export function ElectriceelComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.water_intro")}</p>
      <Equation
        tex={String.raw`R_w = 400\ \Omega \cdot \frac{100\ \text{µS/cm}}{\kappa}`}
        reads={p("computed.water")}
        symbols={[symbol("R_w", "Rw", "Ω"), symbol(String.raw`\kappa`, "kappa", "µS/cm")]}
      />
      <Equation
        tex={String.raw`R_a = R_w + \frac{R_o\,R_z}{R_o + R_z}`}
        reads={p("computed.leap")}
        symbols={[symbol("R_a", "Ra", "Ω"), symbol("R_o", "Ro", "Ω"), symbol("R_z", "Rz", "Ω")]}
      />
      <p>{p("computed.leap_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} n_{\text{best}} &= \sqrt{\frac{N\,R_a}{r}} \\ P_{\text{max}} &= \frac{N\,e^2}{4\,r} \end{aligned}`}
        reads={p("computed.best")}
        symbols={[
          symbol(String.raw`n_{\text{best}}`, "nbest"),
          symbol("N", "N"),
          symbol(String.raw`P_{\text{max}}`, "Pmax", "W"),
          symbol("e", "e", "V"),
          symbol("r", "r", "Ω"),
        ]}
      />
      <p>{p("computed.best_numbers")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ElectriceelTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.cell")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CellView />
        <figcaption className="text-center text-caption text-muted">{p("cell.caption")}</figcaption>
      </figure>
      <p>{p("sweet.row")}</p>
      <p>{p("sweet.itself")}</p>
      <Linked text={p("sweet.nerve")} exhibit="nerve" />
    </>
  );
}
