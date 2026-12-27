/**
 * The text below the play of "It stands still and yet it turns": `DriftillusionModel`,
 * `DriftillusionComputed`, `DriftillusionTrick`.
 *
 * `driftillusion-page.tsx` holds the state and the play, `driftillusion-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { DetectorsView } from "./driftillusion-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Pattern } from "./simulate/driftillusion";

/** One detector, and the two curves its output may pass. */
function DetectorEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.driftillusion.model.${key}`);
  const s = (key: string) => t(`experiments.driftillusion.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`x = \tfrac{1}{2}\,(g_{\text{l}} - g_{\text{r}})`}
        reads={m("detector")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: String.raw`g_{\text{l}}`, meaning: s("gl") },
          { tex: String.raw`g_{\text{r}}`, meaning: s("gr") },
          { tex: String.raw`\tfrac{1}{2}`, meaning: s("half") },
        ]}
      />
      <Equation
        tex={String.raw`f(x) = \frac{\arctan(k\,x)}{\arctan k}`}
        reads={m("curve")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: "k", meaning: s("k") },
        ]}
      />
    </>
  );
}

/** The four of one cycle added, and where nothing is left. */
function SumEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.driftillusion.model.${key}`);
  const s = (key: string) => t(`experiments.driftillusion.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} D &= S(g_2) - S(g_1) \\ S(g) &= f\!\left(\tfrac{g}{2}\right) + f\!\left(\tfrac{1 - g}{2}\right) \end{aligned}`}
        reads={m("sum")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "S", meaning: s("S") },
          { tex: "g_1", meaning: s("g1") },
          { tex: "g_2", meaning: s("g2") },
        ]}
      />
      <Equation
        tex={String.raw`D = 0 \iff \begin{cases} g_1 = g_2 \\ g_1 + g_2 = 1 \end{cases}`}
        reads={m("naught")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: String.raw`g_1,\ g_2`, meaning: s("g12") },
        ]}
      />
    </>
  );
}

export function DriftillusionModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.driftillusion.model.${key}`);
  return (
    <>
      <p>
        {m("intro")} <TextLink href={exhibitEntry("phi").path}>{t("experiments.exhibits.phi.title")}</TextLink>
      </p>
      <DetectorEquations />
      <SumEquations />
      <p>{m("measured")}</p>
      <p>{m("fails")}</p>
      <p>{m("others")}</p>
    </>
  );
}

export function DriftillusionComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.driftillusion.computed.${key}`);
  const s = (key: string) => t(`experiments.driftillusion.symbols.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`f^{-1}(x) = \frac{\tan(x \arctan k)}{k}`}
        reads={c("inverse")}
        symbols={[
          { tex: "f^{-1}", meaning: s("inverse") },
          { tex: "x", meaning: s("x") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`n = 255\,\big(1.055\,g^{1/2.4} - 0.055\big)`}
        reads={c("screen")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The four steps of one cycle before and after the curve, at the reader's greys. */
export function DriftillusionTrick({ pattern }: { pattern: Pattern | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.driftillusion.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {pattern && (
        <figure className="mx-auto w-full max-w-2xl space-y-2">
          <DetectorsView pattern={pattern} shown={figures(pattern)} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("why")}</p>
    </>
  );
}
