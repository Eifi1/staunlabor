/**
 * The text below the play of "Among giants": `EbbinghausModel`, `EbbinghausComputed`, `EbbinghausTrick`.
 *
 * Apart from `ebbinghaus-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `ebbinghaus-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PairView } from "./ebbinghaus-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.ebbinghaus.symbols.<key>`. */
const SYMBOLS = {
  g: { tex: "g" },
  x: { tex: "x", unit: "°" },
  a: { tex: "a" },
  b: { tex: "b" },
  c: { tex: "c" },
  D: { tex: "D", unit: "°" },
  D2: { tex: "D'", unit: "°" },
  E: { tex: "E" },
  x0: { tex: "x_0", unit: "°" },
  Delta: { tex: String.raw`\Delta` },
  t: { tex: "t" },
  s: { tex: "s" },
  n: { tex: "n" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.ebbinghaus.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.ebbinghaus.symbols.${key}`) }))}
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

export function EbbinghausModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ebbinghaus.model.${key}`);
  return (
    <>
      <p>{m("measurement")}</p>
      <Formula tex={String.raw`g = a\,x^{\,b} + c`} reads="model.fit" symbols={["g", "x", "a", "b", "c"]} />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`\begin{gathered} D' = D \cdot 2^{\,g} \\ E = 2^{\,g} - 1 \end{gathered}`}
        reads="model.match"
        symbols={["D2", "D", "g", "E"]}
      />
      <p>{m("widths")}</p>
      <p>{m("why")}</p>
      <p>{m("hand")}</p>
    </>
  );
}

export function EbbinghausComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ebbinghaus.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Formula
        tex={String.raw`x_0 = \left(-\frac{c}{a}\right)^{1/b}`}
        reads="computed.turn"
        symbols={["x0", "a", "b", "c"]}
      />
      <Formula
        tex={String.raw`\Delta = \frac{t\,s}{\sqrt{n}}`}
        reads="computed.band"
        symbols={["Delta", "t", "s", "n"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The usual picture: small circles close by, large ones further off, in widths of the disc. */
const USUAL = { small: 0.25, large: 1.25 } as const;

export function EbbinghausTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ebbinghaus.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("distance")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PairView gaps={USUAL} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("usual")}</p>
      <p>{s("people")}</p>
      <p>{s("others")}</p>
      <Linked text={s("misjudge")} exhibit="misjudge" />
      <Linked text={s("moonillusion")} exhibit="moonillusion" />
      <Linked text={s("samegrey")} exhibit="samegrey" />
    </>
  );
}
