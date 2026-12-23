/**
 * The text below the play on pictures made of waves: `PixelsModel`,
 * `PixelsComputed`, `PixelsTrick`.
 *
 * Apart from `pixels-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pixels-views.tsx` the
 * drawing that stands here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { EdgeView } from "./pixels-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.pixels.${part}.${key}`);
};

const COS_X = String.raw`\cos\tfrac{(2x+1)\,u\,\pi}{16}`;
const COS_Y = String.raw`\cos\tfrac{(2y+1)\,v\,\pi}{16}`;

export function PixelsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const wave = [
    { tex: "u, v", meaning: s("uv") },
    { tex: "x, y", meaning: s("xy") },
    { tex: "C_u, C_v", meaning: s("C") },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S_{vu} = \tfrac{1}{4}\,C_u\,C_v \sum_{x=0}^{7}\sum_{y=0}^{7} (s_{yx} - 128) \\ {} \cdot ${COS_X}\;${COS_Y} \end{gathered}`}
        reads={m("forward")}
        symbols={[{ tex: "S_{vu}", meaning: s("S") }, { tex: "s_{yx}", meaning: s("s") }, ...wave]}
      />
      <Equation
        tex={String.raw`n = \operatorname{round}\frac{S}{q}, \qquad R = n\,q`}
        reads={m("round")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "S", meaning: s("S") },
          { tex: "q", meaning: s("q") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} s'_{yx} = 128 + \tfrac{1}{4} \sum_{u=0}^{7}\sum_{v=0}^{7} C_u\,C_v\,R_{vu} \\ {} \cdot ${COS_X}\;${COS_Y} \end{gathered}`}
        reads={m("inverse")}
        symbols={[{ tex: "s'_{yx}", meaning: s("s2") }, { tex: "R_{vu}", meaning: s("R") }, ...wave]}
      />
      <Equation
        tex={String.raw`\sum_{x,y} (s_{yx} - 128)^2 = \sum_{u,v} S_{vu}^2`}
        reads={m("squares")}
        symbols={[
          { tex: "s_{yx}", meaning: s("s") },
          { tex: "S_{vu}", meaning: s("S") },
          { tex: "x, y", meaning: s("xy") },
          { tex: "u, v", meaning: s("uv") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \left|\frac{S_7}{S_1}\right|_{\text{I}} = \tan\frac{\pi}{16}, \\ \left|\frac{S_7}{S_1}\right|_{\text{II}} = \tan^3\frac{\pi}{16} \end{gathered}`}
        reads={m("edge")}
        symbols={[
          { tex: "S_1, S_7", meaning: s("S17") },
          { tex: String.raw`\text{I}`, meaning: s("one") },
          { tex: String.raw`\text{II}`, meaning: s("two") },
        ]}
      />
      <p>{m("bits")}</p>
    </>
  );
}

export function PixelsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("pictures")}</p>
      <Equation
        tex={String.raw`\begin{gathered} q = \left\lfloor \frac{Q\,p + 50}{100} \right\rfloor, \\ p = \left\lfloor \tfrac{5000}{G} \right\rfloor \;(G < 50), \\ p = 200 - 2\,G \;(G \geq 50) \end{gathered}`}
        reads={c("steps")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "Q", meaning: s("Q") },
          { tex: "G", meaning: s("G") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <Equation
        tex={String.raw`e = \frac{1}{N} \sum \left| s' - s \right|`}
        reads={c("error")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: "N", meaning: s("N") },
          { tex: "s", meaning: s("s") },
          { tex: "s'", meaning: s("s2") },
        ]}
      />
      <p>{c("colour")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: slow waves carry a picture, the eye forgives the quick ones, noughts cost little. */
export function PixelsTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("slow")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EdgeView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("eye")}</p>
      <p>{w("noughts")}</p>
      <p>{w("numbers")}</p>
    </>
  );
}
