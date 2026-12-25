/**
 * The text below Easter's play: `EasterModel`, `EasterComputed`, `EasterTrick`.
 *
 * Apart from `easter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `easter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.easter.${part}.${key}`);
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

export function EasterModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`d = (19\,a + M) \bmod 30`}
        reads={m("moon")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "d" },
          { tex: "a", meaning: s("a") },
          { tex: "M", meaning: s("M"), unit: "d" },
          { tex: String.raw`\bmod 30`, meaning: s("mod") },
        ]}
      />
      <p>{m("eleven")}</p>
      <p>{m("edge")}</p>
      <Equation
        tex={String.raw`E = d + 7 - w`}
        reads={m("sunday")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "d" },
          { tex: "d", meaning: s("d"), unit: "d" },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{m("dates")}</p>
      <p>{m("sky")}</p>
      <p>{m("years")}</p>
      <p>{m("history")}</p>
      <p>{m("others")}</p>
      <Linked text={m("phases")} exhibit="phases" />
      <Linked text={m("leapyear")} exhibit="leapyear" />
    </>
  );
}

export function EasterComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M = (15 + k - q - p) \bmod 30 \\ k = \left\lfloor \tfrac{y}{100} \right\rfloor,\ q = \left\lfloor \tfrac{k}{4} \right\rfloor \\ p = \left\lfloor \tfrac{8k + 13}{25} \right\rfloor \end{gathered}`}
        reads={c("century")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "d" },
          { tex: "y", meaning: s("y") },
          { tex: "k", meaning: s("k") },
          { tex: "q", meaning: s("q") },
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\lfloor\ \rfloor`, meaning: s("floor") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t_V ={}& t_0 + S\,N \\ & - 0.41\ \text{d} \cdot \sin A_M \\ & + 0.17\ \text{d} \cdot \sin A_S + \dots \end{aligned}`}
        reads={c("full_moon")}
        symbols={[
          { tex: "t_V", meaning: s("tV"), unit: "d" },
          { tex: "t_0", meaning: s("t0"), unit: "d" },
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: "N", meaning: s("N") },
          { tex: "A_M", meaning: s("AM"), unit: "°" },
          { tex: "A_S", meaning: s("AS"), unit: "°" },
        ]}
      />
      <p>{c("exact")}</p>
      <p>{c("count")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EasterTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("why")}</p>
      <Equation
        tex={String.raw`\begin{aligned} 235\,S &= 6939.69\ \text{d} \\ 19\,Y &= 6939.60\ \text{d} \end{aligned}`}
        reads={w("cycle")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: "Y", meaning: s("Y"), unit: "d" },
        ]}
      />
      <p>{w("almost")}</p>
      <p>{w("week")}</p>
    </>
  );
}
