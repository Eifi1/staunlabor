/**
 * The text below the balance that weighs the Earth: `WeighearthModel`, `WeighearthComputed`, `WeighearthTrick`.
 *
 * Apart from `weighearth-page.tsx` (the state and the play) and `weighearth-views.tsx` (the drawings) from the first line.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Balance } from "./simulate/weighearth";
import { AsideChart } from "./weighearth-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.weighearth.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.weighearth.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function WeighearthModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = \frac{G\,M\,m}{r^2}, \qquad m g = \frac{G\,M_E\,m}{R^2}`}
        reads={p("model.pulls")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("G", "G", "m³/(kg·s²)"),
          symbol("M", "M", "kg"),
          symbol("m", "m", "kg"),
          symbol("r", "r", "m"),
          symbol("g", "g", "m/s²"),
          symbol("M_E", "ME", "kg"),
          symbol("R", "R", "m"),
        ]}
      />
      <p>{p("model.wire_intro")}</p>
      <Equation
        tex={String.raw`\kappa = \left(\frac{2\pi}{T}\right)^{2} I, \qquad I = \frac{m L^2}{2}`}
        reads={p("model.wire")}
        symbols={[
          symbol(String.raw`\kappa`, "kappa", "N·m/rad"),
          symbol("T", "T", "s"),
          symbol("I", "I", "kg·m²"),
          symbol("m", "m", "kg"),
          symbol("L", "L", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\kappa\,\theta = L\,F \ \Rightarrow\ s = \frac{G M}{r^2}\left(\frac{T}{2\pi}\right)^{2}`}
        reads={p("model.aside")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("s", "s", "m"),
          symbol("L", "L", "m"),
          symbol("F", "F", "N"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`M_E = \frac{g R^2}{G}, \qquad \varrho = \frac{3\,g}{4\pi R\,G}`}
        reads={p("model.earth")}
        symbols={[
          symbol("M_E", "ME", "kg"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("R", "R", "m"),
          symbol("G", "G", "m³/(kg·s²)"),
        ]}
      />
      <p>
        {p("model.core")} <ExhibitLink to="core" />
      </p>
      <p>
        {p("model.gravity")} <ExhibitLink to="gravitypendulum" />
      </p>
    </>
  );
}

export function WeighearthComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \ddot s ={}& \pm\frac{G M}{(r \mp s)^2} + \frac{P}{m} \\ & - 2\alpha\,\dot s - \left(\frac{2\pi}{T}\right)^{2} s \end{aligned}`}
        reads={p("computed.swing")}
        symbols={[
          symbol("s", "s", "m"),
          symbol("G", "G", "m³/(kg·s²)"),
          symbol("M", "M", "kg"),
          symbol("r", "r", "m"),
          symbol("P", "P", "N"),
          symbol("m", "m", "kg"),
          symbol(String.raw`\alpha`, "alpha", "1/s"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`s_0 = \frac12\left(\frac{s_1 + s_3}{2} + s_2\right)`}
        reads={p("computed.reading")}
        symbols={[symbol("s_0", "s0", "m"), symbol(String.raw`s_1,\ s_2,\ s_3`, "s123", "m")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} G = \frac{1}{M}\left(\frac{2\pi}{T}\right)^{2} \frac{s_B - s_A}{K_A + K_B} \\ K_A = \frac{1}{(r + s_A)^2}, \quad K_B = \frac{1}{(r - s_B)^2} \end{gathered}`}
        reads={p("computed.both")}
        symbols={[
          symbol(String.raw`s_A,\ s_B`, "sAB", "m"),
          symbol(String.raw`K_A,\ K_B`, "KAB", "1/m²"),
          symbol("M", "M", "kg"),
          symbol("r", "r", "m"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("computed.his")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.warm")}</p>
    </>
  );
}

export function WeighearthTrick({ balance }: { balance: Balance | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.wire")}</p>
      {balance && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AsideChart balance={balance} />
          <figcaption className="text-center text-caption text-muted">{p("aside.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.result")}</p>
    </>
  );
}
