/**
 * The text below the play on the steps that turn into music: `NumbersoundModel`, `NumbersoundComputed`, `NumbersoundTrick`. The page
 * holds the state and the play, `numbersound-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WorthView } from "./numbersound-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.numbersound.${part}.${key}`);
}

export function NumbersoundModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} V = \frac{U}{2^n}\,D \\[4pt] D = \sum_{k=0}^{n-1} b_k\,2^k \end{gathered}`}
        reads={m("voltage")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "n", meaning: s("n") },
          { tex: "D", meaning: s("D") },
          { tex: "b_k", meaning: s("b") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("rounding")}</p>
      <Equation
        tex={String.raw`L \approx 1.761 + 6.02\,n`}
        reads={m("rule")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("decibels")}</p>
      <Equation
        tex={String.raw`\Delta V = U\,\frac{1 - (1 + \varepsilon)(1 - 2^{1-n})}{2 + \varepsilon}`}
        reads={m("crossing")}
        symbols={[
          { tex: String.raw`\Delta V`, meaning: s("jump"), unit: "V" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`\varepsilon`, meaning: s("off") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("off")}</p>
      <p>{m("covox")}</p>
    </>
  );
}

export function NumbersoundComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("folded")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v' = \frac{v\,s + b\,U\,r}{r + s} \\[4pt] r' = \frac{r\,s}{r + s} + R \end{gathered}`}
        reads={c("fold")}
        symbols={[
          { tex: "v,\\,v'", meaning: s("v"), unit: "V" },
          { tex: "r,\\,r'", meaning: s("r"), unit: "Ω" },
          { tex: "s", meaning: s("s"), unit: "Ω" },
          { tex: "b", meaning: s("b1") },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <p>{c("tone")}</p>
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NumbersoundTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  const link = (exhibit: "sampling" | "loudspeaker" | "adder") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{w("answer")}</p>
      <Equation
        tex={String.raw`\frac{2R\cdot 2R}{2R + 2R} + R = 2R`}
        reads={w("same")}
        symbols={[{ tex: "R", meaning: s("R"), unit: "Ω" }]}
      />
      <p>{w("halves")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WorthView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.numbersound.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("worth")}</p>
      <p>
        {w("links")} {link("sampling")}, {link("loudspeaker")}, {link("adder")}
      </p>
    </>
  );
}
