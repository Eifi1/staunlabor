/**
 * The text below the oil drop's play: `MillikanModel`, `MillikanComputed`, `MillikanTrick`.
 *
 * Apart from `millikan-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `millikan-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ForcesView } from "./millikan-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.millikan.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.millikan.${key}`), symbol };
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

/** The drop held: the field's pull against the weight. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`q\,\frac{U}{d} = w`}
        reads={p("model.balance")}
        symbols={[symbol("q", "q", "C"), symbol("U", "U", "V"), symbol("d", "d", "m"), symbol("w", "w", "N")]}
      />
      <Equation
        tex={String.raw`w = \tfrac{4}{3}\pi a^3\,(\rho - \rho_\text{L})\,g`}
        reads={p("model.weight")}
        symbols={[
          symbol("w", "w", "N"),
          symbol("a", "a", "m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\rho_\text{L}`, "rho_air", "kg/m³"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.weight_numbers")}</p>
    </>
  );
}

/** The drop let fall: Stokes's law with Millikan's correction. */
function FallEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`v = \frac{2\,a^2\,(\rho - \rho_\text{L})\,g}{9\,\eta}\left(1 + \frac{c}{a}\right)`}
        reads={p("model.fall")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("a", "a", "m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\rho_\text{L}`, "rho_air", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("c", "c", "m"),
        ]}
      />
      <p>{p("model.slip_numbers")}</p>
    </>
  );
}

export function MillikanModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <BalanceEquations />
      <FallEquations />
      <p>{p("model.viscosity")}</p>
      <p>{p("model.history")}</p>
      <p>{p("model.left_drops")}</p>
      <p>{p("model.fletcher")}</p>
      <Linked text={p("model.photo")} exhibit="photoeffect" />
    </>
  );
}

export function MillikanComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a &= \sqrt{\frac{c^2}{4} + \frac{9\,\eta\,s}{2\,(\rho - \rho_\text{L})\,g\,t}} - \frac{c}{2} \\ q &= \frac{w(a)\,d}{U} \end{aligned}`}
        reads={p("computed.radius")}
        symbols={[
          symbol("a", "a", "m"),
          symbol("c", "c", "m"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("s", "s", "m"),
          symbol("t", "t", "s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\rho_\text{L}`, "rho_air", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("q", "q", "C"),
          symbol("w(a)", "w", "N"),
          symbol("d", "d", "m"),
          symbol("U", "U", "V"),
        ]}
      />
      <Equation
        tex={String.raw`|q_i - n_i\,e| \le 0.025\,q_i`}
        reads={p("computed.helping")}
        symbols={[symbol("q_i", "qi", "C"), symbol("n_i", "ni"), symbol("e", "e", "C")]}
      />
      <p>{p("computed.even")}</p>
      <Equation
        tex={String.raw`\Delta s = \sqrt{2\,D\,t}, \qquad D = \frac{kT\,v}{w}`}
        reads={p("computed.jitter")}
        symbols={[
          symbol(String.raw`\Delta s`, "ds", "m"),
          symbol("D", "D", "m²/s"),
          symbol("t", "t", "s"),
          symbol("kT", "kT", "J"),
          symbol("v", "v", "m/s"),
          symbol("w", "w", "N"),
        ]}
      />
      <Linked text={p("computed.brownian")} exhibit="brownian" />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MillikanTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ForcesView />
        <figcaption className="text-center text-caption text-muted">{p("forces.caption")}</figcaption>
      </figure>
      <p>{p("sweet.whole")}</p>
      <p>{p("sweet.one")}</p>
    </>
  );
}
