/**
 * The text below the play of a thread out of a beaker: `PolymerModel`, `PolymerComputed`,
 * `PolymerTrick`.
 *
 * Apart from `polymer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `polymer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./polymer-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.polymer.${part}.${key}`);
}

/** Carothers' count, Flory's spread, and what a missing hand does. */
function ChainEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\bar X = \frac{N_0}{N} = \frac{1}{1 - p}`}
        reads={m("count")}
        symbols={[
          { tex: String.raw`\bar X`, meaning: s("X") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "N", meaning: s("N") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <Equation
        tex={String.raw`P_n = p^{\,n-1}\,(1 - p)`}
        reads={m("spread")}
        symbols={[
          { tex: "P_n", meaning: s("Pn") },
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("spread_numbers")}</p>
      <Equation
        tex={String.raw`\bar X = \frac{1 + r}{1 + r - 2\,r\,p} \;\le\; \frac{1 + r}{1 - r}`}
        reads={m("excess")}
        symbols={[
          { tex: String.raw`\bar X`, meaning: s("X") },
          { tex: "r", meaning: s("r") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("excess_numbers")}</p>
    </>
  );
}

/** The net of three-handed molecules. */
function NetEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("net_intro")}</p>
      <Equation
        tex={String.raw`p_\mathrm{c} = \frac{1}{\sqrt{r\,(1 + \rho)}}`}
        reads={m("net")}
        symbols={[
          { tex: String.raw`p_\mathrm{c}`, meaning: s("pc") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\rho`, meaning: s("rho") },
        ]}
      />
      <p>{m("net_numbers")}</p>
      <p>{m("net_measured")}</p>
    </>
  );
}

export function PolymerModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ChainEquations />
      <NetEquation />
    </>
  );
}

export function PolymerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("draw")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a = 1 - q + q\left(\rho\,a^2 + (1 - \rho)\,a\right) \\ \Rightarrow\; a = \frac{1 - q}{\rho\,q}, \quad q = r\,p^2 \end{gathered}`}
        reads={c("share")}
        symbols={[
          { tex: "a", meaning: s("a") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "r", meaning: s("r") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{c("share_numbers")}</p>
      <p>{c("mark")}</p>
      <p>{c("film")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PolymerTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("count")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.polymer.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("thread")}</p>
      <p>{w("wax")}</p>
      <p>{w("factory")}</p>
    </>
  );
}
