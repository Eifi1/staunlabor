/**
 * The text below the falling cabins' play: `WeightlessModel`, `WeightlessComputed`, `WeightlessTrick`.
 *
 * Apart from `weightless-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `weightless-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/weightless";
import { HeightChart } from "./weightless-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.weightless.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.weightless.${key}`), symbol };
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

/** What the floor pushes with, and how much of gravity is left at a height. */
function ScaleEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`N = m\,(g - a)`}
        reads={p("model.push")}
        symbols={[symbol("N", "N", "N"), symbol("m", "m", "kg"), symbol("g", "g", "m/s²"), symbol("a", "a", "m/s²")]}
      />
      <p>{p("model.lift_numbers")}</p>
      <Equation
        tex={String.raw`g(h) = \frac{GM}{(R + h)^2}`}
        reads={p("model.gravity")}
        symbols={[symbol("g", "g", "m/s²"), symbol("GM", "GM", "m³/s²"), symbol("R", "R", "m"), symbol("h", "h", "m")]}
      />
      <p>{p("model.gravity_numbers")}</p>
    </>
  );
}

/** The two ways to fall for longer: round the Earth, and on an arc. */
function FallEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`a = \frac{v^2}{R + h}, \qquad v_0 = \sqrt{\frac{GM}{R + h}}`}
        reads={p("model.orbit")}
        symbols={[
          symbol("a", "a", "m/s²"),
          symbol("v", "v", "m/s"),
          symbol("v_0", "v0", "m/s"),
          symbol("GM", "GM", "m³/s²"),
          symbol("R", "R", "m"),
          symbol("h", "h", "m"),
        ]}
      />
      <p>{p("model.orbit_numbers")}</p>
      <Linked text={p("model.orbit_link")} exhibit="orbit" />
      <Equation
        tex={String.raw`T = \frac{2\,w}{g}`}
        reads={p("model.arc")}
        symbols={[symbol("T", "T", "s"), symbol("w", "w", "m/s"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.arc_numbers")}</p>
    </>
  );
}

export function WeightlessModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <ScaleEquations />
      <FallEquations />
      <Equation
        tex={String.raw`a_\text{r} = \frac{3\,GM}{(R + h)^3}\,z`}
        reads={p("model.rest")}
        symbols={[
          symbol(String.raw`a_\text{r}`, "ar", "m/s²"),
          symbol("GM", "GM", "m³/s²"),
          symbol("R", "R", "m"),
          symbol("h", "h", "m"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.rest_numbers")}</p>
    </>
  );
}

export function WeightlessComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a(t) = \begin{cases} -0.8\,g & t < t_1 \\ g & t_1 \le t < t_1 + T \\ -0.8\,g & t \ge t_1 + T \end{cases} \\[1ex] t_1 = \frac{w}{0.8\,g} \end{gathered}`}
        reads={p("computed.phases")}
        symbols={[
          symbol("a", "a", "m/s²"),
          symbol("t", "t", "s"),
          symbol("t_1", "t1", "s"),
          symbol("T", "T", "s"),
          symbol("w", "w", "m/s"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("computed.pace")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.felt")} exhibit="sinking" />
    </>
  );
}

export function WeightlessTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.around")}</p>
      <p>{p("sweet.height")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeightChart shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">{p("height.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
