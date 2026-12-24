/**
 * The text below the still's play: `StillModel`, `StillComputed`, `StillTrick`.
 *
 * Apart from `still-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `still-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures } from "./simulate/still";
import { TrickView } from "./still-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.still.symbols.<key>`. */
const SYMBOLS = {
  P: { tex: "P", unit: "atm" },
  x: { tex: "x_1, x_2" },
  y: { tex: "y" },
  gamma: { tex: String.raw`\gamma_1, \gamma_2` },
  p: { tex: "p_1, p_2", unit: "atm" },
  T: { tex: "T", unit: "°C" },
  A: { tex: "A_{12}, A_{21}" },
  alpha: { tex: String.raw`\alpha` },
  w: { tex: "w" },
  wv: { tex: String.raw`w_\mathrm{v}` },
  wn: { tex: "w_n" },
  ABC: { tex: "A, B, C" },
  M: { tex: "M_1, M_2", unit: "g/mol" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.still.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.still.symbols.${key}`) }))}
    />
  );
}

export function StillModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.still.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`x_1\,\gamma_1\,p_1(T) + x_2\,\gamma_2\,p_2(T) = P`}
        reads="model.boil"
        symbols={["x", "gamma", "p", "T", "P"]}
      />
      <p>{m("boil_numbers")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \ln\gamma_1 = A_{12}\left(\frac{A_{21}\,x_2}{A_{12}\,x_1 + A_{21}\,x_2}\right)^{2} \\ \ln\gamma_2 = A_{21}\left(\frac{A_{12}\,x_1}{A_{12}\,x_1 + A_{21}\,x_2}\right)^{2} \end{gathered}`}
        reads="model.laar"
        symbols={["gamma", "A", "x"]}
      />
      <p>{m("laar_numbers")}</p>
      <Formula
        tex={String.raw`\alpha = \frac{\gamma_1\,p_1(T)}{\gamma_2\,p_2(T)}, \qquad \frac{w_\mathrm{v}}{1 - w_\mathrm{v}} = \alpha\,\frac{w}{1 - w}`}
        reads="model.ease"
        symbols={["alpha", "gamma", "p", "T", "wv", "w"]}
      />
      <p>{m("ease_numbers")}</p>
      <Formula tex={String.raw`w_{n+1} = w_\mathrm{v}(w_n)`} reads="model.again" symbols={["wn", "wv"]} />
      <p>{m("again_numbers")}</p>
      <p>{m("beyond")}</p>
    </>
  );
}

export function StillComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.still.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \log_{10} p = A - \frac{B}{C + T} \\ x_1 = \frac{w/M_1}{w/M_1 + (1 - w)/M_2} \end{gathered}`}
        reads="computed.alone"
        symbols={["p", "ABC", "T", "x", "w", "M"]}
      />
      <p>{c("solved")}</p>
      <p>{c("table")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StillTrick() {
  const { t } = useTranslation();
  const stop = figures({ pair: "spirit", start_pct: 50, times: 0 }).stop_pct;
  return (
    <>
      <p>{t("experiments.still.sweet.trick")}</p>
      <p>{t("experiments.still.sweet.numbers")}</p>
      {stop !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView stop={stop} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.still.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
