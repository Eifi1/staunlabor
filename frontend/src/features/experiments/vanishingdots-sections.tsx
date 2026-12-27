/**
 * The text below the play of the vanishing dots: `VanishingdotsModel`, `VanishingdotsComputed`, `VanishingdotsTrick`.
 *
 * Apart from `vanishingdots-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `vanishingdots-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RateChart } from "./vanishingdots-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.vanishingdots.symbols.<key>`. */
const SYMBOLS = {
  p: { tex: "p" },
  N: { tex: "N", unit: "1/min" },
  Tw: { tex: String.raw`T_\mathrm{0}`, unit: "s" },
  Ts: { tex: String.raw`T_\mathrm{1}`, unit: "s" },
  P: { tex: "P" },
  n: { tex: "n" },
  M: { tex: "M", unit: "1/min" },
  a: { tex: "a", unit: "cm" },
  w: { tex: "w", unit: "cm" },
  t: { tex: "t", unit: "s" },
  T: { tex: "T", unit: "s" },
  u: { tex: "u" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.vanishingdots.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.vanishingdots.symbols.${key}`) }))}
    />
  );
}

export function VanishingdotsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vanishingdots.model.${key}`);
  return (
    <>
      <p>{m("history")}</p>
      <p>{m("study")}</p>
      <Formula
        tex={String.raw`\begin{aligned} T_\mathrm{0} &= \frac{60\,p}{N} \\ T_\mathrm{1} &= \frac{60\,(1 - p)}{N} \end{aligned}`}
        reads="model.whiles"
        symbols={["Tw", "Ts", "p", "N"]}
      />
      <p>{m("three")}</p>
      <Formula tex="P = 1 - (1 - p)^n" reads="model.any" symbols={["P", "p", "n"]} />
      <Formula tex={String.raw`M = n \, N \, (1 - p)^{n-1}`} reads="model.often" symbols={["M", "n", "N", "p"]} />
      <p>{m("persons")}</p>
    </>
  );
}

export function VanishingdotsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vanishingdots.computed.${key}`);
  return (
    <>
      <p>{c("figure")}</p>
      <p>{c("means")}</p>
      <Formula tex={String.raw`t = -T \, \ln(1 - u)`} reads="computed.lot" symbols={["t", "T", "u"]} />
      <Formula tex={String.raw`a = \frac{w}{2 \tan 7.5^\circ}`} reads="computed.seat" symbols={["a", "w"]} />
      <p>{c("picture")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VanishingdotsTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.vanishingdots.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("trace")}</p>
      <p>{s("tired")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RateChart />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("open")}</p>
      <p>
        {s("related")}{" "}
        <TextLink href={exhibitEntry("troxler").path}>{t("experiments.exhibits.troxler.title")}</TextLink>
      </p>
    </>
  );
}
