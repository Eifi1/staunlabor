/**
 * The text below the play of one gram of antimatter: `AntimatterModel`, `AntimatterComputed`, `AntimatterTrick`.
 *
 * Apart from `antimatter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `antimatter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.antimatter.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.antimatter.${key}`), symbol };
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

export function AntimatterModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`E = 2\,m c^2`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E", "J"), symbol("m", "m", "kg"), symbol("c", "c", "m/s")]}
      />
      <p>{p("model.gram")}</p>
      <Equation
        tex={String.raw`E_\gamma = m_e c^2`}
        reads={p("model.photon")}
        symbols={[symbol(String.raw`E_\gamma`, "Eg", "MeV"), symbol("m_e", "me", "MeV/c²"), symbol("c", "c", "m/s")]}
      />
      <p>{p("model.atoms")}</p>
      <Linked text={p("model.link_scan")} exhibit="positron" />
      <Linked text={p("model.link_pair")} exhibit="pairmaking" />
    </>
  );
}

export function AntimatterComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`E_\nu = \frac{n_\pm}{n_\pm + n_0}\,k\,E`}
        reads={p("computed.neutrinos")}
        symbols={[
          symbol(String.raw`E_\nu`, "En", "J"),
          symbol(String.raw`n_\pm`, "nc"),
          symbol("n_0", "n0"),
          symbol("k", "k"),
          symbol("E", "E", "J"),
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{\eta\,(E - E_\nu)}{P}`}
        reads={p("computed.time")}
        symbols={[
          symbol("t", "t", "s"),
          symbol(String.raw`\eta`, "eta"),
          symbol("E", "E", "J"),
          symbol(String.raw`E_\nu`, "En", "J"),
          symbol("P", "P", "W"),
        ]}
      />
      <p>{p("computed.city")}</p>
      <p>{p("computed.sure")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AntimatterTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.store")}</p>
      <Equation
        tex={String.raw`E_\text{in} \ge 2\,m c^2 = E`}
        reads={p("sweet.least")}
        symbols={[
          symbol(String.raw`E_\text{in}`, "Ein", "J"),
          symbol("m", "m", "kg"),
          symbol("c", "c", "m/s"),
          symbol("E", "E", "J"),
        ]}
      />
      <p>{p("sweet.waste")}</p>
      <Equation
        tex={String.raw`T = \frac{m}{R\,m_p}`}
        reads={p("sweet.years")}
        symbols={[symbol("T", "T", "h"), symbol("m", "m", "kg"), symbol("R", "R", "1/h"), symbol("m_p", "mp", "kg")]}
      />
      <p>{p("sweet.keep")}</p>
      <p>{p("sweet.lorry")}</p>
    </>
  );
}
