/**
 * The text below the play of the reactor in the ore: `OkloModel`, `OkloComputed`, `OkloTrick`.
 *
 * Apart from `oklo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `oklo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./oklo-views";
import type { Seam } from "./simulate/oklo";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.oklo.symbols.<key>`. */
const SYMBOLS = {
  x: { tex: "x" },
  T: { tex: "T", unit: "a" },
  l5: { tex: String.raw`\lambda_{235}`, unit: "1/a" },
  l8: { tex: String.raw`\lambda_{238}`, unit: "1/a" },
  p: { tex: "p" },
  f: { tex: "f" },
  k: { tex: "k" },
  beta: { tex: String.raw`\beta`, unit: "b" },
  best: { tex: String.raw`f_\mathrm{b}` },
  least: { tex: String.raw`f_\mathrm{m}` },
  A: { tex: "A", unit: "b" },
} as const;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.oklo.${part}.${key}`);
}

/** One formula, its sentence and the symbols it names. */
function Formula({ tex, reads, names }: { tex: string; reads: string; names: (keyof typeof SYMBOLS)[] }) {
  const s = useWords("symbols");
  return <Equation tex={tex} reads={reads} symbols={names.map((name) => ({ ...SYMBOLS[name], meaning: s(name) }))} />;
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

export function OkloModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`x = \frac{1}{1 + 137.88\;e^{-(\lambda_{235} - \lambda_{238})\,T}}`}
        reads={m("share")}
        names={["x", "T", "l5", "l8"]}
      />
      <Linked text={m("zircon_link")} exhibit="zircon" />
      <p>{m("water")}</p>
      <Formula tex={String.raw`p = e^{-0.7031\,f^{-0.58}}`} reads={m("escape")} names={["p", "f"]} />
      <Formula
        tex={String.raw`\begin{aligned} k &= 2.47\;p\;\frac{580\,x}{A + 0.33\,f} \\ A &= 690\,x + 2.7\,(1 - x) + \beta \end{aligned}`}
        reads={m("follow")}
        names={["k", "p", "x", "f", "A", "beta"]}
      />
      <p>{m("barn")}</p>
      <p>{m("ticking")}</p>
      <Linked text={m("reactor_link")} exhibit="reactor" />
      <p>{m("found")}</p>
    </>
  );
}

export function OkloComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("halving")}</p>
      <Formula
        tex={String.raw`\begin{aligned} &0.7031 \cdot 0.58\,(A + 0.33\,f_\mathrm{b}) \\ &\quad = 0.33\,f_\mathrm{b}^{\,1.58} \\ &k(f_\mathrm{m}) = 1, \quad f_\mathrm{m} \le f_\mathrm{b} \end{aligned}`}
        reads={c("ends")}
        names={["best", "least", "A", "k"]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OkloTrick({ seam }: { seam: Seam | undefined }) {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("time")}</p>
      {seam && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShareChart seam={seam} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.oklo.shares.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("water")}</p>
      <p>{w("answer")}</p>
    </>
  );
}
