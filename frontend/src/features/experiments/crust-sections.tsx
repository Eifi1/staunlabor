/**
 * The text below the play of the brown crust: `CrustModel`, `CrustComputed`, `CrustTrick`.
 *
 * Apart from `crust-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `crust-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PaceView } from "./crust-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.crust.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.crust.${key}`), symbol };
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

export function CrustModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} q &= h\,(T_O - T_S) \\ &\quad + \varepsilon\,\sigma\,(T_O^4 - T_S^4) \end{aligned}`}
        reads={p("model.heat")}
        symbols={[
          symbol("q", "q", "W/m²"),
          symbol("h", "h", "W/(m²·K)"),
          symbol("T_O", "TO", "K"),
          symbol("T_S", "TS", "K"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{ds}{dt} = \frac{q_1 - q_2}{w\,L}`}
        reads={p("model.front")}
        symbols={[
          symbol("s", "s", "m"),
          symbol("t", "t", "s"),
          symbol("q_1", "q1", "W/m²"),
          symbol("q_2", "q2", "W/m²"),
          symbol("w", "w", "kg/m³"),
          symbol("L", "L", "J/kg"),
        ]}
      />
      <p>{p("model.water")}</p>
      <p>{p("model.pot")}</p>
      <p>{p("model.maillard")}</p>
      <p>{p("model.meat")}</p>
      <Linked text={p("model.link_apple")} exhibit="browning" />
      <Linked text={p("model.link_steam")} exhibit="steamburn" />
    </>
  );
}

export function CrustComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.layers")}</p>
      <Equation
        tex={String.raw`\rho\,c\,\frac{\partial T}{\partial t} = \lambda\,\frac{\partial^2 T}{\partial x^2}`}
        reads={p("computed.conduct")}
        symbols={[
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c", "c", "J/(kg·K)"),
          symbol("T", "T", "K"),
          symbol("t", "t", "s"),
          symbol(String.raw`\lambda`, "lambda", "W/(m·K)"),
          symbol("x", "x", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{dB}{dt} = k\,(1 - B)`}
        reads={p("computed.brown")}
        symbols={[symbol("B", "B"), symbol("t", "t", "s"), symbol("k", "k", "1/s")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.fit")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CrustTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <PaceView />
        <figcaption className="text-center text-caption text-muted">{p("pace.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`k = k_0\,e^{-E/(R\,T)}`}
        reads={p("sweet.arrhenius")}
        symbols={[
          symbol("k", "k", "1/s"),
          symbol("k_0", "k0", "1/s"),
          symbol("E", "E", "J/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.dry")}</p>
    </>
  );
}
