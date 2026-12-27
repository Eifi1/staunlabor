/**
 * The text below the play of "How many balls can one follow?": `TrackballsModel`, `TrackballsComputed`,
 * `TrackballsTrick`.
 *
 * Apart from `trackballs-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `trackballs-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/trackballs";
import { LimitView } from "./trackballs-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.trackballs.symbols.<key>`. */
const SYMBOLS = {
  N: { tex: "N" },
  tau: { tex: String.raw`\tau`, unit: "ms" },
  T: { tex: "T", unit: "ms" },
  v: { tex: "v", unit: "Ø/s" },
  d: { tex: "d", unit: "Ø" },
  f: { tex: "f", unit: "Hz" },
  K: { tex: "K" },
  n: { tex: "n" },
  c: { tex: "c" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.trackballs.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.trackballs.symbols.${key}`) }))}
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

export function TrackballsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.trackballs.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`T = N\,\tau`} reads="model.round" symbols={["T", "N", "tau"]} />
      <Formula tex={String.raw`v\,T < \frac{d}{2}`} reads="model.keeps" symbols={["v", "T", "d"]} />
      <Formula
        tex={String.raw`f = \frac{v}{d} < \frac{1}{2\,N\,\tau}`}
        reads="model.limit"
        symbols={["f", "v", "d", "N", "tau"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("open")}</p>
    </>
  );
}

export function TrackballsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.trackballs.computed.${key}`);
  return (
    <>
      <p>{c("balls")}</p>
      <Formula
        tex={String.raw`c = K + (N - K)\,\frac{N - K}{n - K}`}
        reads="computed.right"
        symbols={["c", "K", "N", "n"]}
      />
      <Formula
        tex={String.raw`K = \frac{n\,c - N^2}{n + c - 2N}`}
        reads="computed.followed"
        symbols={["K", "n", "c", "N"]}
      />
      <p>{c("one_run")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TrackballsTrick({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.trackballs.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LimitView setup={start} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <Linked text={s("findred")} exhibit="findred" />
      <Linked text={s("sevendigits")} exhibit="sevendigits" />
    </>
  );
}
