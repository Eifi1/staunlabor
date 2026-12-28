/**
 * The text below the play of why leaves are green: `GreenleafModel`, `GreenleafComputed`, `GreenleafTrick`.
 *
 * Apart from `greenleaf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `greenleaf-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { AmountView } from "./greenleaf-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.greenleaf.${part}.${key}`);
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

export function GreenleafModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} S = {}&k_\text{g}\,C_\text{g} + k_\text{y}\,C_\text{y} \\ &+ k_\text{d}\,C_\text{d} \end{aligned}`}
        reads={m("strength")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: String.raw`k_\text{g},\,k_\text{y}`, meaning: s("k"), unit: "cm²/µg" },
          { tex: String.raw`C_\text{g},\,C_\text{y}`, meaning: s("C"), unit: "µg/cm²" },
          { tex: String.raw`k_\text{d}`, meaning: s("kd"), unit: "cm²/g" },
          { tex: String.raw`C_\text{d}`, meaning: s("Cd"), unit: "g/cm²" },
        ]}
      />
      <Equation
        tex={String.raw`A_1 = 1 - e^{-S}`}
        reads={m("once")}
        symbols={[
          { tex: "A_1", meaning: s("A1") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("leaf")}</p>
      <p>{m("photon")}</p>
      <p>{m("autumn")}</p>
      <Pointer text={m("to_leaf")} exhibit="leaf" />
      <Pointer text={m("to_dyecolour")} exhibit="dyecolour" />
    </>
  );
}

export function GreenleafComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("plates")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \tau = {}&(1 - K)\,e^{-K} \\ &+ K^2 \int_K^\infty \frac{e^{-x}}{x}\,dx \end{aligned}`}
        reads={c("tau")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "K", meaning: s("K") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T &= \frac{t_\text{in}\,\tau\,t_\text{out}}{1 - r^2\,\tau^2} \\ R &= 1 - t_\text{in} + r\,\tau\,T \end{aligned}`}
        reads={c("plate")}
        symbols={[
          { tex: String.raw`T,\,R`, meaning: s("TR") },
          { tex: String.raw`t_\text{in}`, meaning: s("tin") },
          { tex: String.raw`t_\text{out}`, meaning: s("tout") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{c("pile")}</p>
      <p>{c("light")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GreenleafTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AmountView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("seen")}</p>
      <p>{w("why")}</p>
    </>
  );
}
