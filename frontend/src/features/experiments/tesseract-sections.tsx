/**
 * The text below the play of "The shadow of a four-dimensional cube": `TesseractModel`, `TesseractComputed`, `TesseractTrick`.
 *
 * Apart from `tesseract-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `tesseract-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./tesseract-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.tesseract.symbols.<key>`. */
const SYMBOLS = {
  E: { tex: "E" },
  n: { tex: "n" },
  m: { tex: "m" },
  x: { tex: "x" },
  w: { tex: "w" },
  turned: { tex: "x', w'" },
  alpha: { tex: String.raw`\alpha`, unit: "°" },
  XYZ: { tex: "X, Y, Z" },
  xyz: { tex: "x, y, z" },
  D: { tex: "D" },
  k: { tex: "k" },
  V: { tex: "V" },
  u: { tex: "u_x, u_y, u_z, u_w" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.tesseract.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.tesseract.symbols.${key}`) }))}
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

export function TesseractModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tesseract.model.${key}`);
  return (
    <>
      <p>{m("body")}</p>
      <Formula tex={String.raw`E = 2^{\,n-m}\binom{n}{m}`} reads="model.count" symbols={["E", "n", "m"]} />
      <p>{m("turning")}</p>
      <Formula
        tex={String.raw`\begin{aligned}x' &= x\cos\alpha - w\sin\alpha\\ w' &= x\sin\alpha + w\cos\alpha\end{aligned}`}
        reads="model.turn"
        symbols={["turned", "x", "w", "alpha"]}
      />
      <p>{m("light")}</p>
      <Formula
        tex={String.raw`(X, Y, Z) = \frac{D}{D - w}\,(x, y, z)`}
        reads="model.shadow"
        symbols={["XYZ", "xyz", "w", "D"]}
      />
      <Formula tex={String.raw`k = \frac{D - \tfrac12}{D + \tfrac12}`} reads="model.nested" symbols={["k", "D"]} />
      <p>{m("inside_out")}</p>
      <Formula tex={String.raw`\cos\alpha = \frac{1}{2D}`} reads="model.flat" symbols={["alpha", "D"]} />
    </>
  );
}

export function TesseractComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tesseract.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`\begin{aligned}V ={}& |u_x| + |u_y|\\ &+ |u_z| + |u_w|\end{aligned}`}
        reads="computed.sun"
        symbols={["V", "u"]}
      />
      <p>{c("bodies")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TesseractTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.tesseract.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("sheet")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tesseract.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("flat")}</p>
      <p>{s("screen")}</p>
      <Linked text={s("necker_link")} exhibit="neckercube" />
      <Linked text={s("rupert_link")} exhibit="rupert" />
    </>
  );
}
