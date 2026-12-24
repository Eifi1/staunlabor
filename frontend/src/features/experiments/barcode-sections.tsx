/**
 * The text below the play on the bar code: `BarcodeModel`, `BarcodeComputed`,
 * `BarcodeTrick`.
 *
 * Apart from `barcode-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `barcode-views.tsx` the
 * drawing that stands here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { StepsView } from "./barcode-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.barcode.${part}.${key}`);
};

export function BarcodeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S = x_1 + 3x_2 + x_3 + 3x_4 + \dots \\ {} + x_{11} + 3x_{12} + x_{13} = 10\,k \end{gathered}`}
        reads={m("sum")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "x_1, \\dots, x_{13}", meaning: s("x") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`\Delta S = w\,d, \qquad w \in \{1, 3\}`}
        reads={m("digit")}
        symbols={[
          { tex: "\\Delta S", meaning: s("dS") },
          { tex: "w", meaning: s("w") },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <Equation
        tex={String.raw`|\Delta S| = (3 - 1)\,|a - b| = 2\,|a - b|`}
        reads={m("swap")}
        symbols={[
          { tex: "\\Delta S", meaning: s("dS") },
          { tex: "a, b", meaning: s("ab") },
        ]}
      />
      <p>{m("two")}</p>
      <p>{m("often")}</p>
      <p>{m("bars")}</p>
      <p>{m("first")}</p>
    </>
  );
}

export function BarcodeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("all")}</p>
      <Equation
        tex={String.raw`10x_1 + 9x_2 + \dots + 2x_9 + x_{10} = 11\,k`}
        reads={c("isbn")}
        symbols={[
          { tex: "x_1, \\dots, x_{10}", meaning: s("x10") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`Z = 97\,k + 1`}
        reads={c("iban")}
        symbols={[
          { tex: "Z", meaning: s("Z") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{c("luhn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: 3 and 10 have nothing in common, 2 and 10 do. */
export function BarcodeTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("last")}</p>
      <p>{w("three")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StepsView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("swap")}</p>
      <p>{w("where")}</p>
    </>
  );
}
