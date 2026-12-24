/**
 * The text below the weighing wire's play: `StraingaugeModel`, `StraingaugeComputed`, `StraingaugeTrick`.
 *
 * Apart from `straingauge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `straingauge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures } from "./simulate/straingauge";
import { TrickView } from "./straingauge-views";

const EPS = String.raw`\varepsilon`;

/** What the trick's drawing and its words show: 75 kg on the balanced scale with four gauges. */
const TRICK = figures({ mass_kg: 75, gauges: 4, thick_mm: 9, temp_c: 20, trim: 0.001 });

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.straingauge.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.straingauge.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The bar and the wire on it: from the weight to a resistance. */
function WireEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\varepsilon = \frac{6\,F\,L}{E\,b\,h^2}, \qquad F = \frac{m\,g}{4}`}
        reads={p("model.strain")}
        symbols={[
          symbol(EPS, "eps"),
          symbol("F", "F", "N"),
          symbol("L", "L", "m"),
          symbol("E", "E", "Pa"),
          symbol("b", "b", "m"),
          symbol("h", "h", "m"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Linked text={p("model.girder")} exhibit="girder" />
      <p>{p("model.wire")}</p>
      <Equation
        tex={String.raw`\frac{\Delta R}{R_0} = k\,\varepsilon`}
        reads={p("model.gauge")}
        symbols={[
          symbol(String.raw`\Delta R`, "dR", "Ω"),
          symbol("R_0", "R0", "Ω"),
          symbol("k", "k"),
          symbol(EPS, "eps"),
        ]}
      />
    </>
  );
}

export function StraingaugeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <WireEquations />
      <p>{p("model.between")}</p>
      <Equation
        tex={String.raw`U = U_0\left(\frac{R_3}{R_3 + R_4} - \frac{R_2}{R_1 + R_2}\right)`}
        reads={p("model.bridge")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("U_0", "U0", "V"),
          symbol("R_1", "R1", "Ω"),
          symbol("R_2", "R2", "Ω"),
          symbol("R_3", "R3", "Ω"),
          symbol("R_4", "R4", "Ω"),
        ]}
      />
      <Equation
        tex={String.raw`U \approx \frac{n}{4}\,k\,\varepsilon\,U_0`}
        reads={p("model.count")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("n", "n"),
          symbol("k", "k"),
          symbol(EPS, "eps"),
          symbol("U_0", "U0", "V"),
        ]}
      />
      <p>{p("model.warm")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function StraingaugeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.start")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R_i &= R_0\,\bigl(1 + k\,(\pm\varepsilon + (\beta_\mathrm{A} - \beta_\mathrm{K})\,\Delta T)\bigr) \\ &\quad \cdot (1 + \alpha\,\Delta T) \end{aligned}`}
        reads={p("computed.ohms")}
        symbols={[
          symbol("R_i", "Ri", "Ω"),
          symbol("R_0", "R0", "Ω"),
          symbol("k", "k"),
          symbol(EPS, "eps"),
          symbol(String.raw`\beta_\mathrm{A}`, "betaA", "1/K"),
          symbol(String.raw`\beta_\mathrm{K}`, "betaK", "1/K"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
          symbol(String.raw`\Delta T`, "dT", "K"),
        ]}
      />
      <Equation
        tex={String.raw`m' = \frac{4\,U}{n\,k\,\varepsilon_1\,U_0}`}
        reads={p("computed.display")}
        symbols={[
          symbol("m'", "mshown", "kg"),
          symbol("U", "U", "V"),
          symbol("n", "n"),
          symbol("k", "k"),
          symbol(String.raw`\varepsilon_1`, "eps1", "1/kg"),
          symbol("U_0", "U0", "V"),
        ]}
      />
      <p>{p("computed.values")}</p>
      <p>{p("computed.noise")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function StraingaugeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.difference")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView shown={TRICK} />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.zero")}</p>
      <p>{p("sweet.history")}</p>
      <Linked text={p("sweet.scale")} exhibit="scale" />
    </>
  );
}
