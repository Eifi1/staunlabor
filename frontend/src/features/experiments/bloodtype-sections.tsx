/**
 * The text below the play of the blood groups: `BloodtypeModel`, `BloodtypeComputed`, `BloodtypeTrick`.
 *
 * Apart from `bloodtype-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bloodtype-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning; all of them are shares or chances, without a unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.bloodtype.symbols.${key}`) });
  return { p: (key: string) => t(`experiments.bloodtype.${key}`), symbol };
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

export function BloodtypeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`P_0 = \frac{n_1}{2}\cdot\frac{n_2}{2}`}
        reads={p("model.child")}
        symbols={[symbol("P_0", "P0"), symbol("n_1", "n1"), symbol("n_2", "n2")]}
      />
      <p>{p("model.cells")}</p>
      <p>{p("model.plasma")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.link_peas")} exhibit="peas" />
    </>
  );
}

export function BloodtypeComputed() {
  const { p, symbol } = useWords();
  const forms = [symbol("p", "p"), symbol("q", "q"), symbol("r", "r")];
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} S_0 &= r^2 \\ S_A &= p^2 + 2pr \\ S_B &= q^2 + 2qr \\ S_{AB} &= 2pq \end{aligned}`}
        reads={p("computed.shares")}
        symbols={[symbol("S_0", "S0"), symbol("S_A", "SA"), symbol("S_B", "SB"), symbol("S_{AB}", "SAB"), ...forms]}
      />
      <Equation
        tex={String.raw`P = \frac{r}{p + 2r}\cdot\frac{r}{q + 2r}`}
        reads={p("computed.unknown")}
        symbols={[symbol("P", "P"), ...forms]}
      />
      <p>{p("computed.counted")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BloodtypeTrick() {
  const { p, symbol } = useWords();
  const groups = [symbol("S_A", "SA"), symbol("S_B", "SB"), symbol("S_{AB}", "SAB")];
  return (
    <>
      <p>{p("sweet.puzzle")}</p>
      <Equation tex={String.raw`S_{AB} = (S_A + S_{AB})\,(S_B + S_{AB})`} reads={p("sweet.two")} symbols={groups} />
      <p>{p("sweet.bernstein")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r &= \sqrt{S_0} \\ p &= \sqrt{S_A + S_0} - r \\ q &= \sqrt{S_B + S_0} - r \end{aligned}`}
        reads={p("sweet.roots")}
        symbols={[
          symbol("p", "p"),
          symbol("q", "q"),
          symbol("r", "r"),
          symbol("S_0", "S0"),
          symbol("S_A", "SA"),
          symbol("S_B", "SB"),
        ]}
      />
      <p>{p("sweet.wartime")}</p>
    </>
  );
}
