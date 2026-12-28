/**
 * The text below the play of the striped random numbers: `BadrandomModel`, `BadrandomComputed`, `BadrandomTrick`.
 *
 * Apart from `badrandom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `badrandom-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SliceView } from "./badrandom-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.badrandom.${part}.${key}`);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["quantumdice", "runs", "poissonrain"] as const;

/** The start of the slices under "The trick": they show the same whatever the play above is set to. */
const SLICE_SEED = 1;

export function BadrandomModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x_{n+1} = (a\,x_n + c) \bmod m \\ u_n = \frac{x_n}{m} \end{gathered}`}
        reads={m("recipe")}
        symbols={[
          { tex: "x_n", meaning: s("x") },
          { tex: "u_n", meaning: s("u") },
          { tex: "a", meaning: s("a") },
          { tex: "c", meaning: s("c") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\bmod`, meaning: s("mod") },
        ]}
      />
      <p>{m("three")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a = 2^{16} + 3 \\ a^2 = 2^{32} + 6a - 9 \\ x_{n+2} = (6\,x_{n+1} - 9\,x_n) \bmod 2^{31} \end{gathered}`}
        reads={m("square")}
        symbols={[
          { tex: "a", meaning: s("a_randu") },
          { tex: "x_n", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} 9\,u_n - 6\,u_{n+1} + u_{n+2} = k \\ k = -5, -4, \ldots, 9 \end{gathered}`}
        reads={m("planes")}
        symbols={[
          { tex: "u_n", meaning: s("u") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`d = \frac{1}{\sqrt{9^2 + 6^2 + 1^2}} = 0.092`}
        reads={m("gap")}
        symbols={[{ tex: "d", meaning: s("d") }]}
      />
      <Equation
        tex={String.raw`N \le \sqrt[3]{6\,m}`}
        reads={m("bound")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("left_out")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function BadrandomComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("exact")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (9 \cos\varphi - 6 \sin\varphi) \cos\vartheta \\ {} + \sin\vartheta = 0 \end{gathered}`}
        reads={c("edge")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`\vartheta`, meaning: s("theta") },
        ]}
      />
      <p>{c("others")}</p>
      <p>{c("sources")}</p>
    </>
  );
}

export function BadrandomTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("third")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SliceView seed={SLICE_SEED} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("why_hidden")}</p>
      <p>{w("good")}</p>
    </>
  );
}
