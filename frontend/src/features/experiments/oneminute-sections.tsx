/**
 * The text below the play of "How long is a minute?": `OneminuteModel`, `OneminuteComputed`, `OneminuteTrick`.
 *
 * Apart from `oneminute-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * model's card, `oneminute-run.tsx` the visitor's runs, `oneminute-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PaceView } from "./oneminute-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.oneminute.symbols.<key>`. */
const SYMBOLS = {
  t: { tex: "t", unit: "s" },
  T: { tex: "T", unit: "s" },
  g: { tex: "g", unit: "s" },
  sigma: { tex: String.raw`\sigma`, unit: "s" },
  w: { tex: "w" },
  n: { tex: "n" },
  P: { tex: "P" },
  Phi: { tex: String.raw`\Phi` },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.oneminute.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.oneminute.symbols.${key}`) }))}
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

export function OneminuteModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oneminute.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`t = \frac{60\ \text{s}}{g}\,T`} reads="model.pace" symbols={["t", "T", "g"]} />
      <p>{m("study")}</p>
      <Formula tex={String.raw`\sigma = w\,t`} reads="model.scalar" symbols={["sigma", "w", "t"]} />
      <Formula
        tex={String.raw`\sigma = \frac{w\,t}{\sqrt{n}}`}
        reads="model.counted"
        symbols={["sigma", "w", "t", "n"]}
      />
      <p>{m("counting")}</p>
      <p>{m("afterwards")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function OneminuteComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oneminute.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Formula
        tex={String.raw`\begin{aligned} P ={}& \Phi\!\left(\frac{1.1\,T - t}{\sigma}\right) \\ &- \Phi\!\left(\frac{0.9\,T - t}{\sigma}\right) \end{aligned}`}
        reads="computed.near"
        symbols={["P", "Phi", "T", "t", "sigma"]}
      />
      <p>{c("yours")}</p>
      <p>{c("step")}</p>
    </>
  );
}

export function OneminuteTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.oneminute.sweet.${key}`);
  return (
    <>
      <p>{s("drags")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PaceView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.oneminute.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("flies")}</p>
      <p>{s("sure")}</p>
      <Linked text={s("tapping")} exhibit="tapping" />
      <Linked text={s("weber")} exhibit="weber" />
    </>
  );
}
