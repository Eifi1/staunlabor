/**
 * The text below the play of the grid that goes dark: `BlackoutModel`, `BlackoutComputed`, `BlackoutTrick`.
 *
 * Apart from `blackout-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `blackout-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ChanceChart } from "./blackout-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.blackout.${part}.${key}`);
}

/** How the power spreads. */
function FlowEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`f_{ij} = \frac{\theta_i - \theta_j}{x_{ij}}`}
        reads={m("flow")}
        symbols={[
          { tex: "f_{ij}", meaning: s("f"), unit: "MW" },
          { tex: String.raw`\theta_i`, meaning: s("theta"), unit: "MW·km" },
          { tex: "x_{ij}", meaning: s("x"), unit: "km" },
        ]}
      />
      <Equation
        tex={String.raw`\sum_{j} f_{ij} = P_i`}
        reads={m("balance")}
        symbols={[
          { tex: "P_i", meaning: s("P"), unit: "MW" },
          { tex: "f_{ij}", meaning: s("f"), unit: "MW" },
        ]}
      />
    </>
  );
}

/** What a line may carry, by either way of building. */
function LimitEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`u_{ij} = (1 + r)\,\lvert f_{ij} \rvert`}
        reads={m("even")}
        symbols={[
          { tex: "u_{ij}", meaning: s("u"), unit: "MW" },
          { tex: "r", meaning: s("r") },
          { tex: "f_{ij}", meaning: s("f_full"), unit: "MW" },
        ]}
      />
      <Equation
        tex={String.raw`u_{ij} = (1 + r)\,\max_{k}\, \lvert f_{ij}^{(k)} \rvert`}
        reads={m("rule")}
        symbols={[
          { tex: "u_{ij}", meaning: s("u"), unit: "MW" },
          { tex: "r", meaning: s("r") },
          { tex: "f_{ij}^{(k)}", meaning: s("fk"), unit: "MW" },
        ]}
      />
    </>
  );
}

export function BlackoutModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <FlowEquations />
      <p>{m("rounds")}</p>
      <LimitEquations />
      <Equation
        tex={String.raw`s = 1 - \min_{ij} \frac{u_{ij}}{\lvert f_{ij} \rvert}`}
        reads={m("shed")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "u_{ij}", meaning: s("u"), unit: "MW" },
          { tex: "f_{ij}", meaning: s("f_after"), unit: "MW" },
        ]}
      />
      <p>{m("left_out")}</p>
      <p>
        {m("mains_link")} <TextLink href={exhibitEntry("mains").path}>{t("experiments.exhibits.mains.title")}</TextLink>
      </p>
    </>
  );
}

export function BlackoutComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("solve")}</p>
      <p>{c("grid")}</p>
      <p>{c("sources")}</p>
    </>
  );
}

export function BlackoutTrick() {
  const w = useWords("sweet");
  const c = useWords("chart");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("neighbour")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <ChanceChart />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
      <p>{w("spread")}</p>
      <p>{w("italy")}</p>
      <p>{w("late")}</p>
    </>
  );
}
