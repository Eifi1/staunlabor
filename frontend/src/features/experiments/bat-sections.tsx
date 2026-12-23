/**
 * The text below the play of seeing with the ears: `BatModel`, `BatComputed`, `BatTrick`.
 *
 * Apart from `bat-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `bat-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { PitchView } from "./bat-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bat.${part}.${key}`);
}

export function BatModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`t = \frac{2\,d}{c + v}`}
        reads={m("delay")}
        symbols={[
          { tex: "t", meaning: s("t") },
          { tex: "d", meaning: s("d") },
          { tex: "c", meaning: s("c") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{m("fine")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L = L_0 + S &- 40\,\log_{10}\frac{d}{d_0} \\ &- 2\,\alpha\,(d - d_0) \end{aligned}`}
        reads={m("level")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: "L_0", meaning: s("L0") },
          { tex: "S", meaning: s("S") },
          { tex: "d", meaning: s("d") },
          { tex: "d_0", meaning: s("d0") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
        ]}
      />
      <p>{m("fourth")}</p>
      <Equation
        tex={String.raw`S = 20\,\log_{10}\!\left(\frac{a}{2\,d_0}\,\frac{x}{\sqrt{1 + x^2}}\right)`}
        reads={m("strength")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "a", meaning: s("a") },
          { tex: "d_0", meaning: s("d0") },
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <Equation
        tex={String.raw`f_{\text{E}} = f\,\frac{c + v}{c - v}`}
        reads={m("shift")}
        symbols={[
          { tex: String.raw`f_{\text{E}}`, meaning: s("fe") },
          { tex: "f", meaning: s("f") },
          { tex: "c", meaning: s("c") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{m("horseshoe")}</p>
      <p>{m("moth")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function BatComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("order")}</p>
      <Equation
        tex={String.raw`T = \max\!\left(3\,t,\ \tfrac{1}{170}\ \text{s}\right)`}
        reads={c("pause")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <p>{c("rule")}</p>
      <p>{c("air")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BatTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("time")}</p>
      <p>{w("pitch")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PitchView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("best")}</p>
      <p>{w("large")}</p>
    </>
  );
}
