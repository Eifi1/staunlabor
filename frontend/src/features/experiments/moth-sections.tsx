/**
 * The text below the play of the moth that turned black: `MothModel`,
 * `MothComputed`, `MothTrick`.
 *
 * Apart from `moth-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `moth-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { RaceView } from "./moth-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.moth.${part}.${key}`);
}

export function MothModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`D = 1 - p^2`}
        reads={m("seen")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <Equation
        tex={String.raw`q' = \frac{w\,q}{w + (1 - w)\,p^2}`}
        reads={m("step")}
        symbols={[
          { tex: "q'", meaning: s("q1") },
          { tex: "q", meaning: s("q") },
          { tex: "p", meaning: s("p") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{m("haldane")}</p>
      <Equation
        tex={String.raw`h = \frac{2\,p}{1 + p}`}
        reads={m("hidden")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("hidden_numbers")}</p>
      <Equation
        tex={String.raw`p_\mathrm{R}^2 = \frac{m\,w}{w - 1}`}
        reads={m("floor")}
        symbols={[
          { tex: String.raw`p_\mathrm{R}^2`, meaning: s("pR") },
          { tex: "m", meaning: s("m") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{m("floor_numbers")}</p>
      <p>{m("birds")}</p>
      <p>{m("dispute")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function MothComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q_{n+1} = (1 - m)\,\frac{w\,q_n}{w + (1 - w)\,(1 - q_n)^2}`}
        reads={c("year")}
        symbols={[
          { tex: "q_n", meaning: s("qn") },
          { tex: "m", meaning: s("m") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{c("curve")}</p>
      <Equation
        tex={String.raw`A = \sqrt{\tfrac{1}{40}\sum (D - Z)^2}`}
        reads={c("misfit")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "D", meaning: s("D") },
          { tex: "Z", meaning: s("Z") },
        ]}
      />
      <p>{c("fit")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MothTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("eyes")}</p>
      <p>{w("race")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RaceView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("back")}</p>
    </>
  );
}
