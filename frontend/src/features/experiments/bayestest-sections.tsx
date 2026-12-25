/**
 * The text below the play of the positive test: `BayestestModel`, `BayestestComputed`, `BayestestTrick`.
 *
 * Apart from `bayestest-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `bayestest-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ArrowsView } from "./bayestest-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.bayestest.symbols.<key>`. */
const SYMBOLS = {
  P: { tex: "P" },
  Q: { tex: "Q" },
  P2: { tex: "P_2" },
  h: { tex: "h" },
  e: { tex: "e" },
  z: { tex: "z" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.bayestest.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.bayestest.symbols.${key}`) }))}
    />
  );
}

/** A paragraph that ends in the way to a neighbouring exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BayestestModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bayestest.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <Formula
        tex={String.raw`P = \frac{h\,e}{h\,e + (1-h)(1-z)}`}
        reads="model.alarm"
        symbols={["P", "h", "e", "z"]}
      />
      <p>{m("quiet")}</p>
      <Formula tex={String.raw`Q = \frac{(1-h)\,z}{(1-h)\,z + h\,(1-e)}`} reads="model.silence" symbols={["Q"]} />
      <p>{m("again")}</p>
      <Formula tex={String.raw`P_2 = \frac{h\,e^2}{h\,e^2 + (1-h)(1-z)^2}`} reads="model.twice" symbols={["P2"]} />
      <p>{m("mail")}</p>
      <Linked text={m("epidemic")} exhibit="epidemic" />
    </>
  );
}

export function BayestestComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bayestest.computed.${key}`);
  return (
    <>
      <p>{c("means")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BayestestTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bayestest.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <Formula
        tex={String.raw`\frac{P}{1-P} = \frac{h}{1-h} \cdot \frac{e}{1-z}`}
        reads="sweet.odds"
        symbols={["P", "h", "e", "z"]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ArrowsView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("group")}</p>
      <p>{s("survey")}</p>
      <Linked text={s("doors")} exhibit="doors" />
    </>
  );
}
