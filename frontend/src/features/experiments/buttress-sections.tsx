/**
 * The text below the flying buttress's play: `ButtressModel`, `ButtressComputed`, `ButtressTrick`.
 *
 * Apart from `buttress-page.tsx` (the size limits): the page holds the state and the play, `buttress-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TurnedChart } from "./buttress-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/buttress";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.buttress.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.buttress.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** What the arm brings, the line of thrust down the pier, and the grip under the push. */
function LineEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`V = \frac{G_B}{2} + H\,\frac{r}{\ell}`}
        reads={p("model.arm")}
        symbols={[
          symbol("V", "V", "kN"),
          symbol("G_B", "GB", "kN"),
          symbol("H", "H", "kN"),
          symbol("r", "r", "m"),
          symbol(String.raw`\ell`, "l", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned}N &= w\,b\,y + P + V \\ u\,N &= (w\,b\,y + P)\,\tfrac{b}{2} \\ &\quad + V\,b - H\,(y - y_0)\end{aligned}`}
        reads={p("model.line")}
        symbols={[
          symbol("N", "N", "kN"),
          symbol("w", "w", "kN/m²"),
          symbol("b", "b", "m"),
          symbol("y", "y", "m"),
          symbol("P", "P", "kN"),
          symbol("u", "u", "m"),
          symbol("y_0", "y0", "m"),
        ]}
      />
      <p>{p("model.line_numbers")}</p>
      <Linked text={p("model.to_arch")} exhibit="arch" />
      <Linked text={p("model.to_dome")} exhibit="dome" />
    </>
  );
}

export function ButtressModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <LineEquations />
      <p>{p("model.crack_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}N\,\frac{\mathrm{d}x}{\mathrm{d}y} &= \frac{w\,x^2}{2} - 3H \\ \frac{\mathrm{d}N}{\mathrm{d}y} &= w\,x\end{aligned}`}
        reads={p("model.crack")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("N", "N", "kN"),
          symbol("w", "w", "kN/m²"),
          symbol("H", "H", "kN"),
          symbol("y", "y", "m"),
        ]}
      />
      <p>{p("model.crack_numbers")}</p>
      <Equation
        tex={String.raw`H < \mu\,(w\,b\,y_0 + P + V)`}
        reads={p("model.slide")}
        symbols={[symbol(String.raw`\mu`, "mu")]}
      />
      <p>{p("model.loads")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function ButtressComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered}x = b - K\,(y - y_R) \\ K = \frac{3H - w\,b^2/2}{N_R}\end{gathered}`}
        reads={p("computed.straight")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("b", "b", "m"),
          symbol("K", "K"),
          symbol("y_R", "yR", "m"),
          symbol("N_R", "NR", "kN"),
          symbol("H", "H", "kN"),
          symbol("w", "w", "kN/m²"),
        ]}
      />
      <p>{p("computed.limit")}</p>
      <p>{p("computed.browser")}</p>
    </>
  );
}

export function ButtressTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.turned")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TurnedChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.outside")}</p>
      <p>{p("sweet.pinnacle")}</p>
    </>
  );
}
