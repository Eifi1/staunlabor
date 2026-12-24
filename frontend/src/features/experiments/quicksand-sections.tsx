/**
 * The text below the quicksand's play: `QuicksandModel`, `QuicksandComputed`, `QuicksandTrick`.
 *
 * Apart from `quicksand-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `quicksand-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ForceView } from "./quicksand-views";
import { figures, type Setup } from "./simulate/quicksand";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.quicksand.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.quicksand.${key}`), symbol };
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

/** The mixture's weight and the push that sets it afloat. */
function GroundEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\rho = c\,\rho_s + (1 - c)\,\rho_w`}
        reads={p("model.density")}
        symbols={[
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c", "c"),
          symbol(String.raw`\rho_s`, "rhos", "kg/m³"),
          symbol(String.raw`\rho_w`, "rhow", "kg/m³"),
        ]}
      />
      <p>{p("model.density_numbers")}</p>
      <Equation
        tex={String.raw`i_c = \frac{\rho - \rho_w}{\rho_w}\,, \qquad k = 1 - \frac{i}{i_c}`}
        reads={p("model.critical")}
        symbols={[
          symbol("i_c", "ic"),
          symbol("i", "i"),
          symbol("k", "k"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\rho_w`, "rhow", "kg/m³"),
        ]}
      />
      <p>{p("model.critical_numbers")}</p>
    </>
  );
}

export function QuicksandModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <GroundEquations />
      <Equation
        tex={String.raw`f = \frac{m + m_l}{\rho\,V}\,, \qquad V = \frac{m}{\rho_b}`}
        reads={p("model.share")}
        symbols={[
          symbol("f", "f"),
          symbol("m", "m", "kg"),
          symbol("m_l", "ml", "kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("V", "V", "m³"),
          symbol(String.raw`\rho_b`, "rhob", "kg/m³"),
        ]}
      />
      <p>{p("model.share_numbers")}</p>
      <Equation
        tex={String.raw`m_{\max} = \rho\,V - m`}
        reads={p("model.most")}
        symbols={[
          symbol(String.raw`m_{\max}`, "mmax", "kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("V", "V", "m³"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("model.most_numbers")}</p>
      <Linked text={p("model.diver")} exhibit="diver" />
      <Linked text={p("model.iceberg")} exhibit="iceberg" />
    </>
  );
}

export function QuicksandComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.parts")}</p>
      <Equation
        tex={String.raw`t = \sum_{j<n} l_j + l_n\,\frac{f - \sum_{j<n} a_j}{a_n}`}
        reads={p("computed.depth")}
        symbols={[
          symbol("t", "t", "m"),
          symbol("l_j", "l", "m"),
          symbol("a_j", "a"),
          symbol("n", "n"),
          symbol("f", "f"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function QuicksandTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.heavy")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ForceView setup={start} shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.water")}</p>
      <p>{p("sweet.stuck")}</p>
      <p>{p("sweet.tide")}</p>
    </>
  );
}
