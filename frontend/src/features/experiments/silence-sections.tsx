/**
 * The text below the play of silence from two sounds: `SilenceModel`, `SilenceComputed`,
 * `SilenceTrick`.
 *
 * Apart from `silence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `silence-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./silence-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.silence.symbols.<key>`. */
const SYMBOLS = {
  pear: { tex: String.raw`p_\mathrm{ear}` },
  p: { tex: "p" },
  t: { tex: "t", unit: "s" },
  g: { tex: "g" },
  tau: { tex: String.raw`\tau`, unit: "s" },
  r: { tex: "r" },
  f: { tex: "f", unit: "Hz" },
  L: { tex: "L", unit: "dB" },
  f10: { tex: "f_{10}", unit: "Hz" },
  f0: { tex: "f_0", unit: "Hz" },
  eps: { tex: String.raw`\varepsilon` },
  k: { tex: "k", unit: "1/m" },
  Delta: { tex: String.raw`\Delta`, unit: "m" },
  phi: { tex: String.raw`\varphi`, unit: "rad" },
  lambda: { tex: String.raw`\lambda`, unit: "m" },
  rho: { tex: String.raw`\rho` },
  q: { tex: "q" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.silence.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.silence.symbols.${key}`) }))}
    />
  );
}

/** A steady tone: the sum, what is left of it, in decibels, and up to which pitch. */
function ToneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.silence.model.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`p_\mathrm{ear}(t) = p(t) - g\,p(t - \tau)`}
        reads="model.sum"
        symbols={["pear", "p", "t", "g", "tau"]}
      />
      <Formula
        tex={String.raw`\begin{gathered} r = \sqrt{(1 - g)^2 + 2g\,(1 - \cos 2\pi f \tau)} \\ g = 1: \quad r = 2\,|\sin \pi f \tau| \end{gathered}`}
        reads="model.left"
        symbols={["r", "g", "f", "tau"]}
      />
      <Formula tex={String.raw`L = 20 \log_{10} r`} reads="model.level" symbols={["L", "r"]} />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`f_{10} = \frac{0.0505}{\tau}, \qquad f_0 = \frac{1}{6\,\tau}`}
        reads="model.limits"
        symbols={["f10", "f0", "tau"]}
      />
      <p>{m("limits_numbers")}</p>
    </>
  );
}

export function SilenceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.silence.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <ToneEquations />
      <p>{m("knock_intro")}</p>
      <Formula tex={String.raw`p(t) = e^{-2 (f t)^2} \cos 2\pi f t`} reads="model.knock" symbols={["p", "f", "t"]} />
      <p>{m("knock_numbers")}</p>
      <p>{m("room_intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \varepsilon = 2\left(1 - \frac{\sin k\Delta}{k\Delta}\,\cos(k\Delta \cos\varphi)\right) \\ k = \frac{2\pi}{\lambda} \end{gathered}`}
        reads="model.room"
        symbols={["eps", "k", "Delta", "phi", "lambda"]}
      />
      <p>{m("room_numbers")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function SilenceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.silence.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} r^2 = (1 - g)^2 + 2g\,(1 - \rho) \\ \rho = e^{-(f\tau)^2}\,\frac{\cos 2\pi f\tau + q}{1 + q}, \quad q = e^{-\pi^2} \end{gathered}`}
        reads="computed.energy"
        symbols={["r", "g", "rho", "f", "tau", "q"]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SilenceTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.silence.sweet.trick")}</p>
      <p>{t("experiments.silence.sweet.space")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.silence.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
