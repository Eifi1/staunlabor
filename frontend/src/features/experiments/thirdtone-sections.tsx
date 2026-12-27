/**
 * The text below the third tone's play: `ThirdtoneModel`, `ThirdtoneComputed`, `ThirdtoneTrick`.
 *
 * Apart from `thirdtone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `thirdtone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BendView } from "./thirdtone-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.thirdtone.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.thirdtone.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function ThirdtoneModel() {
  const { p, symbol } = useWords();
  const lower = symbol("f_1", "f1", "Hz");
  const upper = symbol("f_2", "f2", "Hz");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} y &= x + a\,x^2 \\ x &= A\cos 2\pi f_1 t \\ &\quad + A\cos 2\pi f_2 t \end{aligned}`}
        reads={p("model.line")}
        symbols={[
          symbol("x", "x"),
          symbol("y", "y"),
          symbol("a", "a"),
          symbol("A", "A"),
          lower,
          upper,
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} a\,x^2 &= aA^2\cos 2\pi(f_2 - f_1)t \\ &\quad + \dots \\ f_D &= f_2 - f_1 \end{aligned}`}
        reads={p("model.difference")}
        symbols={[symbol("f_D", "fD", "Hz")]}
      />
      <p>{p("model.other")}</p>
      <Equation
        tex={String.raw`\begin{aligned} y &= x - b\,x^3 \\ f_K &= \lvert 2f_1 - f_2\rvert \end{aligned}`}
        reads={p("model.cubic")}
        symbols={[symbol("b", "b"), symbol("f_K", "fK", "Hz"), lower, upper]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L_D &= 2L - 100 + 20\,\log_{10} 0.15 \\ L_K &= 3L - 200 + 20\,\log_{10} 0.05 \end{aligned}`}
        reads={p("model.level")}
        symbols={[symbol("L", "L", "dB"), symbol("L_D", "LD", "dB"), symbol("L_K", "LK", "dB")]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.ear")}</p>
      <p>{p("model.elsewhere")}</p>
      <p>
        {p("model.to_missing")} <ExhibitLink to="missingtone" />
      </p>
    </>
  );
}

export function ThirdtoneComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`c = 1200\,\log_2\frac{f_3}{2^n f}`}
        reads={p("computed.cents")}
        symbols={[symbol("c", "c", "ct"), symbol("f_3", "f3", "Hz"), symbol("f", "f", "Hz"), symbol("n", "n")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ThirdtoneTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <BendView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.swell")}</p>
      <p>{p("sweet.tuning")}</p>
      <p>
        {p("sweet.to_beats")} <ExhibitLink to="beats" />
      </p>
    </>
  );
}
