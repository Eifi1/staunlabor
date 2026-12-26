/**
 * The text below the play of "Nine numbers draw the outlines": `EdgedetectModel`, `EdgedetectComputed`, `EdgedetectTrick`.
 *
 * Apart from `edgedetect-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `edgedetect-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { DiscView } from "./edgedetect-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.edgedetect.${part}.${key}`);
}

/** A sentence that leads to another exhibit. */
function Onward({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function EdgedetectModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const answer = { tex: "g", meaning: s("g") };
  const weight = { tex: "w_{ij}", meaning: s("w") };
  const grey = { tex: "f", meaning: s("f") };
  const divisor = { tex: "d", meaning: s("d") };
  const across = { tex: "G_x", meaning: s("Gx") };
  const down = { tex: "G_y", meaning: s("Gy") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} g(x,y) &= \frac{1}{d} \sum_{i,j} w_{ij} \\ &\quad \cdot f(x+i,\, y+j) \end{aligned}`}
        reads={m("sum")}
        symbols={[
          answer,
          { tex: String.raw`x,\ y`, meaning: s("xy") },
          { tex: String.raw`i,\ j`, meaning: s("ij") },
          weight,
          grey,
          divisor,
        ]}
      />
      <p>{m("tone")}</p>
      <Equation
        tex={String.raw`\sum_{i,j} w_{ij} = 0 \;\Rightarrow\; g = 0`}
        reads={m("nought")}
        symbols={[weight, answer]}
      />
      <p>{m("difference")}</p>
      <Equation
        tex={String.raw`G_x:\ \frac{1}{4} \begin{pmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{pmatrix}`}
        reads={m("upright")}
        symbols={[across]}
      />
      <p>{m("turned")}</p>
      <Equation
        tex={String.raw`G = \sqrt{G_x^2 + G_y^2}`}
        reads={m("both")}
        symbols={[{ tex: "G", meaning: s("G") }, across, down]}
      />
      <p>{m("grain")}</p>
      <Equation
        tex={String.raw`r = \frac{1}{d} \sqrt{\sum_{i,j} w_{ij}^2}`}
        reads={m("gain")}
        symbols={[{ tex: "r", meaning: s("r") }, divisor, weight]}
      />
      <p>{m("compare")}</p>
    </>
  );
}

export function EdgedetectComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("pictures")}</p>
      <p>{c("drawn")}</p>
      <p>{c("turn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EdgedetectTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <DiscView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("limits")}</p>
      <p>{w("network")}</p>
      <Onward words={w("perceptron_link")} to="perceptron" />
      <p>{w("cat")}</p>
      <Onward words={w("machbands_link")} to="machbands" />
    </>
  );
}
