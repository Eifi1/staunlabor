/**
 * The text below the play of "The river sorts its stones": `RiverstonesModel`, `RiverstonesComputed`, `RiverstonesTrick`.
 *
 * Apart from `riverstones-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `riverstones-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ZonesView } from "./riverstones-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.riverstones.${part}.${key}`);
}

/** A sentence that leads to another exhibit. */
function Onward({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function RiverstonesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const depth = { tex: "h", meaning: s("h") };
  const slope = { tex: "S", meaning: s("S") };
  const volume = { tex: "V", meaning: s("V") };
  const first = { tex: "V_0", meaning: s("V0") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`D_\text{max} = \frac{h\, S}{1.65 \cdot 0.047}`}
        reads={m("largest")}
        symbols={[{ tex: String.raw`D_\text{max}`, meaning: s("Dmax") }, depth, slope]}
      />
      <Equation
        tex={String.raw`\begin{aligned} w &= \frac{1.65\, g D^2}{18\nu + \sqrt{0.75 \cdot 1.65\, g D^3}} \\[6pt] w &< \sqrt{g\, h\, S} \end{aligned}`}
        reads={m("floats")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "D", meaning: s("D") },
          { tex: "g", meaning: s("g") },
          { tex: String.raw`\nu`, meaning: s("nu") },
          depth,
          slope,
        ]}
      />
      <Equation
        tex={String.raw`V = V_0\, e^{-3 \alpha x}`}
        reads={m("wear")}
        symbols={[volume, first, { tex: String.raw`\alpha`, meaning: s("alpha") }, { tex: "x", meaning: s("x") }]}
      />
      <Equation
        tex={String.raw`b = \begin{cases} b_0 & V > \tfrac{\pi}{6} V_0 \\[4pt] b_0 \sqrt[3]{\dfrac{6 V}{\pi V_0}} & V \le \tfrac{\pi}{6} V_0 \end{cases}`}
        reads={m("width")}
        symbols={[{ tex: "b", meaning: s("b") }, { tex: "b_0", meaning: s("b0") }, volume, first]}
      />
      <p>{m("example")}</p>
      <Onward words={m("meander_link")} to="meander" />
    </>
  );
}

export function RiverstonesComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("river")}</p>
      <p>{c("way")}</p>
      <p>{c("shape")}</p>
      <p>{c("left_out")}</p>
      <p>{c("hjulstrom")}</p>
    </>
  );
}

export function RiverstonesTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <ZonesView />
      <p>{w("both")}</p>
      <p>{w("nature")}</p>
      <p>{w("mud")}</p>
      <Onward words={w("dunes_link")} to="dunes" />
    </>
  );
}
