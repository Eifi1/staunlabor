/**
 * The text below the play of Franck and Hertz's tube: `FranckhertzModel`, `FranckhertzComputed`, `FranckhertzTrick`.
 *
 * Apart from `franckhertz-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `franckhertz-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LeftView } from "./franckhertz-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.franckhertz.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.franckhertz.${key}`), symbol };
}

/** An electron's way: what it gains, what a bounce costs, and when it hits. */
function WayEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`E = e\,U\,\frac{x}{L}`}
        reads={p("model.gain")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("e", "e", "C"),
          symbol("U", "U", "V"),
          symbol("x", "x", "mm"),
          symbol("L", "L", "mm"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{\Delta E}{E} \approx \frac{2\,m}{M}`}
        reads={p("model.bounce")}
        symbols={[
          symbol(String.raw`\Delta E`, "dE", "J"),
          symbol("E", "E", "J"),
          symbol("m", "m", "kg"),
          symbol("M", "M", "kg"),
        ]}
      />
      <Equation
        tex={String.raw`q(s) = \exp\!\left(-\frac{s}{\ell}\right)`}
        reads={p("model.hit")}
        symbols={[symbol("q", "q"), symbol("s", "s", "mm"), symbol(String.raw`\ell`, "ell", "mm")]}
      />
    </>
  );
}

/** What reaches the plate, and the light. */
function EndEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`P = 1 - \frac{e\,V}{E}`}
        reads={p("model.through")}
        symbols={[symbol("P", "P"), symbol("e", "e", "C"), symbol("V", "V", "V"), symbol("E", "E", "J")]}
      />
      <Equation
        tex={String.raw`\lambda = \frac{h\,c}{E_1}`}
        reads={p("model.wave")}
        symbols={[
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
          symbol("E_1", "E1", "J"),
        ]}
      />
    </>
  );
}

export function FranckhertzModel() {
  const { t, p } = useWords();
  const links = [
    ["balmer", "to_balmer"],
    ["photoeffect", "to_photoeffect"],
    ["millikan", "to_millikan"],
  ] as const;
  return (
    <>
      <WayEquations />
      <EndEquations />
      <p>{p("model.neon")}</p>
      <p>{p("model.meaning")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FranckhertzComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} x_k = \max\!\left(x_{k-1},\ k\,\frac{E_1 L}{e\,U}\right) + s_k \\ x_0 = 0 \end{gathered}`}
        reads={p("computed.queue")}
        symbols={[
          symbol("x_k", "xk", "mm"),
          symbol("k", "k"),
          symbol("E_1", "E1", "J"),
          symbol("L", "L", "mm"),
          symbol("e", "e", "C"),
          symbol("U", "U", "V"),
          symbol("s_k", "sk", "mm"),
        ]}
      />
      <Equation
        tex={String.raw`P = \sum_{n:\ r + nE_1 > eV} p_n \left(1 - \frac{e\,V}{r + n E_1}\right)`}
        reads={p("computed.sum")}
        symbols={[
          symbol("P", "P"),
          symbol("n", "n"),
          symbol("p_n", "pn"),
          symbol("e", "e", "C"),
          symbol("V", "V", "V"),
          symbol("r", "r", "J"),
          symbol("E_1", "E1", "J"),
        ]}
      />
      <p>{p("computed.real")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FranckhertzTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LeftView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.light")}</p>
    </>
  );
}
