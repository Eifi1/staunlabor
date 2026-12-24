/**
 * The text below the grain's play: `CrystalgrowModel`, `CrystalgrowComputed`, `CrystalgrowTrick`.
 *
 * Apart from `crystalgrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `crystalgrow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WaitChart } from "./crystalgrow-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.crystalgrow.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.crystalgrow.${key}`), symbol };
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

/** What a grain pays and gains, and the size at which gaining begins. */
function GrainEquations() {
  const { p, symbol } = useWords();
  const radius = symbol("r", "r", "m");
  const surface = symbol(String.raw`\gamma`, "gamma", "J/m²");
  const pairs = symbol(String.raw`\rho`, "rho", "1/m³");
  const gain = symbol(String.raw`\Delta\mu`, "dmu", "J");
  const thermal = symbol("kT", "kT", "J");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta G = 4\pi r^2\,\gamma - \tfrac{4}{3}\pi r^3\,\rho\,\Delta\mu`}
        reads={p("model.energy")}
        symbols={[symbol(String.raw`\Delta G`, "dG", "J"), radius, surface, pairs, gain]}
      />
      <Equation
        tex={String.raw`\Delta\mu = 2\,kT \cdot 1.86\,\ln S`}
        reads={p("model.gain")}
        symbols={[gain, thermal, symbol("S", "S")]}
      />
      <Equation
        tex={String.raw`r^* = \frac{2\gamma}{\rho\,\Delta\mu}, \qquad \Delta G^* = \tfrac{4}{3}\pi\,\gamma\,{r^*}^2`}
        reads={p("model.critical")}
        symbols={[symbol("r^*", "rc", "m"), symbol(String.raw`\Delta G^*`, "dGc", "J"), surface, pairs, gain]}
      />
      <p>{p("model.critical_numbers")}</p>
    </>
  );
}

export function CrystalgrowModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <GrainEquations />
      <Equation
        tex={String.raw`J = A\,e^{-\Delta G^*/kT}, \qquad t = \frac{1}{J\,V}`}
        reads={p("model.rate")}
        symbols={[
          symbol("J", "J", "1/(m³·s)"),
          symbol("A", "A", "1/(m³·s)"),
          symbol(String.raw`\Delta G^*`, "dGc", "J"),
          symbol("kT", "kT", "J"),
          symbol("t", "t", "s"),
          symbol("V", "V", "m³"),
        ]}
      />
      <p>{p("model.rate_numbers")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.dust")}</p>
    </>
  );
}

export function CrystalgrowComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{dr}{d\tau} &= 1 - \frac{r^*}{r} \\ r + r^* \ln\left|\frac{r}{r^*} - 1\right| &= \tau + \text{const} \end{aligned}`}
        reads={p("computed.growth")}
        symbols={[symbol("r", "r", "m"), symbol("r^*", "rc", "m"), symbol(String.raw`\tau`, "tau", "m")]}
      />
      <p>{p("computed.halving")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CrystalgrowTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.seed")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaitChart />
        <figcaption className="text-center text-caption text-muted">{p("wait.caption")}</figcaption>
      </figure>
      <p>{p("sweet.stone")}</p>
      <Linked text={p("sweet.heatpack")} exhibit="heatpack" />
      <Linked text={p("sweet.snowflake")} exhibit="snowflake" />
    </>
  );
}
