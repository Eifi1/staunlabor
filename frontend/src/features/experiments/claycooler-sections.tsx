/**
 * The text below the play on the clay pot cooler: `ClaycoolerModel`, `ClaycoolerComputed`, `ClaycoolerTrick`.
 *
 * Apart from `claycooler-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `claycooler-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./claycooler-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/claycooler";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.claycooler.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.claycooler.${key}`), symbol };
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

/** Where the wet pot settles, what evaporates there, and how the one coefficient follows from the other. */
function PotEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} L\,\dot m &= h A\,(T - T_p) \\ &\quad + \varepsilon\sigma A\,(T^4 - T_p^4) \end{aligned}`}
        reads={p("model.balance")}
        symbols={[
          symbol("L", "L", "J/kg"),
          symbol(String.raw`\dot m`, "mdot", "kg/s"),
          symbol("h", "h", "W/(m²·K)"),
          symbol("A", "A", "m²"),
          symbol("T", "T", "°C"),
          symbol("T_p", "Tp", "°C"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
        ]}
      />
      <p>{p("model.balance_numbers")}</p>
      <Equation
        tex={String.raw`\dot m = h_m A\,\big(\rho_s(T_p) - \varphi\,\rho_s(T)\big)`}
        reads={p("model.loss")}
        symbols={[
          symbol("h_m", "hm", "m/s"),
          symbol(String.raw`\rho_s`, "rhos", "kg/m³"),
          symbol(String.raw`\varphi`, "phi"),
        ]}
      />
      <p>{p("model.loss_numbers")}</p>
      <Equation
        tex={String.raw`h_m = \frac{h}{\rho\,c_p\,Le^{2/3}}`}
        reads={p("model.analogy")}
        symbols={[symbol(String.raw`\rho`, "rho", "kg/m³"), symbol("c_p", "cp", "J/(kg·K)"), symbol("Le", "Le")]}
      />
    </>
  );
}

export function ClaycoolerModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <PotEquations />
      <Linked text={p("model.wet")} exhibit="wetbulb" />
      <p>{p("model.measured")}</p>
      <p>{p("model.cloth")}</p>
      <p>{p("model.milk")}</p>
      <p>{p("model.history")}</p>
    </>
  );
}

export function ClaycoolerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`C\,\frac{dT_p}{dt} = Q + G\,(T_f - T_p) - L\,\dot m`}
        reads={p("computed.pot")}
        symbols={[
          symbol("C", "C", "J/K"),
          symbol("T_p", "Tp", "°C"),
          symbol("t", "t", "s"),
          symbol("Q", "Q", "W"),
          symbol("G", "G", "W/K"),
          symbol("T_f", "Tf", "°C"),
          symbol("L", "L", "J/kg"),
          symbol(String.raw`\dot m`, "mdot", "kg/s"),
        ]}
      />
      <Equation
        tex={String.raw`C_f\,\frac{dT_f}{dt} = G\,(T_p - T_f)`}
        reads={p("computed.food")}
        symbols={[symbol("C_f", "Cf", "J/K")]}
      />
      <Equation
        tex={String.raw`\eta = \frac{T - T_p}{T - T_w}`}
        reads={p("computed.share")}
        symbols={[symbol(String.raw`\eta`, "eta"), symbol("T", "T", "°C"), symbol("T_w", "Tw", "°C")]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ClaycoolerTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`T - T_p = \frac{L\,\big(\rho_s(T_p) - \varphi\,\rho_s(T)\big)}{\rho\,c_p\,Le^{2/3}}`}
        reads={p("sweet.equation")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_p", "Tp", "°C"),
          symbol("L", "L", "J/kg"),
          symbol(String.raw`\rho_s`, "rhos", "kg/m³"),
          symbol(String.raw`\varphi`, "phi"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_p", "cp", "J/(kg·K)"),
          symbol("Le", "Le"),
        ]}
      />
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <Linked text={p("sweet.chill")} exhibit="chill" />
    </>
  );
}
