/**
 * The text below the floating train's play: `MaglevModel`, `MaglevComputed`, `MaglevTrick`.
 *
 * Apart from `maglev-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `maglev-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./maglev-views";
import type { Setup } from "./simulate/maglev";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.maglev.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.maglev.${key}`), symbol };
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

/** What the coils carry at a speed, and how they brake. */
function SpeedEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} F &= F_\infty \cdot \frac{v^2}{v^2 + v_t^2} \\ v_t &= \frac{1}{k\,\tau}, \qquad k = \frac{2\pi}{\lambda} \end{aligned}`}
        reads={p("model.lift")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`F_\infty`, "Finf", "N"),
          symbol("v", "v", "m/s"),
          symbol("v_t", "vt", "m/s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("k", "k", "1/m"),
        ]}
      />
      <p>{p("model.lift_numbers")}</p>
      <Equation
        tex={String.raw`D = F \cdot \frac{v_t}{v}`}
        reads={p("model.drag")}
        symbols={[symbol("D", "D", "N"), symbol("F", "F", "N"), symbol("v_t", "vt", "m/s"), symbol("v", "v", "m/s")]}
      />
      <Linked text={p("model.drag_numbers")} exhibit="plates" />
      <p>{p("model.hump")}</p>
    </>
  );
}

/** What the magnets could carry at a height, the height they take, and how they keep it. */
function HeightEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`F_\infty = \frac{A\,B_0^2}{\mu_0}\,e^{-2ky}`}
        reads={p("model.limit")}
        symbols={[
          symbol("A", "A", "m²"),
          symbol("B_0", "B0", "T"),
          symbol(String.raw`\mu_0`, "mu0", "N/A²"),
          symbol("y", "y", "m"),
          symbol("k", "k", "1/m"),
        ]}
      />
      <p>{p("model.limit_numbers")}</p>
      <Equation
        tex={String.raw`y = \frac{1}{2k}\,\ln\!\left(\frac{A\,B_0^2}{\mu_0\,m\,g} \cdot \frac{v^2}{v^2 + v_t^2}\right)`}
        reads={p("model.height")}
        symbols={[symbol("y", "y", "m"), symbol("m", "m", "kg"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.height_numbers")}</p>
      <Equation
        tex={String.raw`f = \frac{\sqrt{2\,k\,g}}{2\pi}`}
        reads={p("model.bounce")}
        symbols={[symbol("f", "f", "Hz"), symbol("k", "k", "1/m"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.bounce_numbers")}</p>
    </>
  );
}

export function MaglevModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <SpeedEquations />
      <HeightEquations />
      <p>{p("model.pulling")}</p>
      <Linked text={p("model.japan")} exhibit="superconductor" />
      <Linked text={p("model.motor")} exhibit="rotor" />
    </>
  );
}

export function MaglevComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L\,\frac{\mathrm{d}I}{\mathrm{d}t} + R\,I &= \omega\,\Phi_0 \cos \omega t \\ \omega &= k\,v \end{aligned}`}
        reads={p("computed.circuit")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("L", "L", "H"),
          symbol("R", "R", "Ω"),
          symbol(String.raw`\Phi_0`, "Phi0", "Wb"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{I(x)}{I_\infty} &= -\frac{\sin kx - \frac{v_t}{v} \cos kx}{1 + (v_t/v)^2} \\ v_t &= \frac{R}{k\,L} \end{aligned}`}
        reads={p("computed.solution")}
        symbols={[symbol("x", "x", "m"), symbol(String.raw`I_\infty`, "Iinf", "A"), symbol("v_t", "vt", "m/s")]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MaglevTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.late")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.halbach")}</p>
    </>
  );
}
