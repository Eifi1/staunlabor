/**
 * The text below the catalyst's play: `CatalystModel`, `CatalystComputed`, `CatalystTrick`.
 *
 * Apart from `catalyst-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `catalyst-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HillView } from "./catalyst-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.catalyst.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.catalyst.${key}`), symbol };
}

/** The two reactions, and how fast the coated wall is. */
function WallEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} 2\,\mathrm{CO} + \mathrm{O_2} &\to 2\,\mathrm{CO_2} \\ 2\,\mathrm{CO} + 2\,\mathrm{NO} &\to 2\,\mathrm{CO_2} + \mathrm{N_2} \end{aligned}`}
        reads={p("model.reactions")}
        symbols={[
          symbol(String.raw`\mathrm{CO}`, "CO"),
          symbol(String.raw`\mathrm{O_2}`, "O2"),
          symbol(String.raw`\mathrm{NO}`, "NO"),
          symbol(String.raw`\mathrm{CO_2}`, "CO2"),
          symbol(String.raw`\mathrm{N_2}`, "N2"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} k = k_0 \, \exp\!\left[-\frac{E}{R}\left(\frac{1}{T} - \frac{1}{T_0}\right)\right] \\ k_0 = \ln 2 \cdot 30\ \mathrm{s^{-1}} \end{gathered}`}
        reads={p("model.arrhenius")}
        symbols={[
          symbol("k", "k", "1/s"),
          symbol("k_0", "k0", "1/s"),
          symbol("E", "E", "J/mol"),
          symbol("R", "R", "J/(mol K)"),
          symbol("T", "T", "K"),
          symbol("T_0", "T0", "K"),
        ]}
      />
    </>
  );
}

export function CatalystModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <WallEquations />
      <Equation
        tex={String.raw`X = a\left(1 - e^{-k\,t}\right)`}
        reads={p("model.conversion")}
        symbols={[symbol("X", "X"), symbol("a", "a"), symbol("k", "k", "1/s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.steep")}</p>
      <p>{p("model.window")}</p>
      <p>{p("model.surface")}</p>
      <p>
        {p("model.enzyme")}{" "}
        <TextLink href={exhibitEntry("enzyme").path}>{t("experiments.exhibits.enzyme.title")}</TextLink>
      </p>
      <p>
        {p("model.engine")}{" "}
        <TextLink href={exhibitEntry("engine").path}>{t("experiments.exhibits.engine.title")}</TextLink>
      </p>
    </>
  );
}

export function CatalystComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} k_\mathrm{G} = {} & 10^{14.6}\, \exp\!\left(-\frac{E_\mathrm{G}}{R\,T}\right) \\ & \cdot [\mathrm{H_2O}]^{1/2}\, [\mathrm{O_2}]^{1/4} \end{aligned}`}
        reads={p("computed.bare")}
        symbols={[
          symbol(String.raw`k_\mathrm{G}`, "kG", "1/s"),
          symbol(String.raw`E_\mathrm{G}`, "EG", "J/mol"),
          symbol("R", "R", "J/(mol K)"),
          symbol("T", "T", "K"),
          symbol(String.raw`[\mathrm{H_2O}]`, "water", "mol/cm³"),
          symbol(String.raw`[\mathrm{O_2}]`, "oxygen", "mol/cm³"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} a_\mathrm{CO} &= \frac{r}{r + 0.39\,(1 - \lambda)} && (\lambda < 1) \\ a_\mathrm{NO} &= \frac{h^2}{h^2 + (\lambda - 1)^2} && (\lambda > 1) \end{aligned}`}
        reads={p("computed.shares")}
        symbols={[
          symbol(String.raw`a_\mathrm{CO}`, "aCO"),
          symbol(String.raw`a_\mathrm{NO}`, "aNO"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol("r", "r"),
          symbol("h", "h"),
        ]}
      />
      <p>{p("computed.fitted")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CatalystTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.hill")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HillView />
        <figcaption className="text-center text-caption text-muted">{p("hill.caption")}</figcaption>
      </figure>
      <p>{p("sweet.stays")}</p>
      <p>{p("sweet.pair")}</p>
    </>
  );
}
