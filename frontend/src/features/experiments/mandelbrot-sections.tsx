/**
 * The text below the play of the Mandelbrot set's page: `MandelbrotModel`, `MandelbrotComputed`, `MandelbrotTrick`.
 *
 * Apart from `mandelbrot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `mandelbrot-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { NearChart } from "./mandelbrot-views";

/** Every symbol of the page's formulas; its meaning is `experiments.mandelbrot.symbols.<key>`. All are plain numbers without a unit. */
const SYMBOLS = {
  z: { tex: "z_n" },
  next: { tex: "z_{n+1}" },
  c: { tex: "c" },
  x: { tex: "x,\\ y" },
  new: { tex: "x',\\ y'" },
  a: { tex: "a,\\ b" },
  q: { tex: "q" },
  G: { tex: "G_n" },
  n: { tex: "n" },
  g: { tex: "g" },
  w: { tex: "w" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.mandelbrot.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.mandelbrot.symbols.${key}`) }))}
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

export function MandelbrotModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mandelbrot.model.${key}`);
  return (
    <>
      <p>{m("plane")}</p>
      <Formula tex="z_{n+1} = z_n^2 + c" reads="model.rule" symbols={["next", "z", "c"]} />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`\begin{aligned}x' &= x^2 - y^2 + a\\ y' &= 2xy + b\end{aligned}`}
        reads="model.parts"
        symbols={["x", "new", "a"]}
      />
      <p>{m("far")}</p>
      <Formula tex={String.raw`|z_{n+1}| \ge |z_n|\,(|z_n| - 1)`} reads="model.escape" symbols={["z", "next"]} />
      <p>{m("stay")}</p>
      <Formula
        tex={String.raw`\begin{gathered}q = \left(a - \tfrac14\right)^2 + b^2\\ q\left(q + a - \tfrac14\right) \le \tfrac14\,b^2\\ (a + 1)^2 + b^2 \le \tfrac1{16}\end{gathered}`}
        reads="model.sure"
        symbols={["a", "q"]}
      />
      <p>{m("julia")}</p>
    </>
  );
}

export function MandelbrotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mandelbrot.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <p>{c("honest")}</p>
      <Formula tex={String.raw`g = \frac{w/400}{2^{-53}}`} reads="computed.grain" symbols={["g", "w"]} />
      <p>{c("left_out")}</p>
    </>
  );
}

export function MandelbrotTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.mandelbrot.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <Formula tex="G_n = 2^{n-1}" reads="sweet.degree" symbols={["G", "n"]} />
      <p>{s("near")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <NearChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.mandelbrot.near.caption")}
        </figcaption>
      </figure>
      <p>{s("copies")}</p>
      <p>{s("pi")}</p>
      <Linked text={s("chaos_link")} exhibit="chaos" />
      <Linked text={s("kochisland_link")} exhibit="kochisland" />
      <Linked text={s("chaosgame_link")} exhibit="chaosgame" />
    </>
  );
}
