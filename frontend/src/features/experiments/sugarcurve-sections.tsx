/**
 * The text below the play on sugar after a meal: `SugarcurveModel`, `SugarcurveComputed`, `SugarcurveTrick`. The page holds the state
 * and the play, `sugarcurve-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./sugarcurve-views";

const FLOW = "mmol/(L·min)";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sugarcurve.${part}.${key}`);
}

/** What changes the sugar, and how the pancreas answers it. */
function LoopEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}G}{\mathrm{d}t} = E + L - T - N`}
        reads={m("balance")}
        symbols={[
          { tex: "G", meaning: s("G"), unit: "mmol/L" },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "E", meaning: s("E"), unit: FLOW },
          { tex: "L", meaning: s("L"), unit: FLOW },
          { tex: "T", meaning: s("T"), unit: FLOW },
          { tex: "N", meaning: s("N"), unit: FLOW },
        ]}
      />
      <p>{m("pancreas")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}I}{\mathrm{d}t} = a\,(P + S + D) - c\,(I - I_b) \\[6pt] P = k_6\,(G - G_b) \\[4pt] S = \frac{k_7}{\tau_i}\int_{t-30}^{t} (G - G_b)\,\mathrm{d}t' \\[4pt] D = k_8\,\tau_d\,\frac{\mathrm{d}G}{\mathrm{d}t} \end{gathered}`}
        reads={m("answer")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "mU/L" },
          { tex: "I_b", meaning: s("Ib"), unit: "mU/L" },
          { tex: "a", meaning: s("a") },
          { tex: "P", meaning: s("P"), unit: "mU/(L·min)" },
          { tex: "S", meaning: s("S"), unit: "mU/(L·min)" },
          { tex: "D", meaning: s("D"), unit: "mU/(L·min)" },
          { tex: "c", meaning: s("c"), unit: "1/min" },
          { tex: "G", meaning: s("G"), unit: "mmol/L" },
          { tex: "G_b", meaning: s("Gb"), unit: "mmol/L" },
          { tex: String.raw`k_6,\ k_7,\ k_8`, meaning: s("k678"), unit: "mU/(mmol·min)" },
          { tex: String.raw`\tau_i,\ \tau_d`, meaning: s("tau"), unit: "min" },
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
    ["autopilot", "to_autopilot"],
    ["shower", "to_shower"],
    ["dose", "to_dose"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function SugarcurveModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("way")}</p>
      <LoopEquations />
      <p>{m("numbers")}</p>
      <p>{m("held")}</p>
      <p>{m("slow")}</p>
      <p>{m("people")}</p>
      <Neighbours />
    </>
  );
}

export function SugarcurveComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{M}{M_0} = e^{-(k_1 t)^{\sigma}} \\[6pt] k_1 = \frac{(\ln 2)^{1/\sigma}}{t_{1/2}} \end{gathered}`}
        reads={c("stomach")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "g" },
          { tex: "M_0", meaning: s("M0"), unit: "g" },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "k_1", meaning: s("k1"), unit: "1/min" },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "t_{1/2}", meaning: s("half"), unit: "min" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} L = g_b - k_3\,(G - G_b) - k_4\,(I - I_b) \\[6pt] T = (c_2 + k_5\,I)\,\frac{G}{K_M + G} \\[6pt] N = \frac{c_1}{V}\,(G - 9) \quad (G > 9) \end{gathered}`}
        reads={c("flows")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: FLOW },
          { tex: "g_b", meaning: s("gb"), unit: FLOW },
          { tex: "T", meaning: s("T"), unit: FLOW },
          { tex: "N", meaning: s("N"), unit: FLOW },
          { tex: "G", meaning: s("G"), unit: "mmol/L" },
          { tex: "G_b", meaning: s("Gb"), unit: "mmol/L" },
          { tex: "I", meaning: s("I"), unit: "mU/L" },
          { tex: "I_b", meaning: s("Ib"), unit: "mU/L" },
          { tex: "k_3", meaning: s("k3"), unit: "1/min" },
          { tex: String.raw`k_4,\ k_5`, meaning: s("k45"), unit: "mmol/(mU·min)" },
          { tex: "c_2", meaning: s("c2"), unit: FLOW },
          { tex: "K_M", meaning: s("KM"), unit: "mmol/L" },
          { tex: "c_1", meaning: s("c1"), unit: "L/min" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SugarcurveTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("other_way")}</p>
    </>
  );
}
