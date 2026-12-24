/**
 * The text below the cricket thermometer's play: `CricketModel`, `CricketComputed`, `CricketTrick`.
 *
 * Apart from `cricket-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `cricket-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { RecipeView } from "./cricket-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.cricket.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The straight line, and the same line read backwards: the recipe. */
function LineEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`N = k\,(T - T_0)`}
        reads={m("line")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "1/min" },
          { tex: "k", meaning: s("k"), unit: "1/(min·°C)" },
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`T = n + T_0 \qquad \left(t = \frac{60}{k}\right)`}
        reads={m("back")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "n", meaning: s("n") },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "k", meaning: s("k"), unit: "1/(min·°C)" },
        ]}
      />
    </>
  );
}

export function CricketModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <LineEquations />
      <Equation
        tex={String.raw`Q_{10} = \frac{N(T + 10)}{N(T)}`}
        reads={m("factor")}
        symbols={[
          { tex: "Q_{10}", meaning: s("Q") },
          { tex: "N", meaning: s("N"), unit: "1/min" },
          { tex: "T", meaning: s("T"), unit: "°C" },
        ]}
      />
      <p>{m("bend")}</p>
      <p>{m("others")}</p>
      <p>{m("dolbear")}</p>
      <p>{m("ends")}</p>
      <Linked text={m("reaction")} exhibit="reaction" />
      <Linked text={m("enzyme")} exhibit="enzyme" />
    </>
  );
}

export function CricketComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`n = \left\lfloor \frac{N\,t}{60} + \frac{1}{2} \right\rfloor`}
        reads={c("count")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "N", meaning: s("N"), unit: "1/min" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\lfloor\;\rfloor`, meaning: s("floor") },
        ]}
      />
      <Equation
        tex={String.raw`N_Q = N_{15}\;Q_{10}^{\,(T - 15)/10}`}
        reads={c("steady")}
        symbols={[
          { tex: "N_Q", meaning: s("Ns"), unit: "1/min" },
          { tex: "N_{15}", meaning: s("N15"), unit: "1/min" },
          { tex: "Q_{10}", meaning: s("Q") },
          { tex: "T", meaning: s("T"), unit: "°C" },
        ]}
      />
      <p>{c("lines")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CricketTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("celsius")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RecipeView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.cricket.recipe.caption")}
        </figcaption>
      </figure>
      <p>{w("coarse")}</p>
    </>
  );
}
