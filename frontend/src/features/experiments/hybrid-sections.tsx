/**
 * The text below the play of the picture that changes with distance: `HybridModel`, `HybridComputed`,
 * `HybridTrick`.
 *
 * Apart from `hybrid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hybrid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RecipeView } from "./hybrid-views";
import type { Setup } from "./simulate/hybrid";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hybrid.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hybrid.${key}`), symbol };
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

export function HybridModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} H &= I_1\,G_1 + I_2\,(1 - G_2) \\ G_i(k) &= 2^{-(k/k_i)^2} \end{aligned}`}
        reads={p("model.recipe")}
        symbols={[
          symbol("H", "H"),
          symbol("I_1, I_2", "I"),
          symbol("G_1, G_2", "G"),
          symbol("k", "k"),
          symbol("k_1, k_2", "ki"),
        ]}
      />
      <Linked text={p("model.pixels_link")} exhibit="pixels" />
      <Equation
        tex={String.raw`V = 2\arctan\frac{S}{2D}, \qquad f = \frac{k}{V}`}
        reads={p("model.angle")}
        symbols={[
          symbol("V", "V", "°"),
          symbol("S", "S", "m"),
          symbol("D", "D", "m"),
          symbol("k", "k"),
          symbol("f", "f", "1/°"),
        ]}
      />
      <p>{p("model.angle_numbers")}</p>
      <Equation
        tex={String.raw`A(f) = 2.6\,(0.0192 + 0.114\,f)\,e^{-(0.114\,f)^{1.1}}`}
        reads={p("model.eye")}
        symbols={[symbol("A", "A"), symbol("f", "f", "1/°")]}
      />
      <p>{p("model.eye_numbers")}</p>
      <p>{p("model.other_eyes")}</p>
      <Linked text={p("model.hermann_link")} exhibit="hermann" />
    </>
  );
}

export function HybridComputed() {
  const { p, symbol } = useWords();
  const contrasts = symbol("C_1, C_2", "C");
  return (
    <>
      <p>{p("computed.waves")}</p>
      <Equation
        tex={String.raw`\begin{aligned} C_1^2 &= \sum_k P_1(k)\,\big[G_1(k)\,A(k/V)\big]^2 \\ C_2^2 &= \sum_k P_2(k)\,\big[(1 - G_2(k))\,A(k/V)\big]^2 \end{aligned}`}
        reads={p("computed.contrast")}
        symbols={[
          contrasts,
          symbol("P_1, P_2", "P"),
          symbol("G_1, G_2", "G"),
          symbol("A", "A"),
          symbol("k", "k"),
          symbol("V", "V", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} C_1(V^*) = C_2(V^*) \\ D^* = \frac{S}{2\tan(V^*/2)} \end{gathered}`}
        reads={p("computed.swap")}
        symbols={[contrasts, symbol("V^*", "Vs", "°"), symbol("D^*", "Ds", "m"), symbol("S", "S", "m")]}
      />
      <p>{p("computed.own")}</p>
      <p>{p("computed.screen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HybridTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RecipeView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("recipe.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.away")}</p>
      <p>{p("sweet.thumb")}</p>
    </>
  );
}
