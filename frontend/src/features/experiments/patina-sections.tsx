/**
 * The text below the play of the green copper roof: `PatinaModel`, `PatinaComputed`, `PatinaTrick`.
 *
 * Apart from `patina-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `patina-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SlowerView } from "./patina-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.patina.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.patina.${key}`), symbol };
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

export function PatinaModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`C = A\,t^{\,n}`}
        reads={p("model.loss")}
        symbols={[symbol("C", "C", "µm"), symbol("A", "A", "µm"), symbol("t", "t", "a"), symbol("n", "n")]}
      />
      <p>{p("model.brown")}</p>
      <p>{p("model.green")}</p>
      <Equation
        tex={String.raw`\frac{b}{Z_b} + \frac{g}{Z_g} = C - r\,t`}
        reads={p("model.balance")}
        symbols={[
          symbol("b", "b", "µm"),
          symbol("g", "g", "µm"),
          symbol("Z_b", "Zb"),
          symbol("Z_g", "Zg"),
          symbol("C", "C", "µm"),
          symbol("r", "r", "µm/a"),
          symbol("t", "t", "a"),
        ]}
      />
      <p>{p("model.cover")}</p>
      <p>{p("model.verdigris")}</p>
      <p>{p("model.others")}</p>
      <Linked text={p("model.link_rust")} exhibit="rust" />
    </>
  );
}

export function PatinaComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.places")}</p>
      <Equation
        tex={String.raw`Z = \frac{M\,\varrho_{\mathrm{Cu}}}{\varrho\,M_{\mathrm{Cu}}}`}
        reads={p("computed.swell")}
        symbols={[
          symbol("Z", "Z"),
          symbol("M", "M", "g/mol"),
          symbol(String.raw`M_{\mathrm{Cu}}`, "MCu", "g/mol"),
          symbol(String.raw`\varrho`, "rho", "g/cm³"),
          symbol(String.raw`\varrho_{\mathrm{Cu}}`, "rhoCu", "g/cm³"),
        ]}
      />
      <p>{p("computed.split")}</p>
      <Equation
        tex={String.raw`t^* = \left(\frac{n\,A}{r}\right)^{\frac{1}{1 - n}}`}
        reads={p("computed.steady")}
        symbols={[symbol("t^*", "tstar", "a"), symbol("n", "n"), symbol("A", "A", "µm"), symbol("r", "r", "µm/a")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.old")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PatinaTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SlowerView />
        <figcaption className="text-center text-caption text-muted">{p("slower.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\frac{dC}{dt} = n\,A^{\frac{1}{n}}\,C^{\,1 - \frac{1}{n}}`}
        reads={p("sweet.rate")}
        symbols={[symbol("C", "C", "µm"), symbol("t", "t", "a"), symbol("n", "n"), symbol("A", "A", "µm")]}
      />
      <p>{p("sweet.half")}</p>
      <Linked text={p("sweet.link_ice")} exhibit="ice" />
    </>
  );
}
