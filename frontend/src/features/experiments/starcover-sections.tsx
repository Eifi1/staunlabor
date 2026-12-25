/**
 * The text below the play of "A shadow shows the shape": `StarcoverModel`, `StarcoverComputed`, `StarcoverTrick`.
 *
 * Apart from `starcover-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `starcover-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/starcover";
import { TrickView } from "./starcover-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.starcover.symbols.<key>`. */
const SYMBOLS = {
  L: { tex: "L_i", unit: "km" },
  v: { tex: "v", unit: "km/s" },
  T: { tex: "T_i", unit: "s" },
  A: { tex: "A", unit: "km²" },
  w: { tex: "w", unit: "km" },
  d: { tex: "d", unit: "km" },
  x: { tex: "x", unit: "km" },
  u: { tex: "u", unit: "s" },
  sd: { tex: String.raw`\sigma_d`, unit: "km" },
  s: { tex: String.raw`\sigma`, unit: "s" },
  n: { tex: "n" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.starcover.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.starcover.symbols.${key}`) }))}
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

export function StarcoverModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.starcover.model.${key}`);
  return (
    <>
      <p>{m("shadow")}</p>
      <Formula tex="L_i = v\,T_i" reads="model.chord" symbols={["L", "v", "T"]} />
      <p>{m("line")}</p>
      <Formula tex={String.raw`A \approx w \sum_i L_i`} reads="model.area" symbols={["A", "w", "L"]} />
      <Formula tex={String.raw`d = 2\sqrt{\frac{A}{\pi}}`} reads="model.size" symbols={["d", "A"]} />
      <p>{m("numbers")}</p>
      <p>{m("clocks")}</p>
      <Formula tex="x = v\,u" reads="model.shift" symbols={["x", "v", "u"]} />
    </>
  );
}

export function StarcoverComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.starcover.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`\sigma_d \approx \frac{d}{2A}\,w\,v\,\sigma\,\sqrt{2n}`}
        reads="computed.spread"
        symbols={["sd", "d", "A", "w", "v", "s", "n"]}
      />
      <p>{c("more")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StarcoverTrick({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.starcover.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("slide")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView setup={setup} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.starcover.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("real")}</p>
      <Linked text={s("transit_link")} exhibit="transit" />
      <Linked text={s("rubble_link")} exhibit="rubblepile" />
    </>
  );
}
