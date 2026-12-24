/**
 * The text below the play of the rock that seems to climb: `WaterfallModel`,
 * `WaterfallComputed`, `WaterfallTrick`.
 *
 * Apart from `waterfall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `waterfall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Look } from "./simulate/waterfall";
import { TrickView } from "./waterfall-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.waterfall.symbols.<key>`. */
const SYMBOLS = {
  a: { tex: "a" },
  m: { tex: "m" },
  t: { tex: "t", unit: "s" },
  tau: { tex: String.raw`\tau`, unit: "s" },
  T: { tex: "T", unit: "s" },
  U: { tex: "U", unit: "s" },
  adown: { tex: String.raw`a_\downarrow` },
  aup: { tex: String.raw`a_\uparrow` },
  B: { tex: "B" },
  B0: { tex: "B_0" },
  s: { tex: "s" },
  D: { tex: "D", unit: "s" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.waterfall.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.waterfall.symbols.${key}`) }))}
    />
  );
}

export function WaterfallModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.waterfall.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\tau\,\frac{\mathrm{d}a}{\mathrm{d}t} = m - a`}
        reads="model.tire"
        symbols={["a", "m", "tau", "t"]}
      />
      <Formula
        tex={String.raw`\begin{gathered} a(T) = 1 - e^{-T/\tau}, \\[0.4em] a(T + t) = a(T)\,e^{-t/\tau} \end{gathered}`}
        reads="model.look"
        symbols={["a", "T", "t", "tau"]}
      />
      <p>{m("look_numbers")}</p>
      <Formula
        tex={String.raw`B = a_\downarrow - a_\uparrow, \qquad |B| > s`}
        reads="model.balance"
        symbols={["B", "adown", "aup", "s"]}
      />
      <Formula tex={String.raw`D = \tau \ln \frac{|B_0|}{s}`} reads="model.lasts" symbols={["D", "tau", "B0", "s"]} />
      <p>{m("lasts_numbers")}</p>
      <p>{m("real")}</p>
      <p>{m("eyes")}</p>
    </>
  );
}

export function WaterfallComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.waterfall.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{aligned} B_0 = {} & \left(1 - e^{-T/\tau}\right) e^{-U/\tau} \\ & - \left(1 - e^{-U/\tau}\right) \end{aligned}`}
        reads="computed.reversal"
        symbols={["B0", "T", "U", "tau"]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The balance drawn for the page's own start, whatever the sliders say: the words name its 30 seconds. */
export function WaterfallTrick({ start }: { start: Look | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.waterfall.sweet.trick")}</p>
      <p>{t("experiments.waterfall.sweet.place")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView look={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.waterfall.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
