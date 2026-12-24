/**
 * The text below the black pen's play: `ChromatographyModel`,
 * `ChromatographyComputed`, `ChromatographyTrick`.
 *
 * Apart from `chromatography-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `chromatography-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./chromatography-views";
import type { Strip } from "./simulate/chromatography";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.chromatography.symbols.<key>`. */
const SYMBOLS = {
  h: { tex: "h", unit: "mm" },
  t: { tex: "t", unit: "min" },
  Rf: { tex: "R_f" },
  k: { tex: "k" },
  x: { tex: "x", unit: "mm" },
  l: { tex: String.raw`\ell`, unit: "mm" },
  w: { tex: "w", unit: "mm" },
  s: { tex: "s", unit: "mm" },
  delta: { tex: String.raw`\delta`, unit: "mm" },
  Rs: { tex: "R_s" },
  xs: { tex: "x_1, x_2", unit: "mm" },
  ws: { tex: "w_1, w_2", unit: "mm" },
  y: { tex: "y", unit: "mm" },
  y0: { tex: "y_0", unit: "mm" },
  n: { tex: "n" },
  z: { tex: "z_i" },
  q: { tex: "q" },
  u: { tex: "u" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.chromatography.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.chromatography.symbols.${key}`) }))}
    />
  );
}

export function ChromatographyModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chromatography.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`h = 130\,\mathrm{mm}\,\sqrt{\frac{t}{30\,\mathrm{min}}}`}
        reads="model.front"
        symbols={["h", "t"]}
      />
      <p>{m("front_numbers")}</p>
      <Formula
        tex={String.raw`R_f = \frac{1}{1 + k}, \qquad x = R_f\,\ell`}
        reads="model.rf"
        symbols={["Rf", "k", "x", "l"]}
      />
      <p>{m("rf_numbers")}</p>
      <p>{m("walk")}</p>
      <Formula
        tex={String.raw`w = 4\,\sqrt{\left(\frac{s}{4}\right)^2 + \delta\,\ell\,R_f\,(1 - R_f)}`}
        reads="model.width"
        symbols={["w", "s", "delta", "l", "Rf"]}
      />
      <p>{m("width_numbers")}</p>
      <Formula
        tex={String.raw`R_s = \frac{2\,(x_1 - x_2)}{w_1 + w_2}`}
        reads="model.resolution"
        symbols={["Rs", "xs", "ws"]}
      />
      <p>{m("resolution_numbers")}</p>
    </>
  );
}

export function ChromatographyComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chromatography.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`y = y_0 + \delta\sum_{i=1}^{n} z_i, \qquad n = \left\lfloor \frac{\ell}{\delta} \right\rfloor`}
        reads="computed.lot"
        symbols={["y", "y0", "delta", "n", "z", "l"]}
      />
      <Formula
        tex={String.raw`q = \frac{1}{\sqrt{2\pi}} \int_{2R_s}^{\infty} e^{-u^2/2}\,\mathrm{d}u`}
        reads="computed.tail"
        symbols={["q", "Rs", "u"]}
      />
      <p>{c("cling")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChromatographyTrick({ strip }: { strip: Strip | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.chromatography.sweet.trick")}</p>
      <p>{t("experiments.chromatography.sweet.numbers")}</p>
      {strip && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView strip={strip} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.chromatography.chart.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.chromatography.sweet.hold")}</p>
      <p>{t("experiments.chromatography.sweet.black")}</p>
    </>
  );
}
