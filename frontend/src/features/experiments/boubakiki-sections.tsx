/**
 * The text below the play of "Which one is Bouba?": `BoubakikiModel`, `BoubakikiComputed`, `BoubakikiTrick`. The page holds the survey,
 * `boubakiki-game.tsx` the game, `boubakiki-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CornersView } from "./boubakiki-views";
import { exhibitEntry } from "./exhibits";
import { deal } from "./simulate/boubakiki";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.boubakiki.${part}.${key}`);
}

export function BoubakikiModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("survey")}</p>
      <p>{m("guessing")}</p>
      <Equation
        tex={String.raw`P = \sum_{i=k}^{n} \binom{n}{i}\,p^i\,(1-p)^{n-i}`}
        reads={m("tail")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k") },
          { tex: "p", meaning: s("p") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("languages")}</p>
      <p>{m("quarter")}</p>
      <Equation
        tex={String.raw`p = \tfrac12\cdot\tfrac12 = \tfrac14`}
        reads={m("apart")}
        symbols={[{ tex: "p", meaning: s("p") }]}
      />
      <p>{m("limits")}</p>
      <p>{m("letters")}</p>
    </>
  );
}

export function BoubakikiComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("bars")}</p>
      <Equation
        tex={String.raw`P_{i+1} = P_i\,\frac{n-i}{i+1}\cdot\frac{p}{1-p}`}
        reads={c("step")}
        symbols={[
          { tex: "P_i", meaning: s("Pi") },
          { tex: "i", meaning: s("i") },
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{c("data")}</p>
      <p>{c("game")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BoubakikiTrick({ seed }: { seed: number }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  const corners = useMemo(() => deal(seed)[0].corners, [seed]);
  const link = (exhibit: "vowels" | "drum" | "runs") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <p>{w("animals")}</p>
      <p>{w("corners")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <CornersView corners={corners} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\begin{aligned} q(t) &= (1-t)^2 M_1 \\ &\quad + 2t(1-t)\,E + t^2 M_2 \end{aligned}`}
        reads={w("curve")}
        symbols={[
          { tex: "q(t)", meaning: s("q") },
          { tex: "t", meaning: s("t") },
          { tex: "E", meaning: s("E") },
          { tex: "M_1,\\,M_2", meaning: s("M") },
        ]}
      />
      <p>
        {w("links")} {link("vowels")}, {link("drum")}, {link("runs")}
      </p>
    </>
  );
}
