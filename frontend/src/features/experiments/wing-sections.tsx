/**
 * The text below the wing's play: `WingModel`, `WingComputed`, `WingTrick`.
 *
 * Apart from `wing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `wing-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./wing-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.wing.symbols.<key>`. */
const SYMBOLS = {
  z: { tex: "z", unit: "m" },
  zeta: { tex: String.raw`\zeta`, unit: "m" },
  Gamma: { tex: String.raw`\Gamma`, unit: "m²/s" },
  V: { tex: "V", unit: "m/s" },
  R: { tex: "R", unit: "m" },
  alpha: { tex: String.raw`\alpha`, unit: "rad" },
  beta: { tex: String.raw`\beta`, unit: "rad" },
  L: { tex: "L", unit: "N/m" },
  rho: { tex: String.raw`\rho`, unit: "kg/m³" },
  cl: { tex: "c_l" },
  c: { tex: "c", unit: "m" },
  cs: { tex: "c_s" },
  so: { tex: "s_o", unit: "m" },
  su: { tex: "s_u", unit: "m" },
  dt: { tex: String.raw`\Delta t`, unit: "s" },
  t: { tex: "t", unit: "s" },
  W: { tex: "W", unit: "m/s" },
  mu: { tex: String.raw`\mu`, unit: "m" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.wing.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.wing.symbols.${key}`) }))}
    />
  );
}

export function WingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.wing.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`z = \zeta + \frac{1}{\zeta}`} reads="model.map" symbols={["z", "zeta"]} />
      <p>{m("edge")}</p>
      <Formula
        tex={String.raw`\Gamma = 4\pi\,V R\,\sin(\alpha + \beta)`}
        reads="model.kutta"
        symbols={["Gamma", "V", "R", "alpha", "beta"]}
      />
      <Formula
        tex={String.raw`L = \rho\,V\,\Gamma, \qquad c_l = \frac{2\,\Gamma}{V c}`}
        reads="model.lift"
        symbols={["L", "rho", "V", "Gamma", "cl", "c"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("down")}</p>
      <Formula
        tex={String.raw`c_s = \left(\frac{s_o}{s_u}\right)^{2} - 1`}
        reads="model.story"
        symbols={["cs", "so", "su"]}
      />
      <Formula
        tex={String.raw`V\,\Delta t \approx \frac{\Gamma}{V} = \frac{c_l}{2}\,c`}
        reads="model.lead"
        symbols={["V", "dt", "Gamma", "cl", "c"]}
      />
      <p>{m("planes")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function WingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wing.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}\zeta}{\mathrm{d}t} = \frac{\overline{W}}{\left|\mathrm{d}z/\mathrm{d}\zeta\right|^2} \\ W = V e^{-i\alpha} + \frac{i\,\Gamma}{2\pi(\zeta - \mu)} - \frac{V R^2 e^{i\alpha}}{(\zeta - \mu)^2} \end{gathered}`}
        reads="computed.dust"
        symbols={["zeta", "t", "W", "z", "V", "alpha", "Gamma", "mu", "R"]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WingTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.wing.sweet.trick")}</p>
      <p>{t("experiments.wing.sweet.cause")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.wing.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
