/**
 * The text below the play of the reaction that runs back: `LechatelierModel`, `LechatelierComputed`,
 * `LechatelierTrick`.
 *
 * Apart from `lechatelier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `lechatelier-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SidesView } from "./lechatelier-views";
import { course, type Setup } from "./simulate/lechatelier";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lechatelier.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lechatelier.${key}`), symbol };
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

/** Where the reaction comes to rest, and what warmth does to that. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\mathrm{N_2O_4} \rightleftharpoons 2\,\mathrm{NO_2}, \qquad K = \frac{p_1^2}{p_2}`}
        reads={p("model.law")}
        symbols={[symbol("K", "K", "bar"), symbol("p_1", "p1", "bar"), symbol("p_2", "p2", "bar")]}
      />
      <p>{p("model.law_press")}</p>
      <Equation
        tex={String.raw`K = p^\circ\, e^{-\Delta H/(R\,T) + \Delta S/R}`}
        reads={p("model.warm")}
        symbols={[
          symbol("K", "K", "bar"),
          symbol(String.raw`p^\circ`, "p0", "bar"),
          symbol(String.raw`\Delta H`, "dH", "J/mol"),
          symbol(String.raw`\Delta S`, "dS", "J/(mol·K)"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.warm_numbers")}</p>
    </>
  );
}

/** The colour, and the heat that pressing makes and the glass takes. */
function HeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{I}{I_0} = e^{-\sigma\,n\,\ell}`}
        reads={p("model.colour")}
        symbols={[
          symbol("I", "I", "W/m²"),
          symbol("I_0", "I0", "W/m²"),
          symbol(String.raw`\sigma`, "sigma", "cm²"),
          symbol("n", "n", "1/cm³"),
          symbol(String.raw`\ell`, "l", "cm"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}U}{\mathrm{d}t} = -p\,\frac{\mathrm{d}V}{\mathrm{d}t} - G\,(T - T_\mathrm{g})`}
        reads={p("model.heat")}
        symbols={[
          symbol("U", "U", "J"),
          symbol("t", "t", "s"),
          symbol("p", "p", "Pa"),
          symbol("V", "V", "m³"),
          symbol("G", "G", "W/K"),
          symbol("T", "T", "K"),
          symbol(String.raw`T_\mathrm{g}`, "Tg", "K"),
        ]}
      />
      <p>{p("model.heat_numbers")}</p>
    </>
  );
}

export function LechatelierModel() {
  const { p } = useWords();
  return (
    <>
      <BalanceEquations />
      <HeatEquations />
      <Linked text={p("model.piston")} exhibit="piston" />
      <Linked text={p("model.ammonia")} exhibit="ammonia" />
    </>
  );
}

export function LechatelierComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`n = \frac{2N}{1 + \sqrt{1 + 8N/K_n}}, \qquad K_n = \frac{K}{R\,T}`}
        reads={p("computed.share")}
        symbols={[
          symbol("n", "n_mol", "mol/m³"),
          symbol("N", "N", "mol/m³"),
          symbol("K_n", "Kn", "mol/m³"),
          symbol("K", "K_pa", "Pa"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\tau = \frac{1}{4\,k\,n + k\,K_n}`}
        reads={p("computed.soon")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("k", "k", "m³/(mol·s)"),
          symbol("n", "n_mol", "mol/m³"),
          symbol("K_n", "Kn", "mol/m³"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer in words, and the same gas seen from two sides, for the page's start. */
export function LechatelierTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.both")}</p>
      <p>{p("sweet.heat")}</p>
      <p>{p("sweet.proof")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SidesView start={start} run={course(start)} />
          <figcaption className="text-center text-caption text-muted">{p("sides.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.sides")}</p>
    </>
  );
}
