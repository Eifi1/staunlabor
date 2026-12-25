/**
 * The text below the play of "The one red thing pops out": `FindredModel`, `FindredComputed`,
 * `FindredTrick`.
 *
 * Apart from `findred-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `findred-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MeasuredView } from "./findred-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.findred.symbols.<key>`. */
const SYMBOLS = {
  n: { tex: "n" },
  p: { tex: "p" },
  c: { tex: "c" },
  s: { tex: "s", unit: "ms" },
  t0: { tex: "t_0", unit: "ms" },
  t: { tex: "t", unit: "ms" },
  tgone: { tex: String.raw`t_{\text{L}}`, unit: "ms" },
  sigma: { tex: String.raw`\sigma`, unit: "ms" },
  b: { tex: "b", unit: "ms" },
  ni: { tex: "n_i" },
  ti: { tex: "t_i", unit: "ms" },
  means: { tex: String.raw`\bar n,\ \bar t` },
  that: { tex: String.raw`\hat t_i`, unit: "ms" },
  m: { tex: "m" },
  sb: { tex: String.raw`\sigma_b`, unit: "ms" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.findred.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.findred.symbols.${key}`) }))}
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

export function FindredModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.findred.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`c = 1 + p\,(n - 1)`} reads="model.candidates" symbols={["c", "p", "n"]} />
      <Formula tex={String.raw`t = t_0 + s\,\frac{c + 1}{2}`} reads="model.there" symbols={["t", "t0", "s", "c"]} />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`t_{\text{L}} = t_0 + s\,p\,n`}
        reads="model.gone"
        symbols={["tgone", "t0", "s", "p", "n"]}
      />
      <Formula
        tex={String.raw`\sigma = s\,\sqrt{\frac{c^2 - 1}{12}}`}
        reads="model.spread"
        symbols={["sigma", "s", "c"]}
      />
      <p>{m("more")}</p>
      <p>{m("assumed")}</p>
    </>
  );
}

export function FindredComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.findred.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\begin{aligned} b &= \frac{\sum (n_i - \bar n)(t_i - \bar t)}{\sum (n_i - \bar n)^2} \\[4pt] \sigma_b^2 &= \frac{\sum (t_i - \hat t_i)^2}{(m - 2)\sum (n_i - \bar n)^2} \end{aligned}`}
        reads="computed.line"
        symbols={["b", "sb", "ni", "ti", "means", "that", "m"]}
      />
      <p>{c("sure")}</p>
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FindredTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.findred.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.findred.trick.caption")}
        </figcaption>
      </figure>
      <Linked text={s("changeblind")} exhibit="changeblind" />
      <Linked text={s("stroop")} exhibit="stroop" />
    </>
  );
}
