/**
 * The text below the play of the card without a battery: `RfidModel`, `RfidComputed`, `RfidTrick`.
 *
 * Apart from `rfid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `rfid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./rfid-views";
import type { Setup } from "./simulate/rfid";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rfid.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.rfid.${key}`), symbol };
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

/** From the reader's loop to the voltage in the card's coil. */
function PowerEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`H = \frac{N I\,a^2}{2\,(a^2 + x^2)^{3/2}}`}
        reads={p("model.field")}
        symbols={[symbol("H", "H", "A/m"), symbol("N I", "NI", "A"), symbol("a", "a", "m"), symbol("x", "x", "m")]}
      />
      <p>{p("model.field_numbers")}</p>
      <Equation
        tex={String.raw`u = \sqrt{2} \cdot 2\pi f\,N_2\,S\,\mu_0 H \cos\alpha`}
        reads={p("model.induced")}
        symbols={[
          symbol("u", "u", "V"),
          symbol("f", "f", "Hz"),
          symbol("N_2", "N2"),
          symbol("S", "S", "m²"),
          symbol(String.raw`\mu_0`, "mu0", "T·m/A"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <Linked text={p("model.induced_numbers")} exhibit="transformer" />
    </>
  );
}

/** The tuned circuit, the answer, and the loop that suits a distance. */
function CardEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{U}{u} &= \frac{1}{\left|1 + (R_2 + j\omega L_2)\left(\frac{1}{R} + j\omega C\right)\right|} \\ f_0 &= \frac{1}{2\pi\sqrt{L_2 C}}, \qquad \omega = 2\pi f \end{aligned}`}
        reads={p("model.tuned")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("R_2", "R2", "Ω"),
          symbol("L_2", "L2", "H"),
          symbol("R", "R", "Ω"),
          symbol("C", "C", "F"),
          symbol("j", "j"),
          symbol("f_0", "f0", "Hz"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <Linked text={p("model.tuned_numbers")} exhibit="radio" />
      <p>{p("model.answer_intro")}</p>
      <Equation
        tex={String.raw`q = \frac{\omega\,M^2}{L_1}\left|\frac{1}{Z_2'} - \frac{1}{Z_2}\right|, \qquad M \sim \frac{1}{x^3}`}
        reads={p("model.answer")}
        symbols={[symbol("q", "q"), symbol("M", "M", "H"), symbol("L_1", "L1", "H"), symbol("Z_2, Z_2'", "Z2", "Ω")]}
      />
      <Linked text={p("model.answer_numbers")} exhibit="touch" />
      <p>{p("model.near")}</p>
    </>
  );
}

export function RfidModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <PowerEquations />
      <CardEquations />
    </>
  );
}

export function RfidComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\left|1 + (R_2 + j\omega L_2)\,(G + j\omega C)\right| = \frac{u}{3\ \mathrm{V}}`}
        reads={p("computed.regulator")}
        symbols={[symbol("G", "G", "S"), symbol("u", "u", "V")]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RfidTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`a = \sqrt{2}\,x, \qquad N I = 3\sqrt{3}\,H\,x`}
        reads={p("sweet.best")}
        symbols={[symbol("a", "a", "m"), symbol("x", "x", "m"), symbol("N I", "NI", "A"), symbol("H", "H", "A/m")]}
      />
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
