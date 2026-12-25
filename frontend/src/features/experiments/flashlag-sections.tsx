/**
 * The text below the play of the flash that lags: `FlashlagModel`, `FlashlagComputed`, `FlashlagTrick`.
 *
 * Apart from `flashlag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `flashlag-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./flashlag-views";
import type { Pass } from "./simulate/flashlag";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.flashlag.symbols.<key>`. */
const SYMBOLS = {
  w: { tex: "w", unit: "ms" },
  t: { tex: "t", unit: "ms" },
  tc: { tex: String.raw`t_\mathrm{c}`, unit: "ms" },
  T: { tex: "T", unit: "ms" },
  F: { tex: "F", unit: "ms" },
  S: { tex: "S", unit: "ms" },
  A: { tex: "A", unit: "ms" },
  P: { tex: "P" },
  Phi: { tex: String.raw`\Phi` },
  s: { tex: "s", unit: "ms" },
  sigma: { tex: String.raw`\sigma`, unit: "ms" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.flashlag.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.flashlag.symbols.${key}`) }))}
    />
  );
}

export function FlashlagModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flashlag.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{aligned} w(t) &= t & (t \le t_\mathrm{c}) \\ w(t) &= t_\mathrm{c} & (t > t_\mathrm{c}) \\ w(t) &= 2\,t_\mathrm{c} - t & (t > t_\mathrm{c}) \end{aligned}`}
        reads="model.way"
        symbols={["w", "t", "tc"]}
      />
      <Formula tex="F = T" reads="model.foreseen" symbols={["F", "T"]} />
      <Formula tex="S = w(T)" reads="model.sooner" symbols={["S", "w", "T"]} />
      <Formula
        tex={String.raw`A = \frac{1}{2T} \int_0^{2T} w(t)\,\mathrm{d}t`}
        reads="model.averaged"
        symbols={["A", "w", "T", "t"]}
      />
      <p>{m("measured")}</p>
      <p>{m("size")}</p>
      <p>{m("open")}</p>
    </>
  );
}

export function FlashlagComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.flashlag.computed.${key}`);
  return (
    <>
      <p>{c("stairs")}</p>
      <Formula
        tex={String.raw`P = \Phi\!\left(\frac{A - s}{\sigma}\right)`}
        reads="computed.chance"
        symbols={["P", "Phi", "A", "s", "sigma"]}
      />
      <p>{c("run")}</p>
      <p>{c("screen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlashlagTrick({ start }: { start: Pass | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.flashlag.sweet.after")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.flashlag.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.flashlag.sweet.now")}</p>
      <p>
        {t("experiments.flashlag.sweet.phi")}{" "}
        <TextLink href={exhibitEntry("phi").path}>{t("experiments.exhibits.phi.title")}</TextLink>
      </p>
    </>
  );
}
