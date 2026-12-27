/**
 * The text below the warm city's play: `WarmcityModel`, `WarmcityComputed`, `WarmcityTrick`.
 *
 * Apart from `warmcity-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `warmcity-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { causes, figures, type Setup } from "./simulate/warmcity";
import { CausesChart } from "./warmcity-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.warmcity.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.warmcity.${key}`), symbol };
}

/** The symbols more than one formula names. */
function useSymbols() {
  const { symbol } = useWords();
  return {
    sees: symbol(String.raw`\psi`, "psi"),
    surface: symbol("T", "T", "°C"),
    above: symbol("T_0", "T0", "°C"),
    passes: symbol("k", "k", "W/(m²·K)"),
    radiates: symbol("r", "r", "W/(m²·K)"),
    ground: symbol(String.raw`\mu`, "mu", "J/(m²·K·√s)"),
    area: symbol("A", "A"),
  };
}

export function WarmcityModel() {
  const { p, symbol } = useWords();
  const { sees, surface, above, passes, radiates, ground, area } = useSymbols();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \psi\,\bigl[(1-a)(1-e)\,S - L\bigr] \\ {} - (k + \psi r)(T - T_0) = B \end{gathered}`}
        reads={p("model.balance")}
        symbols={[
          sees,
          symbol("a", "a"),
          symbol("e", "e"),
          symbol("S", "S", "W/m²"),
          symbol("L", "L", "W/m²"),
          passes,
          radiates,
          surface,
          above,
          symbol("B", "B", "W/m²"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\psi = \frac{1}{A}, \quad A = 1 + \frac{2H}{b}`}
        reads={p("model.sky")}
        symbols={[sees, area, symbol("H", "H", "m"), symbol("b", "b", "m")]}
      />
      <p>{p("model.street")}</p>
      <Equation
        tex={String.raw`T_L = \frac{A\,T + m\,T_0}{A + m}`}
        reads={p("model.air")}
        symbols={[symbol("T_L", "TL", "°C"), area, surface, above, symbol("m", "m")]}
      />
      <p>{p("model.mixing")}</p>
      <Equation
        tex={String.raw`\Delta T = \frac{q}{\mu\,\sqrt{\omega}}`}
        reads={p("model.swing")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("q", "q", "W/m²"),
          ground,
          symbol(String.raw`\omega`, "omega", "1/s"),
        ]}
      />
      <p>{p("model.late")}</p>
    </>
  );
}

export function WarmcityComputed() {
  const { p, symbol } = useWords();
  const { sees, passes, radiates, ground } = useSymbols();
  return (
    <>
      <p>{p("computed.solve")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mu \sum_j K_{ij}\,\vartheta_j \\ {} + (k_i + \psi r)\,\vartheta_i = G_i \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          ground,
          symbol("K_{ij}", "K", "1/√s"),
          symbol(String.raw`\vartheta_i`, "theta", "K"),
          passes,
          sees,
          radiates,
          symbol("G_i", "G", "W/m²"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

function TrickChart({ setup }: { setup: Setup }) {
  const { p } = useWords();
  const [alone, together] = useMemo(() => [causes(setup), figures(setup).midnight_k] as const, [setup]);
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      <CausesChart alone={alone} together={together} />
      <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
    </figure>
  );
}

export function WarmcityTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "cellar" | "coolroof") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && <TrickChart setup={setup} />}
      <p>{p("sweet.together")}</p>
      <p>{p("sweet.day")}</p>
      <p>{p("sweet.green")}</p>
      <p>
        {p("sweet.cellar")} {link("cellar")}
      </p>
      <p>
        {p("sweet.coolroof")} {link("coolroof")}
      </p>
    </>
  );
}
