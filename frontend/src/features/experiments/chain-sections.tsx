/**
 * The text below the chain fountain's play: `ChainModel`, `ChainComputed`, `ChainTrick`.
 *
 * Apart from `chain-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `chain-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./chain-views";
import { figures, type Fountain } from "./simulate/chain";

/** The legend's words: `experiments.chain.symbols.<key>`. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.chain.symbols.${key}`);
}

/** The top, the two legs and the pick-up: the balances Biggins and Warner start from. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chain.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{T_C}{r} = \frac{\lambda v^2}{r} \ \Rightarrow\ T_C = \lambda v^2`}
        reads={m("apex")}
        symbols={[
          { tex: "T_C", meaning: s("TC"), unit: "N" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "kg/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T_C = T_T + \lambda g\,h_2, \qquad T_C = T_F + \lambda g\,(h_1 + h_2)`}
        reads={m("legs")}
        symbols={[
          { tex: "T_T", meaning: s("TT"), unit: "N" },
          { tex: "T_F", meaning: s("TF"), unit: "N" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h_1", meaning: s("h1"), unit: "m" },
          { tex: "h_2", meaning: s("h2"), unit: "m" },
        ]}
      />
      <p>{m("pickup_intro")}</p>
      <Equation
        tex={String.raw`T_T + R = \lambda v^2, \qquad R = \alpha\,\lambda v^2, \qquad T_F = \beta\,\lambda v^2`}
        reads={m("pickup")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
    </>
  );
}

/** What follows: the height and speed, the energy kept, and the link's push. */
function ResultEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chain.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\frac{h_2}{h_1} = \frac{\alpha}{1 - \alpha - \beta}, \qquad v^2 = \frac{h_1\,g}{1 - \alpha - \beta}`}
        reads={m("result")}
        symbols={[
          { tex: "h_2", meaning: s("h2"), unit: "m" },
          { tex: "h_1", meaning: s("h1"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\alpha, \beta`, meaning: s("alphabeta") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\frac{\tfrac12\,\lambda v^2}{\lambda g\,h_1} = \frac{1}{2\,(1 - \alpha - \beta)} \le 1 \ \Rightarrow\ \alpha + \beta \le \tfrac12`}
        reads={m("energy")}
        symbols={[
          { tex: String.raw`\tfrac12\,\lambda v^2`, meaning: s("kinetic"), unit: "J/m" },
          { tex: String.raw`\lambda g\,h_1`, meaning: s("potential"), unit: "J/m" },
        ]}
      />
      <p>{m("energy_numbers")}</p>
      <p>{m("link_intro")}</p>
      <Equation
        tex={String.raw`\alpha = \frac{R}{\lambda v^2} = \frac12\left(1 - \frac{I}{\tfrac14\,m b^2}\right)`}
        reads={m("link")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "b", meaning: s("b"), unit: "m" },
        ]}
      />
      <p>{m("link_numbers")}</p>
    </>
  );
}

export function ChainModel() {
  return (
    <>
      <BalanceEquations />
      <ResultEquations />
    </>
  );
}

export function ChainComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chain.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot h_2 = \tfrac12\,(v_1 - v_2), \quad h_2\,\dot v_1 = -g\,h_2 + \tfrac14\,(v_1 + v_2)^2 - (1 - \alpha)\,v_1^2, \quad (h_1 + h_2)\,\dot v_2 = g\,(h_1 + h_2) - \tfrac14\,(v_1 + v_2)^2 + \beta\,v_2^2`}
        reads={c("equations")}
        symbols={[
          { tex: "h_2", meaning: s("h2"), unit: "m" },
          { tex: "v_1", meaning: s("v1"), unit: "m/s" },
          { tex: "v_2", meaning: s("v2"), unit: "m/s" },
          { tex: "h_1", meaning: s("h1"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha, \beta`, meaning: s("alphabeta") },
        ]}
      />
      <p>{c("start_intro")}</p>
      <Equation
        tex={String.raw`v_2 = g t, \quad v_1 = K g t, \quad h_2 = \tfrac14\,(K - 1)\,g t^2, \qquad 2\,(1 - \alpha)\,K^2 = K + 1`}
        reads={c("start")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("compare")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChainTrick({ fountain }: { fountain: Fountain | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.chain.sweet.trick")}</p>
      <p>{t("experiments.chain.sweet.numbers")}</p>
      {fountain && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={figures(fountain)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.chain.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
