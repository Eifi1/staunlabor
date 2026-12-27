/**
 * The text below the play of "The blind moment": `AttentionblinkModel`, `AttentionblinkComputed`,
 * `AttentionblinkTrick`.
 *
 * Apart from `attentionblink-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the model's play, `attentionblink-run.tsx` the visitor's test, `attentionblink-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PartsView } from "./attentionblink-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/attentionblink";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.attentionblink.symbols.<key>`. */
const SYMBOLS = {
  t: { tex: "t", unit: "ms" },
  n: { tex: "n" },
  delta: { tex: String.raw`\Delta`, unit: "ms" },
  R: { tex: "R" },
  B: { tex: "B", unit: "ms" },
  tau: { tex: String.raw`\tau`, unit: "ms" },
  S: { tex: "S" },
  g: { tex: "g", unit: "ms" },
  P: { tex: "P" },
  P0: { tex: "P_0" },
  w: { tex: String.raw`w_\pm` },
  p: { tex: String.raw`\hat p` },
  m: { tex: "m" },
  z: { tex: "z" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.attentionblink.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.attentionblink.symbols.${key}`) }))}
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

export function AttentionblinkModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.attentionblink.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`t = n\,\Delta`} reads="model.after" symbols={["t", "n", "delta"]} />
      <Formula
        tex={String.raw`R = e^{-(B - t)/\tau} \quad (t < B)`}
        reads="model.left"
        symbols={["R", "B", "t", "tau"]}
      />
      <Formula tex={String.raw`S = e^{-(t/g)^2}`} reads="model.slip" symbols={["S", "t", "g"]} />
      <Formula
        tex={String.raw`P = P_0\,\bigl(S + (1 - S)\,R\bigr)`}
        reads="model.seen"
        symbols={["P", "P0", "S", "R"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("masked")}</p>
      <p>{m("open")}</p>
    </>
  );
}

export function AttentionblinkComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.attentionblink.computed.${key}`);
  return (
    <>
      <p>{c("measured")}</p>
      <p>{c("fitted")}</p>
      <p>{c("yours")}</p>
      <Formula
        tex={String.raw`\begin{gathered} w_\pm = \frac{1}{1 + z^2/m}\Bigl(\hat p + \frac{z^2}{2m} \\ {}\pm \frac{z}{2m}\sqrt{4m\,\hat p\,(1 - \hat p) + z^2}\Bigr) \end{gathered}`}
        reads="computed.span"
        symbols={["w", "p", "m", "z"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function AttentionblinkTrick({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.attentionblink.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("ways")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PartsView setup={start} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("brain")}</p>
      <Linked text={s("changeblind")} exhibit="changeblind" />
      <Linked text={s("sevendigits")} exhibit="sevendigits" />
    </>
  );
}
