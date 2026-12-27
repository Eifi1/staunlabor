/**
 * The text below the play on bread dough: `DoughModel`, `DoughComputed`, `DoughTrick`. The page holds the state and the play,
 * `dough-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./dough-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.dough.${part}.${key}`);
}

/** Where the gas comes from, and how much of it. */
function GasEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{C_6H_{12}O_6} \rightarrow \\ 2\,\mathrm{C_2H_5OH} + 2\,\mathrm{CO_2} \end{gathered}`}
        reads={m("ferment")}
        symbols={[
          { tex: String.raw`\mathrm{C_6H_{12}O_6}`, meaning: s("glucose") },
          { tex: String.raw`\mathrm{C_2H_5OH}`, meaning: s("ethanol") },
          { tex: String.raw`\mathrm{CO_2}`, meaning: s("co2") },
        ]}
      />
      <Equation
        tex={String.raw`V = g\,H\,t`}
        reads={m("rate")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "mL" },
          { tex: "g", meaning: s("g"), unit: "mL/(g·h)" },
          { tex: "H", meaning: s("H"), unit: "g" },
          { tex: "t", meaning: s("t"), unit: "h" },
        ]}
      />
    </>
  );
}

/** How the wall thins, and how it stiffens. */
function WallEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const strain = { tex: String.raw`\varepsilon`, meaning: s("strain") };
  return (
    <>
      <Equation
        tex={String.raw`\varepsilon = \ln\frac{r}{r_0} \qquad h = h_0\,e^{-2\varepsilon}`}
        reads={m("thins")}
        symbols={[
          strain,
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: "r_0", meaning: s("r0"), unit: "mm" },
          { tex: "h", meaning: s("h"), unit: "µm" },
          { tex: "h_0", meaning: s("h0"), unit: "µm" },
        ]}
      />
      <Equation
        tex={String.raw`\sigma = K\,e^{m\varepsilon}\,\dot\varepsilon^{\,p}`}
        reads={m("stiffens")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: "K", meaning: s("K"), unit: "Pa·sᵖ" },
          { tex: "m", meaning: s("m") },
          strain,
          { tex: String.raw`\dot\varepsilon`, meaning: s("pace"), unit: "1/s" },
          { tex: "p", meaning: s("p") },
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
    ["bakingpowder", "to_bakingpowder"],
    ["yeast", "to_yeast"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function DoughModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("gas")}</p>
      <GasEquations />
      <p>{m("wall")}</p>
      <WallEquations />
      <p>{m("two")}</p>
      <p>{m("warmth")}</p>
      <Neighbours />
    </>
  );
}

export function DoughComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const spot = [
    { tex: "a", meaning: s("a") },
    { tex: String.raw`\varepsilon`, meaning: s("strain") },
    { tex: "m", meaning: s("m") },
    { tex: "p", meaning: s("p") },
    { tex: "u", meaning: s("u") },
  ];
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (1 - u)\,e^{(m-2)a}\,\dot a^{\,p} \\ = e^{(m-2)\varepsilon}\,\dot\varepsilon^{\,p} \end{gathered}`}
        reads={c("pull")}
        symbols={spot}
      />
      <Equation
        tex={String.raw`\begin{gathered} X\,(1 - e^{-qa}) = 1 - e^{-q\varepsilon} \\[4pt] q = \frac{2 - m}{p} \qquad X = (1 - u)^{1/p} \end{gathered}`}
        reads={c("solution")}
        symbols={[...spot, { tex: "q", meaning: s("q") }, { tex: "X", meaning: s("X") }]}
      />
      <p>{c("granule")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DoughTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("more")}</p>
    </>
  );
}
