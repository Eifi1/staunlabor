/**
 * The text below the antibodies' play: `AntibodyModel`, `AntibodyComputed`, `AntibodyTrick`.
 *
 * Apart from `antibody-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `antibody-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ChanceChart } from "./antibody-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.antibody.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.antibody.${key}`), symbol };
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

/** The gene's pieces, the chance that a key fits, and that none does. */
function KeyEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.pieces_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} K &= V D J\,(V_\kappa J_\kappa + V_\lambda J_\lambda)\\ &= 51 \cdot 25 \cdot 6\,(40 \cdot 5 + 31 \cdot 4)\\ &= 2\,478\,600 \end{aligned}`}
        reads={p("model.pieces")}
        symbols={[
          symbol("K", "pairs"),
          symbol(String.raw`V,\ D,\ J`, "heavy"),
          symbol(String.raw`V_\kappa,\ J_\kappa`, "kappa"),
          symbol(String.raw`V_\lambda,\ J_\lambda`, "lambda"),
        ]}
      />
      <p>{p("model.joints")}</p>
      <Equation
        tex={String.raw`p = \frac{1}{10^{c}}`}
        reads={p("model.chance")}
        symbols={[symbol("p", "chance"), symbol("c", "cuts")]}
      />
      <Equation
        tex={String.raw`P_0 = (1 - p)^{n} \approx e^{-p\,n}`}
        reads={p("model.none")}
        symbols={[symbol("P_0", "none"), symbol("n", "cells"), symbol("p", "chance")]}
      />
      <p>{p("model.none_numbers")}</p>
    </>
  );
}

export function AntibodyModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <KeyEquations />
      <Linked text={p("model.copies_intro")} exhibit="resistance" />
      <Equation
        tex={String.raw`N(t) = N_0 \cdot 2^{\,t/T}`}
        reads={p("model.copies")}
        symbols={[symbol("N", "clone"), symbol("N_0", "start"), symbol("t", "time", "h"), symbol("T", "division", "h")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t_M &= T \log_2 \frac{M}{N_0}\\ \Delta t &= T \log_2 k \end{aligned}`}
        reads={p("model.days")}
        symbols={[
          symbol("t_M", "until", "h"),
          symbol("M", "enough"),
          symbol(String.raw`\Delta t`, "saved", "h"),
          symbol("k", "memory"),
          symbol("T", "division", "h"),
          symbol("N_0", "start"),
        ]}
      />
      <p>{p("model.days_numbers")}</p>
      <p>{p("model.better")}</p>
    </>
  );
}

export function AntibodyComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.draws")}</p>
      <Equation
        tex={String.raw`n_q = \left\lceil \frac{\ln(1 - q)}{\ln(1 - p)} \right\rceil`}
        reads={p("computed.enough")}
        symbols={[symbol("n_q", "cells_for"), symbol("q", "wanted"), symbol("p", "chance")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AntibodyTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ChanceChart />
        <figcaption className="text-center text-caption text-muted">{p("chance.caption")}</figcaption>
      </figure>
      <Linked text={p("sweet.lock")} exhibit="lock" />
    </>
  );
}
