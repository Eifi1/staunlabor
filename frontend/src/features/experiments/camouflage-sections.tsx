/**
 * The text below the play of the skin as a screen: `CamouflageModel`, `CamouflageComputed`, `CamouflageTrick`.
 *
 * Apart from `camouflage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `camouflage-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SacView } from "./camouflage-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.camouflage.${part}.${key}`);
}

/** A sentence and, after it, the exhibit it points to. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function CamouflageModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`a = a_0 + x\,(a_1 - a_0)`}
        reads={m("area")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "mm²" },
          { tex: "a_0", meaning: s("a0"), unit: "mm²" },
          { tex: "a_1", meaning: s("a1"), unit: "mm²" },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`c = 1 - e^{-n\,a}`}
        reads={m("cover")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "n", meaning: s("n"), unit: "1/mm²" },
          { tex: "a", meaning: s("a"), unit: "mm²" },
        ]}
      />
      <p>{m("cover_numbers")}</p>
      <Equation
        tex={String.raw`R = R_0 \prod_{i=1}^{3} \bigl(1 - c_i\,(1 - T_i)\bigr)`}
        reads={m("mix")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "R_0", meaning: s("R0") },
          { tex: "c_i", meaning: s("ci") },
          { tex: "T_i", meaning: s("Ti") },
        ]}
      />
      <p>{m("grounds")}</p>
      <p>{m("blind")}</p>
      <Pointer text={m("to_morpho")} exhibit="morpho" />
      <Pointer text={m("to_moth")} exhibit="moth" />
    </>
  );
}

export function CamouflageComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \Delta E = \bigl(&\Delta L^{*2} + \Delta a^{*2} \\ &+ \Delta b^{*2}\bigr)^{1/2} \end{aligned}`}
        reads={c("difference")}
        symbols={[
          { tex: String.raw`\Delta E`, meaning: s("dE") },
          { tex: String.raw`\Delta L^*`, meaning: s("dL") },
          { tex: String.raw`\Delta a^*,\,\Delta b^*`, meaning: s("dab") },
        ]}
      />
      <p>{c("match")}</p>
      <Equation
        tex={String.raw`x(t) = x_\text{A} + (x_\text{B} - x_\text{A})\,\frac{t}{\tau}`}
        reads={c("change")}
        symbols={[
          { tex: "x(t)", meaning: s("xt") },
          { tex: String.raw`x_\text{A},\,x_\text{B}`, meaning: s("xab") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CamouflageTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SacView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("print")}</p>
    </>
  );
}
