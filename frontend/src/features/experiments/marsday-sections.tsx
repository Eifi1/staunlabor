/**
 * The text below the page on Mars time: `MarsdayModel`, `MarsdayComputed`, `MarsdayTrick`. The page holds the state and the play,
 * `marsday-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CountView } from "./marsday-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.marsday.${part}.${key}`);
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

/** How much longer a sol is, what that makes of the shift, and when it is round. */
function ShiftEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const DELTA = { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "min" };
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \Delta = S - D \\ = 88775.244\ \text{s} - 86400\ \text{s} \\ = 39\ \text{min}\ 35\ \text{s} \end{gathered}`}
        reads={m("drift")}
        symbols={[DELTA, { tex: "S", meaning: s("S"), unit: "s" }, { tex: "D", meaning: s("D"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`t_N = t_0 + N\,\Delta \pmod{24\ \text{h}}`}
        reads={m("slides")}
        symbols={[
          { tex: "t_N", meaning: s("tN"), unit: "h" },
          { tex: "t_0", meaning: s("t0"), unit: "h" },
          { tex: "N", meaning: s("N") },
          DELTA,
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} N_U = \frac{D}{\Delta} = 36.4 \\ T_U = N_U\,S = 37.4\ \text{d} \end{gathered}`}
        reads={m("round")}
        symbols={[{ tex: "N_U", meaning: s("NU") }, { tex: "T_U", meaning: s("TU"), unit: "d" }, DELTA]}
      />
    </>
  );
}

export function MarsdayModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <ShiftEquations />
      <p>{m("diary")}</p>
      <p>{m("body")}</p>
      <p>{m("turning")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S = R\,\frac{J + 1}{J} \\ R = 24\ \text{h}\ 37\ \text{min}\ 23\ \text{s} \\ J = 668.6 \end{gathered}`}
        reads={m("sol")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "s" },
          { tex: "R", meaning: s("R"), unit: "s" },
          { tex: "J", meaning: s("J") },
        ]}
      />
      <Linked text={m("jetlag")} exhibit="jetlag" />
      <Linked text={m("mars")} exhibit="mars" />
      <Linked text={m("analemma")} exhibit="analemma" />
    </>
  );
}

export function MarsdayComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("clock")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M = \frac{J_D - 2451549.5}{1.0274912517} \\ {} + 44796 - 0.0009626 \end{gathered}`}
        reads={c("count")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: "J_D", meaning: s("JD"), unit: "d" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} x = M + \frac{\Lambda}{360°} - M_0 \\ N = \lfloor x\rfloor, \quad h = 24\,(x - N) \end{gathered}`}
        reads={c("place")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\Lambda`, meaning: s("Lambda"), unit: "°" },
          { tex: "M_0", meaning: s("M0") },
          { tex: "N", meaning: s("N") },
          { tex: "h", meaning: s("h"), unit: "h" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MarsdayTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("hours")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CountView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}
