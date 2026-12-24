/**
 * The text below the play of the isomers: `IsomersModel`, `IsomersComputed`, `IsomersTrick`.
 *
 * Apart from `isomers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `isomers-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CountView, SameView } from "./isomers-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.isomers.${part}.${key}`);
}

export function IsomersModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("arms")}</p>
      <Equation
        tex={String.raw`h = 4n - 2\,(n-1) = 2n + 2`}
        reads={m("hydrogen")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "h", meaning: s("h") },
        ]}
      />
      <p>{m("same")}</p>
      <p>{m("boiling")}</p>
      <Equation
        tex={String.raw`w = \sum_{i<j} d_{ij}`}
        reads={m("paths")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "d_{ij}", meaning: s("d") },
        ]}
      />
      <Equation
        tex={String.raw`t = t_0 - \frac{98}{n^2}\,(w_0 - w) - 5.5\,(p_0 - p)`}
        reads={m("wiener")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "°C" },
          { tex: "t_0,\\ w_0,\\ p_0", meaning: s("straight") },
          { tex: "n", meaning: s("n") },
          { tex: "w", meaning: s("w") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("fitted")}</p>
      <p>{m("history")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function IsomersComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("name")}</p>
      <p>{c("grow")}</p>
      <Equation
        tex={String.raw`R(x) = 1 + \frac{x}{6}\left(R(x)^3 + 3\,R(x)\,R(x^2) + 2\,R(x^3)\right)`}
        reads={c("branches")}
        symbols={[
          { tex: "R(x)", meaning: s("R") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`a = a_{\mathrm{C}} - a_{\mathrm{B}} + a_{\mathrm{S}}`}
        reads={c("rule")}
        symbols={[
          { tex: "a", meaning: s("a") },
          { tex: String.raw`a_{\mathrm{C}}`, meaning: s("a_atom") },
          { tex: String.raw`a_{\mathrm{B}}`, meaning: s("a_bond") },
          { tex: String.raw`a_{\mathrm{S}}`, meaning: s("a_same") },
        ]}
      />
      <p>{c("butane")}</p>
      <p>{c("both")}</p>
    </>
  );
}

export function IsomersTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("same")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SameView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.isomers.same_caption")}</figcaption>
      </figure>
      <p>{w("twice")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CountView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.isomers.chart.caption")}
        </figcaption>
      </figure>
      <p>{w("many")}</p>
      <p>{w("shape")}</p>
    </>
  );
}
