/**
 * The text below the play of what others do not see: `ColourblindModel`, `ColourblindComputed`, `ColourblindTrick`.
 *
 * Apart from `colourblind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `colourblind-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LinesView } from "./colourblind-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.colourblind.${part}.${key}`);
}

function ToExhibit({ exhibit }: { exhibit: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>;
}

export function ColourblindModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L_N &= L_G + d\,L_0 \\ M_N &= M_G \\ S_N &= S_G \end{aligned}`}
        reads={m("line")}
        symbols={[
          { tex: "L, M, S", meaning: s("LMS") },
          { tex: "N, G", meaning: s("NG") },
          { tex: "d", meaning: s("d") },
          { tex: "L_0", meaning: s("L0") },
        ]}
      />
      <p>{m("plane")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L' &= 2.023\,M - 2.526\,S \\ M' &= 0.494\,L + 1.248\,S \end{aligned}`}
        reads={m("stands")}
        symbols={[
          { tex: "L'", meaning: s("Lp") },
          { tex: "M'", meaning: s("Mp") },
          { tex: "L, M, S", meaning: s("LMS") },
        ]}
      />
      <p>{m("inherit")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m &= p + q \\ w &= p^2 + q^2 \\ c &= 2\,p\,q \end{aligned}`}
        reads={m("shares")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "w", meaning: s("w") },
          { tex: "c", meaning: s("c") },
          { tex: "p", meaning: s("p") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{m("milder")}</p>
      <p>
        {m("to_metamer")} <ToExhibit exhibit="metamer" />
      </p>
      <p>
        {m("to_peas")} <ToExhibit exhibit="peas" />
      </p>
    </>
  );
}

export function ColourblindComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= 17.88\,R + 43.52\,G \\ &\quad + 4.12\,B \\ M &= 3.46\,R + 27.16\,G \\ &\quad + 3.87\,B \\ S &= 0.03\,R + 0.18\,G \\ &\quad + 1.47\,B \end{aligned}`}
        reads={c("cones")}
        symbols={[
          { tex: "L, M, S", meaning: s("LMS") },
          { tex: "R, G, B", meaning: s("RGB") },
        ]}
      />
      <Equation
        tex={String.raw`n = 255 \cdot R^{1/2.2}`}
        reads={c("stored")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <p>{c("dots")}</p>
      <p>{c("people")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ColourblindTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LinesView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("sees")}</p>
      <p>{w("brightness")}</p>
      <p>{w("women")}</p>
    </>
  );
}
