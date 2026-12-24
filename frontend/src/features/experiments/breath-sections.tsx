/**
 * The text below the play of Caesar's last breath: `BreathModel`, `BreathComputed`, `BreathTrick`.
 *
 * Apart from `breath-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `breath-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { LadderView } from "./breath-views";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.breath.model.${key}`),
    s: (key: string) => t(`experiments.breath.symbols.${key}`),
  };
}

/** How many molecules a portion of air, the atmosphere and a portion of water hold. */
function CountEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`N_1 = N_\mathrm{A}\,\frac{p\,V_1}{R\,T}`}
        reads={m("air")}
        symbols={[
          { tex: "N_1", meaning: s("N1") },
          { tex: String.raw`N_\mathrm{A}`, meaning: s("NA"), unit: "1/mol" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "V_1", meaning: s("V1"), unit: "m³" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <Equation
        tex={String.raw`N = N_\mathrm{A}\,\frac{m}{M}`}
        reads={m("mass")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
        ]}
      />
      <p>{m("mass_numbers")}</p>
    </>
  );
}

/** What comes back of the marked molecules, on average and by chance. */
function ReturnEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\lambda = N_1\,\frac{V_2}{V}`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "V_2", meaning: s("V2"), unit: "L" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <p>{m("mean_numbers")}</p>
      <p>{m("jeans")}</p>
      <Equation
        tex={String.raw`P(k) = \frac{\lambda^k}{k!}\,e^{-\lambda}, \qquad P(k \ge 1) = 1 - e^{-\lambda}`}
        reads={m("poisson")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "k", meaning: s("k") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("poisson_numbers")}</p>
    </>
  );
}

export function BreathModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <CountEquations />
      <ReturnEquations />
      <p>{m("nitrogen")}</p>
      <p>{m("water")}</p>
      <p>{m("kelvin")}</p>
    </>
  );
}

export function BreathComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.breath.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <p>{c("draws")}</p>
      <Equation
        tex={String.raw`n_{99} = \left\lceil \frac{\ln 100}{\lambda} \right\rceil`}
        reads={c("sure")}
        symbols={[
          { tex: "n_{99}", meaning: s("n99") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function BreathTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.breath.sweet.${key}`);
  return (
    <>
      <p>{w("small")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LadderView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.breath.ladder.caption")}
        </figcaption>
      </figure>
      <p>{w("water")}</p>
      <p>{w("anyone")}</p>
    </>
  );
}
