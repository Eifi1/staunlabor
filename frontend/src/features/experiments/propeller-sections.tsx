/**
 * The text below the propeller's play: `PropellerModel`, `PropellerComputed`, `PropellerTrick`.
 *
 * Apart from `propeller-page.tsx` (the size limits): the page holds the state and the play, `propeller-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SizeChart } from "./propeller-views";
import type { Propeller } from "./simulate/propeller";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.propeller.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.propeller.${key}`), symbol };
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

export function PropellerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\dot m = \rho\,A\,(V + v) \\ T = \dot m\cdot 2v\end{gathered}`}
        reads={p("model.thrust")}
        symbols={[
          symbol(String.raw`\dot m`, "flow", "kg/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
          symbol("V", "V", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("T", "T", "N"),
        ]}
      />
      <Equation
        tex={String.raw`P = T\,V + T\,v`}
        reads={p("model.power")}
        symbols={[symbol("P", "P", "W"), symbol("T", "T", "N"), symbol("V", "V", "m/s"), symbol("v", "v", "m/s")]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.helicopters")}</p>
      <p>{p("model.atlas")}</p>
      <Linked text={p("model.to_helicopter")} exhibit="helicopter" />
      <Linked text={p("model.to_jetengine")} exhibit="jetengine" />
      <Linked text={p("model.to_windturbine")} exhibit="windturbine" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function PropellerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`v = \tfrac12\Bigl(\sqrt{V^2 + \tfrac{2T}{\rho A}} - V\Bigr)`}
        reads={p("computed.solved")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("V", "V", "m/s"),
          symbol("T", "T", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
        ]}
      />
      <p>{p("computed.browser")}</p>
    </>
  );
}

export function PropellerTrick({ start }: { start: Propeller | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.air")}</p>
      <Equation
        tex={String.raw`P = \sqrt{\frac{T^3}{2\,\rho\,A}}`}
        reads={p("sweet.rest")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("T", "T", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
        ]}
      />
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <SizeChart propeller={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.moving")}</p>
      <p>{p("sweet.ship")}</p>
    </>
  );
}
