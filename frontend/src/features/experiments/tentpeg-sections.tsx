/**
 * The text below the tent peg's play: `TentpegModel`, `TentpegComputed`, `TentpegTrick`.
 *
 * Apart from `tentpeg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `tentpeg-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { figures, type Peg, type Pitch } from "./simulate/tentpeg";
import { ForcesView, LeanChart } from "./tentpeg-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tentpeg.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.tentpeg.${key}`), symbol };
}

export function TentpegModel({ pitch }: { pitch: Pitch | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = \frac{H}{\cos\beta}`}
        reads={p("model.pull")}
        symbols={[symbol("T", "T", "N"), symbol("H", "H", "N"), symbol(String.raw`\beta`, "beta", "°")]}
      />
      <p>{p("model.parts_intro")}</p>
      {pitch && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ForcesView pitch={pitch} shown={figures(pitch)} />
          <figcaption className="text-center text-caption text-muted">{p("model.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\begin{aligned} T_a &= T\,\sin(\beta - \alpha) \\ T_b &= T\,\cos(\beta - \alpha) \end{aligned}`}
        reads={p("model.parts")}
        symbols={[
          symbol("T_a", "Ta", "N"),
          symbol("T_b", "Tb", "N"),
          symbol("T", "T", "N"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.twice")}</p>
    </>
  );
}

export function TentpegComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \left(\frac{T_a}{A\,\cos\alpha}\right)^2 \\ {}+ \left(\frac{T_b}{B\,\cos\alpha}\right)^2 = 1 \end{gathered}`}
        reads={p("computed.both")}
        symbols={[
          symbol("T_a", "Ta", "N"),
          symbol("T_b", "Tb", "N"),
          symbol("A", "A", "N"),
          symbol("B", "B", "N"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("computed.compared")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tan\alpha^* = \frac{(a - b)\,\sin\beta\,\cos\beta}{a\,\cos^2\beta + b\,\sin^2\beta} \\ a = \frac{1}{A^2}, \quad b = \frac{1}{B^2} \end{gathered}`}
        reads={p("computed.best")}
        symbols={[
          symbol(String.raw`\alpha^*`, "best", "°"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol("A", "A", "N"),
          symbol("B", "B", "N"),
          symbol("a", "a", "1/N²"),
          symbol("b", "b", "1/N²"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TentpegTrick({ peg }: { peg: Peg | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {peg && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LeanChart peg={peg} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.disagree")}</p>
      <p>{p("sweet.line")}</p>
      <p>
        {p("sweet.washing")}{" "}
        <TextLink href={exhibitEntry("clothesline").path}>{t("experiments.exhibits.clothesline.title")}</TextLink>
      </p>
    </>
  );
}
