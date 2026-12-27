/**
 * The text below the tubes' play: `SupercoolingModel`, `SupercoolingComputed`, `SupercoolingTrick`.
 *
 * Apart from `supercooling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `supercooling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SeedChart } from "./supercooling-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.supercooling.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.supercooling.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** What a seed pays and gains, and from which size on it gains. */
function SeedEquations() {
  const { p, symbol } = useWords();
  const surface = symbol(String.raw`\gamma`, "gamma", "J/m²");
  const gain = symbol(String.raw`\Delta g`, "dg", "J/m³");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta G &= 4\pi r^2\,\gamma - \tfrac{4}{3}\pi r^3\,\Delta g \\ \Delta g &= L\,\rho\,\frac{\Delta T}{T_m} \end{aligned}`}
        reads={p("model.energy")}
        symbols={[
          symbol(String.raw`\Delta G`, "dG", "J"),
          symbol("r", "r", "m"),
          surface,
          gain,
          symbol("L", "L", "J/kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("T_m", "Tm", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} r^* &= \frac{2\gamma}{\Delta g} \\ \Delta G^* &= \tfrac{4}{3}\pi\,\gamma\,{r^*}^2 \end{aligned}`}
        reads={p("model.critical")}
        symbols={[symbol("r^*", "rc", "m"), symbol(String.raw`\Delta G^*`, "dGc", "J"), surface, gain]}
      />
      <p>{p("model.critical_numbers")}</p>
    </>
  );
}

export function SupercoolingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <SeedEquations />
      <Equation
        tex={String.raw`\begin{aligned} k &= P\,e^{-f\,\Delta G^*/k_B T} \\ p &= 1 - e^{-k\,t} \end{aligned}`}
        reads={p("model.rate")}
        symbols={[
          symbol("k", "k", "1/s"),
          symbol("P", "P", "1/s"),
          symbol("f", "f"),
          symbol(String.raw`\Delta G^*`, "dGc", "J"),
          symbol(String.raw`k_B T`, "kT", "J"),
          symbol("p", "p"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.rate_numbers")}</p>
      <Equation
        tex={String.raw`x = \frac{c\,\Delta T}{L}`}
        reads={p("model.ice")}
        symbols={[
          symbol("x", "x"),
          symbol("c", "c", "J/(kg·K)"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("L", "L", "J/kg"),
        ]}
      />
      <p>{p("model.tap")}</p>
    </>
  );
}

export function SupercoolingComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <p>{p("computed.draw")}</p>
      <p>{p("computed.cooled")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SupercoolingTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SeedChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.seed_caption")}</figcaption>
      </figure>
      <p>{p("sweet.help")}</p>
      <p>{p("sweet.tenth")}</p>
      <Linked text={p("sweet.to_crystalgrow")} to="crystalgrow" />
      <Linked text={p("sweet.to_heatpack")} to="heatpack" />
      <Linked text={p("sweet.to_lakefreeze")} to="lakefreeze" />
    </>
  );
}
