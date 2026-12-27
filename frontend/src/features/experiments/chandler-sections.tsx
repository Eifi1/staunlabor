/**
 * The text below the page on the wandering pole: `ChandlerModel`, `ChandlerComputed`, `ChandlerTrick`. The page holds the state and the
 * play, `chandler-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SumView } from "./chandler-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/chandler";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.chandler.${part}.${key}`);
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

/** How long the free wobble takes on a rigid Earth, and on one that yields. */
function PeriodEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const RIGID = { tex: "T_0", meaning: s("T0"), unit: "d" };
  return (
    <>
      <Equation
        tex={String.raw`T_0 = \frac{A}{C - A}\,d = 303.6\ \text{d}`}
        reads={m("rigid")}
        symbols={[
          RIGID,
          { tex: "A", meaning: s("A"), unit: "kg·m²" },
          { tex: "C", meaning: s("C"), unit: "kg·m²" },
          { tex: "d", meaning: s("d"), unit: "d" },
        ]}
      />
      <p>{m("missing")}</p>
      <Equation
        tex={String.raw`T = \frac{T_0}{1 - \kappa} = \frac{303.6\ \text{d}}{1 - 0.30} = 434\ \text{d}`}
        reads={m("yields")}
        symbols={[{ tex: "T", meaning: s("T"), unit: "d" }, RIGID, { tex: String.raw`\kappa`, meaning: s("kappa") }]}
      />
    </>
  );
}

export function ChandlerModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("why")}</p>
      <PeriodEquations />
      <p>{m("inside")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{1}{S} = \left|\frac{1}{Y} - \frac{1}{T}\right| \\ S = 6.3\ \text{a} \end{gathered}`}
        reads={m("beat")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "a" },
          { tex: "Y", meaning: s("Y"), unit: "a" },
          { tex: "T", meaning: s("T"), unit: "a" },
        ]}
      />
      <p>{m("today")}</p>
      <Linked text={m("precession")} exhibit="precession" />
      <Linked text={m("daylength")} exhibit="daylength" />
      <Linked text={m("explorer")} exhibit="explorer" />
    </>
  );
}

export function ChandlerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} x = a\cos\alpha + b\cos\beta \\ y = a\sin\alpha + b\sin\beta \\ \alpha = \alpha_0 + 2\pi t/T \\ \beta = \beta_0 + 2\pi t/Y \end{gathered}`}
        reads={c("place")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\alpha,\ \beta`, meaning: s("alpha"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "a" },
        ]}
      />
      <Equation
        tex={String.raw`s = R\,\varphi`}
        reads={c("ground")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("measured")}</p>
      <Equation
        tex={String.raw`q = \sqrt{\frac{1}{n}\sum_{i=1}^{n} q_i^2}`}
        reads={c("miss")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "m" },
          { tex: "q_i", meaning: s("qi"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("fitted")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick, drawn for the page's start, whatever the sliders say. */
export function ChandlerTrick({ start }: { start: Setup | undefined }) {
  const w = useWords("sweet");
  const shown = useMemo(() => (start ? figures(start) : undefined), [start]);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("steps")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SumView setup={start} widest={shown.widest_m} narrowest={shown.narrowest_m} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
