/**
 * The text below the play of uranium's chain: `DecaychainModel`, `DecaychainComputed`, `DecaychainTrick`.
 *
 * Apart from `decaychain-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `decaychain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { GramView } from "./decaychain-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.decaychain.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.decaychain.${key}`), symbol };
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

export function DecaychainModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.kinds")}</p>
      <Equation
        tex={String.raw`\begin{gathered} 238 - 8\cdot 4 = 206 \\ 92 - 8\cdot 2 + 6 = 82 \end{gathered}`}
        reads={p("model.sum")}
        symbols={[symbol(String.raw`238,\ 206`, "nucleons"), symbol(String.raw`92,\ 82`, "protons")]}
      />
      <Linked text={p("model.chance")} exhibit="decay" />
      <Equation
        tex={String.raw`A_i = \lambda_i N_i, \quad \lambda_i = \frac{\ln 2}{T_i}`}
        reads={p("model.activity")}
        symbols={[
          symbol("A_i", "A", "1/s"),
          symbol("N_i", "N"),
          symbol(String.raw`\lambda_i`, "lambda", "1/s"),
          symbol("T_i", "T", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}N_i}{\mathrm{d}t} = \lambda_{i-1}N_{i-1} - \lambda_i N_i`}
        reads={p("model.change")}
        symbols={[
          symbol("N_i", "N"),
          symbol("N_{i-1}", "before"),
          symbol(String.raw`\lambda_i`, "lambda", "1/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.uranium")}</p>
      <p>{p("model.radium")}</p>
      <Linked text={p("model.gas")} exhibit="radon" />
    </>
  );
}

export function DecaychainComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`P(2t) = P(t)\,P(t)`}
        reads={p("computed.doubling")}
        symbols={[symbol("P(t)", "P"), symbol("t", "t", "s")]}
      />
      <p>{p("computed.digits")}</p>
      <p>{p("computed.data")}</p>
      <p>{p("computed.natural")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DecaychainTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.fills")}</p>
      <Equation
        tex={String.raw`\lambda_i N_i = \lambda_1 N_1 \;\Rightarrow\; \frac{N_i}{N_1} = \frac{T_i}{T_1}`}
        reads={p("sweet.balance")}
        symbols={[
          symbol(String.raw`N_i,\ N_1`, "pair_N"),
          symbol(String.raw`\lambda_i,\ \lambda_1`, "pair_lambda", "1/s"),
          symbol(String.raw`T_i,\ T_1`, "pair_T", "s"),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GramView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.few")}</p>
      <p>{p("sweet.radium")}</p>
      <Linked text={p("sweet.clock")} exhibit="zircon" />
    </>
  );
}
