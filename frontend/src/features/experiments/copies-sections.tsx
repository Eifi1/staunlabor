/**
 * The text below the play of the DNA copies: `CopiesModel`, `CopiesComputed`,
 * `CopiesTrick`.
 *
 * Apart from `copies-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `copies-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DilutionView, StartsView } from "./copies-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.copies.${part}.${key}`);
}

export function CopiesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`N_n = N_0\,(1 + e)^n`}
        reads={m("law")}
        symbols={[
          { tex: "N_n", meaning: s("Nn") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "e", meaning: s("e") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("law_numbers")}</p>
      <p>{m("place")}</p>
      <Equation
        tex={String.raw`K_n = 2^n - 2n`}
        reads={m("short")}
        symbols={[
          { tex: "K_n", meaning: s("Kn") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("short_why")}</p>
      <Equation
        tex={String.raw`n_L = \frac{\ln(N_L/N_0)}{\ln(1 + e)}`}
        reads={m("light")}
        symbols={[
          { tex: "n_L", meaning: s("nL") },
          { tex: "N_L", meaning: s("NL") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("light_numbers")}</p>
      <Equation
        tex={String.raw`\Delta n = \frac{\ln 10}{\ln(1 + e)}`}
        reads={m("tenfold")}
        symbols={[
          { tex: String.raw`\Delta n`, meaning: s("dn") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("few")}</p>
    </>
  );
}

export function CopiesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`N_{n+1} = N_n + e\left(1 - \frac{N_n - N_0}{P}\right)N_n`}
        reads={c("step")}
        symbols={[
          { tex: "N_n", meaning: s("Nn") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "e", meaning: s("e") },
          { tex: "P", meaning: s("P") },
        ]}
      />
      <Equation
        tex={String.raw`P = c\,V\,N_\mathrm{A}`}
        reads={c("pairs")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "c", meaning: s("c"), unit: "mol/l" },
          { tex: "V", meaning: s("V"), unit: "l" },
          { tex: String.raw`N_\mathrm{A}`, meaning: s("NA"), unit: "1/mol" },
        ]}
      />
      <p>{c("found")}</p>
      <p>{c("measured")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DilutionView />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
      <p>{c("measured_numbers")}</p>
      <p>{c("rule")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CopiesTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("needle")}</p>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StartsView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
    </>
  );
}
