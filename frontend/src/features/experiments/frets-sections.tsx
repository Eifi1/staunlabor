/**
 * The text below the play of "The frets move closer": `FretsModel`, `FretsComputed`, `FretsTrick`.
 *
 * Apart from `frets-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `frets-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RowsView } from "./frets-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.frets.symbols.<key>`. */
const SYMBOLS = {
  L: { tex: "L_n", unit: "mm" },
  L0: { tex: "L_0", unit: "mm" },
  Lb: { tex: "L_{n-1}", unit: "mm" },
  n: { tex: "n" },
  g: { tex: "g_n", unit: "mm" },
  S: { tex: "s_n", unit: "ct" },
  E: { tex: "E", unit: "N/mm²" },
  A: { tex: "A", unit: "mm²" },
  T: { tex: "T", unit: "N" },
  delta: { tex: String.raw`\delta_n` },
  b: { tex: "b", unit: "mm" },
  d: { tex: "d", unit: "mm" },
  m: { tex: "m_n", unit: "ct" },
  c: { tex: "c", unit: "mm" },
  H: { tex: "H", unit: "mm" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.frets.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.frets.symbols.${key}`) }))}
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

export function FretsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.frets.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`L_n = \frac{L_0}{2^{\,n/12}}`} reads="model.length" symbols={["L", "L0", "n"]} />
      <Formula
        tex={String.raw`\begin{aligned} g_n &= \left(1 - 2^{-1/12}\right) L_{n-1} \\ &\approx \frac{L_{n-1}}{17.817} \end{aligned}`}
        reads="model.gap"
        symbols={["g", "Lb"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("eighteen")}</p>
      <p>{m("press")}</p>
      <Formula
        tex={String.raw`s_n = 600\,\log_2\!\left(1 + \frac{E A}{T}\,\delta_n\right)`}
        reads="model.stretch"
        symbols={["S", "E", "A", "T", "delta"]}
      />
      <Formula
        tex={String.raw`b = \frac{d}{4}\sqrt{\frac{E A}{T}}`}
        reads="model.stiffness"
        symbols={["b", "d", "E", "A", "T"]}
      />
      <p>{m("sound")}</p>
    </>
  );
}

export function FretsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.frets.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`\begin{aligned} m_n &= 1200\,\log_2 \frac{L_0 - b}{L_n - b} \\ &\quad + s_n - 100\,n \end{aligned}`}
        reads="computed.miss"
        symbols={["m", "L0", "L", "b", "S", "n"]}
      />
      <Formula
        tex={String.raw`c \approx b + \frac{E A}{T}\,\frac{H^2}{L_0}`}
        reads="computed.saddle"
        symbols={["c", "b", "E", "A", "T", "H", "L0"]}
      />
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FretsTrick({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.frets.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("same")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RowsView scale={scale} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.frets.rows.caption")}</figcaption>
      </figure>
      <p>{s("saddle")}</p>
      <p>{s("forgive")}</p>
      <Linked text={s("temperament_link")} exhibit="temperament" />
      <Linked text={s("pluck_link")} exhibit="pluck" />
    </>
  );
}
