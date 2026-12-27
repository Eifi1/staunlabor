/**
 * The text below the play of "At a glance": `GlancecountModel`, `GlancecountComputed`, `GlancecountTrick`.
 *
 * Apart from `glancecount-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the model's play, `glancecount-run.tsx` the visitor's test, `glancecount-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CostView } from "./glancecount-views";
import type { Setup } from "./simulate/glancecount";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.glancecount.symbols.<key>`. */
const SYMBOLS = {
  P: { tex: "P(k)" },
  Z: { tex: "Z" },
  k: { tex: "k" },
  I: { tex: "I", unit: "bit" },
  B: { tex: "B", unit: "bit" },
  R: { tex: "R", unit: "bit/s" },
  t: { tex: "t", unit: "s" },
  Q: { tex: "Q(k|n)" },
  n: { tex: "n" },
  beta: { tex: String.raw`\beta` },
  K: { tex: "K_n", unit: "bit" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.glancecount.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.glancecount.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function GlancecountModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.glancecount.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`P(k) = \frac{1}{Z\,k^2}`} reads="model.prior" symbols={["P", "Z", "k"]} />
      <Formula tex={String.raw`I = \min(B,\; R\,t)`} reads="model.budget" symbols={["I", "B", "R", "t"]} />
      <Formula
        tex={String.raw`\sum_{k} Q(k|n)\,\log_2 \frac{Q(k|n)}{P(k)} \le I`}
        reads="model.bound"
        symbols={["Q", "P", "I", "k", "n"]}
      />
      <Formula
        tex={String.raw`Q(k|n) \propto P(k)\,e^{-\beta (n - k)^2}`}
        reads="model.best"
        symbols={["Q", "P", "beta", "n", "k"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("time")}</p>
      <p>{m("open")}</p>
    </>
  );
}

export function GlancecountComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glancecount.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <p>{c("fitted")}</p>
      <p>{c("scatter")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GlancecountTrick({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.glancecount.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CostView budget={start.most_bits} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <Formula
        tex={String.raw`K_n = \log_2 \frac{1}{P(n)} = \log_2 Z + 2 \log_2 n`}
        reads="sweet.cost"
        symbols={["K", "P", "Z", "n"]}
      />
      <p>{s("people")}</p>
      <Linked text={s("weber")} exhibit="weber" />
      <Linked text={s("guess")} exhibit="guess" />
    </>
  );
}
