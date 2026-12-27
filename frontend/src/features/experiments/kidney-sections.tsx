/**
 * The text below the play on how a kidney cleans the blood: `KidneyModel`, `KidneyComputed`, `KidneyTrick`. The page holds the state and
 * the play, `kidney-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./kidney-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.kidney.${part}.${key}`);
}

/** The balance of the urea, the kidneys' share in it, and the half-life. */
function BalanceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`V\,\frac{\mathrm{d}c}{\mathrm{d}t} = G - (K + K_D)\,c`}
        reads={m("balance")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "L" },
          { tex: "c", meaning: s("c"), unit: "g/L" },
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "G", meaning: s("G"), unit: "g/d" },
          { tex: "K", meaning: s("K"), unit: "L/d" },
          { tex: "K_D", meaning: s("KD"), unit: "L/d" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} K = (1 - r)\,F, \qquad r = \frac{28}{53} \\[6pt] c_\infty = \frac{G}{K} \end{gathered}`}
        reads={m("clearance")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "L/d" },
          { tex: "F", meaning: s("F"), unit: "L/d" },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`c_\infty`, meaning: s("cinf"), unit: "g/L" },
          { tex: "G", meaning: s("G"), unit: "g/d" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`t_{1/2} = \frac{\ln 2 \cdot V}{K}`}
        reads={m("half")}
        symbols={[
          { tex: "t_{1/2}", meaning: s("half"), unit: "d" },
          { tex: "V", meaning: s("V"), unit: "L" },
          { tex: "K", meaning: s("K"), unit: "L/d" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["dose", "to_dose"],
    ["sugarcurve", "to_sugarcurve"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function KidneyModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("way")}</p>
      <p>{m("table")}</p>
      <BalanceEquations />
      <p>{m("one")}</p>
      <p>{m("dialysis")}</p>
      <Equation
        tex={String.raw`\frac{c_{\text{end}}}{c_{\text{start}}} \approx e^{-K_D\,T/V}`}
        reads={m("session")}
        symbols={[
          { tex: String.raw`c_{\text{start}},\ c_{\text{end}}`, meaning: s("ends"), unit: "g/L" },
          { tex: "K_D", meaning: s("KD"), unit: "L/d" },
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <p>{m("week")}</p>
      <Neighbours />
    </>
  );
}

export function KidneyComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} c(t + h) = c_\infty + \big(c(t) - c_\infty\big)\,e^{-k h} \\[6pt] c_\infty = \frac{G}{K + K_D}, \qquad k = \frac{K + K_D}{V} \end{gathered}`}
        reads={c("step")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "d" },
          { tex: "c", meaning: s("c"), unit: "g/L" },
          { tex: String.raw`c_\infty`, meaning: s("cinf"), unit: "g/L" },
          { tex: "k", meaning: s("k"), unit: "1/d" },
          { tex: "G", meaning: s("G"), unit: "g/d" },
          { tex: "K", meaning: s("K"), unit: "L/d" },
          { tex: "K_D", meaning: s("KD"), unit: "L/d" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <Equation
        tex={String.raw`c_{\text{Mo}} = a\,c_{\text{Mo}} + b \;\Rightarrow\; c_{\text{Mo}} = \frac{b}{1 - a}`}
        reads={c("repeat")}
        symbols={[
          { tex: String.raw`c_{\text{Mo}}`, meaning: s("monday"), unit: "g/L" },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b"), unit: "g/L" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KidneyTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
    </>
  );
}
