/**
 * The text below the holes' play: `PlaneholesModel`, `PlaneholesComputed`, `PlaneholesTrick`.
 *
 * Apart from `planeholes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `planeholes-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./planeholes-views";
import type { Fleet } from "./simulate/planeholes";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.planeholes.${part}.${key}`);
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

export function PlaneholesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} R = N\,e^{-\lambda\,(1 - q)} \\ q = \sum_i \gamma_i\,q_i \end{gathered}`}
        reads={m("back")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\gamma_i`, meaning: s("gamma") },
          { tex: "q_i", meaning: s("qi") },
        ]}
      />
      <Equation
        tex={String.raw`H_i = R\,\lambda\,\gamma_i\,q_i`}
        reads={m("holes")}
        symbols={[
          { tex: "H_i", meaning: s("H") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: String.raw`\gamma_i`, meaning: s("gamma") },
          { tex: "q_i", meaning: s("qi") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("armour")}</p>
      <p>{m("wald")}</p>
      <p>{m("assumed")}</p>
      <Linked text={m("regression")} exhibit="regression" />
      <Linked text={m("bayestest")} exhibit="bayestest" />
    </>
  );
}

export function PlaneholesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("drawn")}</p>
      <Equation
        tex={String.raw`\sum_{j \ge 1} \frac{A_j}{q^{\,j}} = N - A_0`}
        reads={c("root")}
        symbols={[
          { tex: "A_j", meaning: s("Aj") },
          { tex: "q", meaning: s("q") },
          { tex: "j", meaning: s("j") },
          { tex: "N", meaning: s("N") },
          { tex: "A_0", meaning: s("A0") },
        ]}
      />
      <p>{c("rounded")}</p>
      <p>{c("scatter")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PlaneholesTrick({ fleet }: { fleet: Fleet | null }) {
  const w = useWords("sweet");
  const s = useWords("symbols");
  const chart = useWords("chart");
  return (
    <>
      <p>{w("missing")}</p>
      {fleet && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView fleet={fleet} />
          <figcaption className="text-center text-caption text-muted">{chart("caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`q_i = q\,\frac{\delta_i}{\gamma_i}`}
        reads={w("part")}
        symbols={[
          { tex: "q_i", meaning: s("qi") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\delta_i`, meaning: s("delta") },
          { tex: String.raw`\gamma_i`, meaning: s("gamma") },
        ]}
      />
      <p>{w("area")}</p>
      <p>{w("elsewhere")}</p>
    </>
  );
}
