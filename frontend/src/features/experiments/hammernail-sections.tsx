/**
 * The text below the play of striking and pressing a nail: `HammernailModel`, `HammernailComputed`, `HammernailTrick`.
 *
 * Apart from `hammernail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hammernail-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./hammernail-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hammernail.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.hammernail.${key}`), symbol };
}

const LINKS = [
  ["hammer", "to_hammer"],
  ["karate", "to_karate"],
] as const;
const MEAN = String.raw`\bar R`;
const ETA = String.raw`\eta`;

export function HammernailModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\eta\,F\,s = ${MEAN}\,d \;\Rightarrow\; ${MEAN} = \eta\,F\,\frac{s}{d}`}
        reads={p("model.work")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("s", "s", "m"),
          symbol(MEAN, "Rm", "N"),
          symbol("d", "d", "m"),
          symbol(ETA, "eta"),
        ]}
      />
      <Equation
        tex={String.raw`\eta = \frac{M}{M + m}`}
        reads={p("model.share")}
        symbols={[symbol(ETA, "eta"), symbol("M", "M", "kg"), symbol("m", "m", "kg")]}
      />
      <Equation
        tex={String.raw`F\,s = \tfrac12\,M\,v^2 \;\Rightarrow\; v = \sqrt{\frac{2\,F\,s}{M}}`}
        reads={p("model.speed")}
        symbols={[symbol("F", "F", "N"), symbol("s", "s", "m"), symbol("M", "M", "kg"), symbol("v", "v", "m/s")]}
      />
      <p>{p("model.rough")}</p>
      {LINKS.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function HammernailComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} x \le 10:\;& R = 59\,x \\ x > 10:\;& R = 590 + 43\,(x - 10) \end{aligned}`}
        reads={p("computed.wood")}
        symbols={[symbol("R", "R", "N"), symbol("x", "x", "mm")]}
      />
      <Equation
        tex={String.raw`\int_0^{x_n} R\,\mathrm{d}x = n\,\eta\,F\,s`}
        reads={p("computed.depth")}
        symbols={[
          symbol("x_n", "xn", "m"),
          symbol("n", "n"),
          symbol("R", "R", "N"),
          symbol("x", "x", "m"),
          symbol(ETA, "eta"),
          symbol("F", "F", "N"),
          symbol("s", "s", "m"),
        ]}
      />
      <Equation
        tex={String.raw`(M + m)\,\frac{\mathrm{d}^2 x}{\mathrm{d}t^2} = -R(x)`}
        reads={p("computed.time")}
        symbols={[
          symbol("M", "M", "kg"),
          symbol("m", "m", "kg"),
          symbol("x", "x", "m"),
          symbol("t", "t", "s"),
          symbol("R", "R", "N"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HammernailTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.same")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.wood")}</p>
      <p>{p("sweet.time")}</p>
      <p>{p("sweet.hold")}</p>
    </>
  );
}
