/**
 * The text below the play of "The coast that keeps growing": `CoastlineModel`, `CoastlineComputed`, `CoastlineTrick`.
 *
 * Apart from `coastline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `coastline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./coastline-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.coastline.symbols.<key>`. */
const SYMBOLS = {
  L: { tex: "L", unit: "km" },
  G: { tex: "G", unit: "km" },
  n: { tex: "n" },
  r: { tex: "r", unit: "km" },
  F: { tex: "F", unit: "km" },
  D: { tex: "D" },
  s: { tex: "s", unit: "km" },
  k: { tex: "k" },
  Lk: { tex: "L_k", unit: "km" },
  Gk: { tex: "G_k", unit: "km" },
  x: { tex: "x_i" },
  y: { tex: "y_i" },
  mean: { tex: String.raw`\bar x,\ \bar y` },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.coastline.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.coastline.symbols.${key}`) }))}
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

export function CoastlineModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.coastline.model.${key}`);
  return (
    <>
      <p>{m("walk")}</p>
      <Formula tex={String.raw`L = n\,G + r`} reads="model.sum" symbols={["L", "n", "G", "r"]} />
      <p>{m("numbers")}</p>
      <p>{m("richardson")}</p>
      <Formula tex={String.raw`L(G) = F\,G^{\,1 - D}`} reads="model.law" symbols={["L", "G", "F", "D"]} />
      <p>{m("meaning")}</p>
      <p>{m("snowflake")}</p>
      <Formula
        tex={String.raw`G_k = \frac{s}{3^k}, \quad L_k = 3\,s\left(\frac{4}{3}\right)^{k}`}
        reads="model.koch"
        symbols={["Gk", "Lk", "s", "k"]}
      />
      <Formula tex={String.raw`D = \frac{\ln 4}{\ln 3} \approx 1.262`} reads="model.dimension" symbols={["D"]} />
      <p>{m("circle")}</p>
    </>
  );
}

export function CoastlineComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.coastline.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`D = 1 - \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}`}
        reads="computed.fit"
        symbols={["D", "x", "y", "mean"]}
      />
      <p>{c("scatter")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CoastlineTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.coastline.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.coastline.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("real")}</p>
      <Linked text={s("map_link")} exhibit="worldmap" />
      <Linked text={s("ink_link")} exhibit="ink" />
    </>
  );
}
