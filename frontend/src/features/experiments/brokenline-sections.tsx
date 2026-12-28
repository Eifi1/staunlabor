/**
 * The text below the play of "The line behind the bar": `BrokenlineModel`, `BrokenlineComputed`,
 * `BrokenlineTrick`.
 *
 * Apart from `brokenline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `brokenline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.brokenline.symbols.<key>`. */
const SYMBOLS = {
  h: { tex: "h", unit: "" },
  seen: { tex: "h'", unit: "" },
  w: { tex: "w", unit: "" },
  alpha: { tex: String.raw`\alpha`, unit: "°" },
  delta: { tex: String.raw`\delta`, unit: "°" },
  E: { tex: "E", unit: "" },
  D: { tex: String.raw`\Delta`, unit: "°" },
  t: { tex: "t", unit: "" },
  s: { tex: "s", unit: "°" },
  n: { tex: "n", unit: "" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.brokenline.${reads}`)}
      symbols={symbols.map((key) => ({
        tex: SYMBOLS[key].tex,
        meaning: t(`experiments.brokenline.symbols.${key}`),
        ...(SYMBOLS[key].unit ? { unit: SYMBOLS[key].unit } : {}),
      }))}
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

export function BrokenlineModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.brokenline.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <Formula
        tex={String.raw`\begin{aligned} h &= w\,\cot\alpha \\ h' &= w\,\cot(\alpha + \delta) \end{aligned}`}
        reads="model.heights"
        symbols={["h", "seen", "w", "alpha", "delta"]}
      />
      <Formula
        tex={String.raw`\begin{aligned} E &= h - h' \\ &= \frac{w\,\sin\delta}{\sin\alpha\;\sin(\alpha + \delta)} \end{aligned}`}
        reads="model.offset"
        symbols={["E", "w", "alpha", "delta"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("limits")}</p>
      <p>{m("debate")}</p>
    </>
  );
}

export function BrokenlineComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.brokenline.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\delta = \operatorname{arccot}\frac{h'}{w} - \alpha`}
        reads="computed.reading"
        symbols={["delta", "seen", "w", "alpha"]}
      />
      <Formula tex={String.raw`\Delta = \frac{t\,s}{\sqrt{n}}`} reads="computed.band" symbols={["D", "t", "s", "n"]} />
      <p>{c("scatter")}</p>
      <p>{c("yours")}</p>
    </>
  );
}

export function BrokenlineTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.brokenline.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("mosaic")}</p>
      <Linked text={s("misjudge")} exhibit="misjudge" />
      <Linked text={s("tiles")} exhibit="tiles" />
    </>
  );
}
