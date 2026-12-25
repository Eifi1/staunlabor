/**
 * The text below the play of "The sofa round the corner": `SofaModel`, `SofaComputed`, `SofaTrick`.
 *
 * Apart from `sofa-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `sofa-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./sofa-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.sofa.symbols.<key>`. */
const SYMBOLS = {
  A: { tex: "A", unit: "m²" },
  w: { tex: "w", unit: "m" },
  m: { tex: "m" },
  r: { tex: "r" },
  x: { tex: "x" },
  y: { tex: "y" },
  phi: { tex: String.raw`\varphi`, unit: "°" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.sofa.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.sofa.symbols.${key}`) }))}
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

export function SofaModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sofa.model.${key}`);
  return (
    <>
      <p>{m("square")}</p>
      <Formula tex={String.raw`A = \frac{\pi}{2}\,w^2`} reads="model.half" symbols={["A", "w"]} />
      <p>{m("handset")}</p>
      <Formula
        tex={String.raw`\begin{aligned}x &= \frac{m}{2}\cos 2\varphi\\ y &= \frac{m}{2}\sin 2\varphi\end{aligned}`}
        reads="model.path"
        symbols={["x", "y", "m", "phi"]}
      />
      <Formula tex={String.raw`r \ge \frac{m}{2}`} reads="model.fits" symbols={["r", "m"]} />
      <Formula
        tex={String.raw`A = \left(\frac{\pi}{2} + m - \frac{\pi r^2}{2}\right) w^2`}
        reads="model.area"
        symbols={["A", "m", "r", "w"]}
      />
      <Formula tex={String.raw`2 = \pi\,r`} reads="model.best" symbols={["r"]} />
    </>
  );
}

export function SofaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sofa.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`A = \left(\frac{\pi}{2} + \frac{2}{\pi}\right) w^2`}
        reads="computed.largest"
        symbols={["A", "w"]}
      />
      <p>{c("gerver")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SofaTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.sofa.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("hole")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.sofa.trick.caption")}</figcaption>
      </figure>
      <p>{s("gerver")}</p>
      <p>{s("proof")}</p>
      <Linked text={s("rupert_link")} exhibit="rupert" />
    </>
  );
}
