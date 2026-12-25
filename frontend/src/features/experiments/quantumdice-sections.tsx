/**
 * The text below the play of the dice nobody can know: `QuantumdiceModel`, `QuantumdiceComputed`, `QuantumdiceTrick`.
 *
 * Apart from `quantumdice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `quantumdice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TimesView } from "./quantumdice-views";

/** Every symbol of the page's formulas; its meaning is `experiments.quantumdice.symbols.<key>`. */
const SYMBOLS = {
  X: { tex: "X_i" },
  b: { tex: "b_i" },
  m: { tex: "m" },
  R: { tex: "R_n" },
  k: { tex: "k" },
  n: { tex: "n" },
  N: { tex: String.raw`\bar n` },
  P: { tex: "P(b_1, \\ldots, b_n)" },
  PF: { tex: "P_1" },
  PV: { tex: "P_2" },
  S: { tex: "S" },
  V: { tex: "V" },
  h: { tex: "h" },
  erfc: { tex: String.raw`\operatorname{erfc}` },
  p: { tex: "p" },
  q: { tex: "q" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.quantumdice.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.quantumdice.symbols.${key}`) }))}
    />
  );
}

/** A paragraph that ends in the way to a neighbouring exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function QuantumdiceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.quantumdice.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <Formula
        tex={String.raw`\begin{gathered} X_{i+1} = 16807 \cdot X_i \bmod m \\ m = 2^{31} - 1 \\ b_i = 1 \;\Leftrightarrow\; X_{i+1} \ge \tfrac{m}{2} \end{gathered}`}
        reads="model.generator"
        symbols={["X", "m", "b"]}
      />
      <Formula tex={String.raw`R_n = 1 + \frac{2^k - 1}{2^n}`} reads="model.left" symbols={["R", "k", "n"]} />
      <Formula
        tex={String.raw`\bar n = \sum_{n=0}^{\infty} \left[1 - \left(1 - 2^{-n}\right)^{2^k - 1}\right] \approx k + \tfrac{4}{3}`}
        reads="model.usual"
        symbols={["N"]}
      />
      <Linked text={m("photon")} exhibit="electrons" />
      <Formula
        tex={String.raw`P(b_1, \ldots, b_n) = \left(\tfrac{1}{2}\right)^n`}
        reads="model.independent"
        symbols={["P"]}
      />
      <Linked text={m("bell")} exhibit="entangled" />
      <p>{m("tests")}</p>
      <Formula
        tex={String.raw`P_1 = \operatorname{erfc}\frac{|S|}{\sqrt{2n}}`}
        reads="model.frequency"
        symbols={["PF", "S", "erfc"]}
      />
      <Formula
        tex={String.raw`P_2 = \operatorname{erfc}\frac{\left|V - 2nh(1-h)\right|}{2\sqrt{2n}\;h(1-h)}`}
        reads="model.runs"
        symbols={["PV", "V", "h"]}
      />
      <Linked text={m("pi")} exhibit="runs" />
    </>
  );
}

export function QuantumdiceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.quantumdice.computed.${key}`);
  return (
    <>
      <p>{c("machine")}</p>
      <p>{c("photons")}</p>
      <Formula
        tex={String.raw`\begin{gathered} P(01) = (1-p)\,p = P(10) \\ q = 2p\,(1-p) \end{gathered}`}
        reads="computed.pairs"
        symbols={["p", "q"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function QuantumdiceTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.quantumdice.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TimesView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("debian")}</p>
    </>
  );
}
