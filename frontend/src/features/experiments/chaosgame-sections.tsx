/**
 * The text below the play of "Random jumps draw a pattern": `ChaosgameModel`, `ChaosgameComputed`, `ChaosgameTrick`.
 *
 * Apart from `chaosgame-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `chaosgame-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { FernView } from "./chaosgame-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.chaosgame.symbols.<key>`. All are lengths in the polygon's own
 *  measure, shares or counts, so none has a unit. */
const SYMBOLS = {
  x: { tex: "x_n" },
  next: { tex: "x_{n+1}" },
  c: { tex: "c" },
  r: { tex: "r" },
  n: { tex: "n" },
  d0: { tex: "d_0" },
  dn: { tex: "d_n" },
  N: { tex: "N" },
  k: { tex: "k" },
  F: { tex: "F" },
  D: { tex: "D" },
  touch: { tex: String.raw`r_\mathrm{b}` },
  w: { tex: "w" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.chaosgame.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.chaosgame.symbols.${key}`) }))}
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

export function ChaosgameModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chaosgame.model.${key}`);
  return (
    <>
      <p>{m("rule")}</p>
      <Formula tex={String.raw`x_{n+1} = x_n + r\,(c - x_n)`} reads="model.jump" symbols={["next", "x", "r", "c"]} />
      <p>{m("start")}</p>
      <Formula tex="d_n = (1 - r)^n\,d_0" reads="model.forget" symbols={["dn", "d0", "r", "n"]} />
      <p>{m("copies")}</p>
      <Formula tex={String.raw`F = \left(N\,(1 - r)^2\right)^k`} reads="model.area" symbols={["F", "N", "r", "k"]} />
      <p>{m("between")}</p>
      <Formula
        tex={String.raw`D = \frac{\ln N}{\ln\frac{1}{1 - r}}`}
        reads="model.dimension"
        symbols={["D", "N", "r"]}
      />
    </>
  );
}

export function ChaosgameComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chaosgame.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula tex={String.raw`r_\mathrm{b} = \frac{w}{w + 1}`} reads="computed.touch" symbols={["touch", "w"]} />
      <p>{c("ban")}</p>
      <Formula
        tex={String.raw`D = \frac{\ln (N - 1)}{\ln\frac{1}{1 - r}}`}
        reads="computed.ban_dimension"
        symbols={["D", "N", "r"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChaosgameTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.chaosgame.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("turn")}</p>
      <p>{s("fern")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FernView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.chaosgame.fern.caption")}
        </figcaption>
      </figure>
      <p>{s("genes")}</p>
      <Linked text={s("galton_link")} exhibit="galton" />
      <Linked text={s("coastline_link")} exhibit="coastline" />
    </>
  );
}
