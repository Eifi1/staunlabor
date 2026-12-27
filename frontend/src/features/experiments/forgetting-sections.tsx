/**
 * The text below the play of how fast one forgets: `ForgettingModel`, `ForgettingComputed`, `ForgettingTrick`.
 *
 * Apart from `forgetting-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `forgetting-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BestChart, CurvesChart } from "./forgetting-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.forgetting.${part}.${key}`);
}

export function ForgettingTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CurvesChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("late")}</p>
      <p>
        {w("sevendigits")}{" "}
        <TextLink href={exhibitEntry("sevendigits").path}>{t("experiments.exhibits.sevendigits.title")}</TextLink>
      </p>
    </>
  );
}

export function ForgettingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("saved")}</p>
      <Equation
        tex={String.raw`Q = \frac{1.84}{(\log_{10} t)^{1.25} + 1.84}`}
        reads={m("saved_reads")}
        symbols={[
          { tex: "Q", meaning: s("Q") },
          { tex: "t", meaning: s("t"), unit: "min" },
        ]}
      />
      <p>{m("saved_numbers")}</p>
      <p>{m("surface")}</p>
      <Equation
        tex={String.raw`P = A\,(b\,T + 1)^{-R}`}
        reads={m("known_reads")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: "A", meaning: s("A") },
          { tex: "R", meaning: s("R") },
          { tex: "b", meaning: s("b"), unit: "1/d" },
        ]}
      />
      <Equation
        tex={String.raw`A = p + (1 - p)\,e^{-a\,g}`}
        reads={m("fresh_reads")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "g", meaning: s("g"), unit: "d" },
          { tex: "p", meaning: s("p") },
          { tex: "a", meaning: s("a"), unit: "1/d" },
        ]}
      />
      <Equation
        tex={String.raw`R = 1 + c\,\bigl[\ln(g + 1) - d\bigr]^2`}
        reads={m("rate_reads")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "g", meaning: s("g"), unit: "d" },
          { tex: "c, d", meaning: s("cd") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function ForgettingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("measured")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BestChart />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
      <p>{c("best")}</p>
      <Equation
        tex={String.raw`T_{1/2} = \frac{(2A)^{1/R} - 1}{b}`}
        reads={c("half_reads")}
        symbols={[
          { tex: "T_{1/2}", meaning: s("half"), unit: "d" },
          { tex: "A", meaning: s("A") },
          { tex: "R", meaning: s("R") },
          { tex: "b", meaning: s("b"), unit: "1/d" },
        ]}
      />
      <Equation
        tex={String.raw`T_\times = \frac{A^{1/(R - R_0)} - 1}{b}`}
        reads={c("overtakes_reads")}
        symbols={[
          { tex: String.raw`T_\times`, meaning: s("cross"), unit: "d" },
          { tex: "A, R", meaning: s("AR") },
          { tex: "R_0", meaning: s("R0") },
          { tex: "b", meaning: s("b"), unit: "1/d" },
        ]}
      />
      <p>{c("misses")}</p>
      <p>{c("fixed_date")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
