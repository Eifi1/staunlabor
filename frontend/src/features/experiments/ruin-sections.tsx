/**
 * The words round the play of whoever has less is likelier to lose:
 * `RuinAtTheExhibit`, `RuinModel`, `RuinComputed`, `RuinTrick`.
 *
 * Apart from `ruin-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ruin-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FinerChart } from "./ruin-views";

/** The exhibits this one stands on or beside, linked by their titles. */
const LINKS: readonly Exhibit[] = ["wander", "parrondo", "runs", "bandit"];

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ruin.${part}.${key}`);
}

export function RuinAtTheExhibit() {
  const at = useWords("at");
  return (
    <>
      <p>{at("purses")}</p>
      <p>{at("wheel")}</p>
    </>
  );
}

/** The walk between its two ends, with the fair coin and with a wheel's zero. */
function ChanceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const purses = [
    { tex: "a", meaning: s("a"), unit: s("unit") },
    { tex: "b", meaning: s("b"), unit: s("unit") },
  ];
  const odds = [
    { tex: "p", meaning: s("p") },
    { tex: "q", meaning: s("q") },
  ];
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} P_k &= p\,P_{k+1} + q\,P_{k-1} \\ P_0 &= 0, \qquad P_N = 1 \end{aligned}`}
        reads={m("step")}
        symbols={[
          { tex: "P_k", meaning: s("Pk") },
          { tex: "k", meaning: s("k"), unit: s("unit") },
          { tex: "N", meaning: s("N"), unit: s("unit") },
          ...odds,
        ]}
      />
      <Equation
        tex={String.raw`P = \frac{a}{a + b}, \qquad R = a\,b`}
        reads={m("fair")}
        symbols={[{ tex: "P", meaning: s("P") }, ...purses, { tex: "R", meaning: s("R"), unit: s("rounds") }]}
      />
      <p>{m("fair_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P &= \frac{r^{a} - 1}{r^{a+b} - 1}, \qquad r = \frac{q}{p} > 1 \\ P &< \left(\frac{p}{q}\right)^{b} \end{aligned}`}
        reads={m("unfair")}
        symbols={[{ tex: "P", meaning: s("P") }, { tex: "r", meaning: s("r") }, ...purses, ...odds]}
      />
      <p>{m("unfair_numbers")}</p>
    </>
  );
}

/** What the zero takes, and everything staked at once. */
function StakeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`a - (a + b)\,P = (q - p)\,S`}
        reads={m("cost")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: s("unit") },
          { tex: "b", meaning: s("b"), unit: s("unit") },
          { tex: "P", meaning: s("P") },
          { tex: "q - p", meaning: s("edge") },
          { tex: "S", meaning: s("S"), unit: s("unit") },
        ]}
      />
      <p>{m("cost_numbers")}</p>
      <Equation
        tex={String.raw`F(x) = \begin{cases} p\,F(2x), & x < \tfrac{1}{2} \\ p + q\,F(2x - 1), & x \ge \tfrac{1}{2} \end{cases}`}
        reads={m("bold")}
        symbols={[
          { tex: "F(x)", meaning: s("F") },
          { tex: "x", meaning: s("x") },
          { tex: "p", meaning: s("p") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{m("bold_numbers")}</p>
    </>
  );
}

export function RuinModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ChanceEquations />
      <StakeEquations />
      <p>{m("bank")}</p>
      <p>{m("history")}</p>
      <p>
        {m("links")}
        {LINKS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 ? ", " : " "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function RuinComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`R = S = \frac{a - (a + b)\,P}{q - p}`}
        reads={c("rounds")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: s("rounds") },
          { tex: "S", meaning: s("S"), unit: s("unit") },
          { tex: "a", meaning: s("a"), unit: s("unit") },
          { tex: "b", meaning: s("b"), unit: s("unit") },
          { tex: "P", meaning: s("P") },
          { tex: "q - p", meaning: s("edge") },
        ]}
      />
      <p>{c("bold")}</p>
      <p>{c("games")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RuinTrick() {
  const w = useWords("sweet");
  const f = useWords("finer");
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("zero")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FinerChart />
        <figcaption className="text-center text-caption text-muted">{f("caption")}</figcaption>
      </figure>
      <p>{w("cost")}</p>
    </>
  );
}
