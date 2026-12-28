/**
 * The text below the play on the calendar in the wood: `TreeringsModel`, `TreeringsComputed`, `TreeringsTrick`. The page holds the
 * state and the play, `treerings-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ChainView } from "./treerings-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.treerings.${part}.${key}`);
}

export function TreeringsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x_i = \ln\frac{100\,w_i}{m_i} \\[4pt] m_i = \frac{1}{5}\sum_{k=-2}^{2} w_{i+k} \end{gathered}`}
        reads={m("index")}
        symbols={[
          { tex: "x_i", meaning: s("x") },
          { tex: "w_i", meaning: s("w"), unit: "mm" },
          { tex: "m_i", meaning: s("m"), unit: "mm" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("slide")}</p>
      <Equation
        tex={String.raw`t = r\,\sqrt{\frac{N - 2}{1 - r^2}}`}
        reads={m("t")}
        symbols={[
          { tex: "t", meaning: s("t") },
          { tex: "r", meaning: s("r") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("example")}</p>
      <Equation
        tex={String.raw`P = 1 - (1 - p)^M`}
        reads={m("many")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "p", meaning: s("p") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <p>{m("chance")}</p>
      <p>{m("forests")}</p>
      <p>{m("real")}</p>
      <p>{m("felled")}</p>
    </>
  );
}

export function TreeringsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("grown")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w = g\,e^{0.3\,z} \\[4pt] z = \sqrt{\rho}\,a + \sqrt{1 - \rho}\;b \end{gathered}`}
        reads={c("width")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "mm" },
          { tex: "g", meaning: s("g"), unit: "mm" },
          { tex: "z", meaning: s("z") },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{c("calendar")}</p>
      <p>{c("student")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TreeringsTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  const link = (exhibit: "carbon" | "birthday" | "tree") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ChainView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.treerings.trick.caption")}
        </figcaption>
      </figure>
      <Equation
        tex={String.raw`L = R + (n - 1)\,(R - O)`}
        reads={w("length")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: s("years") },
          { tex: "R", meaning: s("R") },
          { tex: "n", meaning: s("n") },
          { tex: "O", meaning: s("O"), unit: s("years") },
        ]}
      />
      <p>{w("long")}</p>
      <p>{w("zurich")}</p>
      <p>
        {w("links")} {link("carbon")}, {link("birthday")}, {link("tree")}
      </p>
    </>
  );
}
