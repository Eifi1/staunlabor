/**
 * The text below the play of the coffee stain's rim: `CoffeeringModel`, `CoffeeringComputed`, `CoffeeringTrick`.
 *
 * Apart from `coffeering-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `coffeering-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { BalanceView } from "./coffeering-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Drop } from "./simulate/coffeering";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.coffeering.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.coffeering.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

/** What leaves where, the flat cap, and how long it lasts. */
function DryingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`h = \theta\,\frac{R^2 - r^2}{2R}, \quad \theta = \theta_0\left(1 - \frac{t}{T}\right)`}
        reads={p("model.cap")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("r", "r", "m"),
          symbol("R", "R", "m"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol(String.raw`\theta_0`, "theta0", "rad"),
          symbol("t", "t", "s"),
          symbol("T", "T", "s"),
        ]}
      />
      <Equation
        tex={String.raw`J = \frac{2}{\pi}\,\frac{D\,\Delta c}{\sqrt{R^2 - r^2}}`}
        reads={p("model.vapour")}
        symbols={[
          symbol("J", "J", "kg/(m²·s)"),
          symbol("D", "D", "m²/s"),
          symbol(String.raw`\Delta c`, "dc", "kg/m³"),
          symbol("r", "r", "m"),
          symbol("R", "R", "m"),
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{\pi\,\rho\,R^2\,\theta_0}{16\,D\,\Delta c}`}
        reads={p("model.life")}
        symbols={[
          symbol("T", "T", "s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("R", "R", "m"),
          symbol(String.raw`\theta_0`, "theta0", "rad"),
          symbol("D", "D", "m²/s"),
          symbol(String.raw`\Delta c`, "dc", "kg/m³"),
        ]}
      />
    </>
  );
}

export function CoffeeringModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <DryingEquations />
      <p>{p("model.gap")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v = \frac{R}{4\,(T - t)}\cdot\frac{V^{-1/2} - V}{r/R} \\ V = 1 - \frac{r^2}{R^2} \end{gathered}`}
        reads={p("model.flow")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("V", "V"),
          symbol("r", "r", "m"),
          symbol("R", "R", "m"),
          symbol("t", "t", "s"),
          symbol("T", "T", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{m}{m_0} = \left[1 - \left(1 - \frac{t}{T}\right)^{3/4}\right]^{4/3}`}
        reads={p("model.rim")}
        symbols={[symbol("m", "m", "kg"), symbol("m_0", "m0", "kg"), symbol("t", "t", "s"), symbol("T", "T", "s")]}
      />
      <p>{p("model.airs")}</p>
      <p>{p("model.real")}</p>
      <p>{p("model.long")}</p>
      <p>{p("model.history")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="wineglass" /> · <ExhibitLink to="chromatography" /> ·{" "}
        <ExhibitLink to="wetbulb" />
      </p>
    </>
  );
}

export function CoffeeringComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`1 - V^{2q} = \frac{1 - V_0^{2q}}{(1 - t/T)^{q}}, \quad q = \frac{1 + \lambda}{2}`}
        reads={p("computed.grain")}
        symbols={[
          symbol("V", "V"),
          symbol("V_0", "V0"),
          symbol("q", "q"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol("t", "t", "s"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("computed.values")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CoffeeringTrick({ start }: { start: Drop | null }) {
  const { p } = useWords();
  const balance = start ? figures({ ...start, air: "open" }, 0).balance : null;
  return (
    <>
      <p>{p("sweet.pinned")}</p>
      <p>{p("sweet.quarrel")}</p>
      {balance !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BalanceView balance={balance} />
          <figcaption className="text-center text-caption text-muted">{p("balance.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.rush")}</p>
    </>
  );
}
