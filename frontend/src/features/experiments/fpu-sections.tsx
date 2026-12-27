/**
 * The text below the play of the vibration that comes back: `FpuModel`, `FpuComputed`, `FpuTrick`.
 *
 * Apart from `fpu-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `fpu-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ReturnView } from "./fpu-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fpu.${part}.${key}`);
}

/** A sentence that leads to a neighbour, and the way there. */
function Neighbour({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function FpuModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const count = { tex: "N", meaning: s("N") };
  const uneven = { tex: String.raw`\alpha`, meaning: s("alpha") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot x_i = {}& x_{i+1} + x_{i-1} - 2x_i \\ &+ \alpha\,(x_{i+1} - x_i)^2 \\ &- \alpha\,(x_i - x_{i-1})^2 \end{aligned}`}
        reads={m("motion")}
        symbols={[{ tex: "x_i", meaning: s("x") }, { tex: String.raw`\ddot x_i`, meaning: s("xdd") }, uneven]}
      />
      <Equation
        tex={String.raw`\begin{gathered} a_k = \sum_{i} x_i \sin\frac{i k \pi}{N} \\ \omega_k = 2 \sin\frac{k\pi}{2N} \end{gathered}`}
        reads={m("arcs")}
        symbols={[
          { tex: "a_k", meaning: s("a") },
          { tex: "k", meaning: s("k") },
          count,
          { tex: String.raw`\omega_k`, meaning: s("omega") },
        ]}
      />
      <Equation
        tex={String.raw`E_k \propto \dot a_k^2 + \omega_k^2\,a_k^2`}
        reads={m("energy")}
        symbols={[
          { tex: "E_k", meaning: s("E") },
          { tex: String.raw`\dot a_k`, meaning: s("adot") },
        ]}
      />
      <Equation
        tex={String.raw`n \approx \frac{3}{\pi^{3/2}\sqrt{2}}\,\frac{N^{3/2}}{\sqrt{\alpha}}`}
        reads={m("toda")}
        symbols={[{ tex: "n", meaning: s("n") }, count, uneven]}
      />
      <p>{m("strong")}</p>
      <p>{m("open")}</p>
      <Neighbour says={m("coupled_link")} to="coupled" />
      <Neighbour says={m("string_link")} to="string" />
    </>
  );
}

export function FpuComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x_i(t+\delta) = {}& 2x_i(t) - x_i(t-\delta) \\ &+ \delta^2\,\ddot x_i(t) \end{aligned}`}
        reads={c("old")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "x_i(t)", meaning: s("xt") },
        ]}
      />
      <p>{c("eleven")}</p>
      <p>{c("units")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FpuTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ReturnView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("pulses")}</p>
      <Neighbour says={w("soliton_link")} to="soliton" />
      <p>{w("tsingou")}</p>
    </>
  );
}
