/**
 * The text below the clothes line's play: `ClotheslineModel`, `ClotheslineComputed`, `ClotheslineTrick`.
 *
 * Apart from `clothesline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `clothesline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PullChart, TrianglesView } from "./clothesline-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Line } from "./simulate/clothesline";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.clothesline.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.clothesline.${key}`), symbol };
}

export function ClotheslineModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = \frac{F}{2\,\sin\theta}`}
        reads={p("model.slope")}
        symbols={[symbol("T", "T", "N"), symbol("F", "F", "N"), symbol(String.raw`\theta`, "theta", "°")]}
      />
      <p>{p("model.sag_intro")}</p>
      <Equation
        tex={String.raw`T \approx \frac{F\,L}{4\,s}`}
        reads={p("model.sag")}
        symbols={[symbol("T", "T", "N"), symbol("F", "F", "N"), symbol("L", "L", "m"), symbol("s", "s", "m")]}
      />
      <p>{p("model.posts")}</p>
      <p>{p("model.sideways")}</p>
    </>
  );
}

export function ClotheslineComputed({ line }: { line: Line | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T &= T_0 + (K + T_0)\left(\frac{\ell}{L} - 1\right) \\ \ell &= \sqrt{L^2 + 4\,s^2} \end{aligned}`}
        reads={p("computed.stretch")}
        symbols={[
          symbol("T", "T", "N"),
          symbol("T_0", "T0", "N"),
          symbol("K", "K", "N"),
          symbol(String.raw`\ell`, "l", "m"),
          symbol("L", "L", "m"),
          symbol("s", "s", "m"),
        ]}
      />
      {line && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart line={line} shown={figures(line)} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("computed.solved")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ClotheslineTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrianglesView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.halves")}</p>
      <p>{p("sweet.bare")}</p>
      <p>{p("sweet.stretch")}</p>
      <p>
        {p("sweet.rope")}{" "}
        <TextLink href={exhibitEntry("suspension").path}>{t("experiments.exhibits.suspension.title")}</TextLink>
      </p>
    </>
  );
}
