/**
 * The text below the play of the chemical garden: `ChemgardenModel`, `ChemgardenComputed`, `ChemgardenTrick`.
 *
 * Apart from `chemgarden-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `chemgarden-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WidthChart } from "./chemgarden-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.chemgarden.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.chemgarden.${key}`), symbol };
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

const D_RHO = String.raw`\Delta\varrho`;
const ETA_I = String.raw`\eta_{\mathrm{i}}`;
const ETA_O = String.raw`\eta_{\mathrm{a}}`;
const R_C = String.raw`R_{\mathrm{G}}`;
const PI_I = String.raw`\Pi_{\mathrm{i}}`;
const PI_O = String.raw`\Pi_{\mathrm{a}}`;

export function ChemgardenModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`\mathrm{Cu^{2+}} + \mathrm{SiO_3^{2-}} \rightarrow \mathrm{CuSiO_3}`}
        reads={p("model.skin")}
        symbols={[
          symbol(String.raw`\mathrm{Cu^{2+}}`, "Cu"),
          symbol(String.raw`\mathrm{SiO_3^{2-}}`, "SiO3"),
          symbol(String.raw`\mathrm{CuSiO_3}`, "CuSiO3"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{dV}{dt} = \kappa A\,(${PI_I} - ${PI_O})`}
        reads={p("model.pumps")}
        symbols={[
          symbol("V", "Vin", "m³"),
          symbol("t", "t", "s"),
          symbol(String.raw`\kappa`, "kappa", "m/(s·Pa)"),
          symbol("A", "A", "m²"),
          symbol(PI_I, "PiI", "Pa"),
          symbol(PI_O, "PiO", "Pa"),
        ]}
      />
      <p>{p("model.bursts")}</p>
      <p>{p("model.rises")}</p>
      <p>{p("model.tips")}</p>
    </>
  );
}

export function ChemgardenComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.syringe")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Q = \frac{\pi ${D_RHO}\, g R^4}{8 ${ETA_I}}\, k \\ k = 1 + \frac{4 ${ETA_I}}{${ETA_O}} \left(\ln\frac{${R_C}}{R} - 1\right) \end{gathered}`}
        reads={p("computed.jet")}
        symbols={[
          symbol("Q", "Q", "m³/s"),
          symbol(D_RHO, "dRho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("R", "R", "m"),
          symbol(ETA_I, "etaI", "Pa·s"),
          symbol(ETA_O, "etaO", "Pa·s"),
          symbol("k", "k"),
          symbol(R_C, "Rc", "m"),
        ]}
      />
      <p>{p("computed.grows")}</p>
      <Equation
        tex={String.raw`V = \frac{F}{${D_RHO}_{\mathrm{T}}\, g}`}
        reads={p("computed.drop")}
        symbols={[
          symbol("V", "Vdrop", "m³"),
          symbol("F", "F", "N"),
          symbol(String.raw`${D_RHO}_{\mathrm{T}}`, "dRhoT", "kg/m³"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{V}{Q}`}
        reads={p("computed.beat")}
        symbols={[symbol("T", "T", "s"), symbol("V", "Vdrop", "m³"), symbol("Q", "Q", "m³/s")]}
      />
      <p>{p("computed.wide")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ChemgardenTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.through")}</p>
      <p>{p("sweet.jet_first")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
        <WidthChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.chart_caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`R = \sqrt[4]{\frac{8 ${ETA_I} Q}{\pi ${D_RHO}\, g}}`}
        reads={p("sweet.stiff")}
        symbols={[
          symbol("R", "Rstiff", "m"),
          symbol(ETA_I, "etaI", "Pa·s"),
          symbol("Q", "Q", "m³/s"),
          symbol(D_RHO, "dRho", "kg/m³"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("sweet.fourth")}</p>
      <p>{p("sweet.life")}</p>
      <Linked text={p("sweet.link_osmosis")} exhibit="osmosis" />
      <Linked text={p("sweet.link_lamp")} exhibit="lavalamp" />
    </>
  );
}
