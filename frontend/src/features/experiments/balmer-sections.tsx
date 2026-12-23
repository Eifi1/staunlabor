/**
 * The text below the play of the page `balmer`: `BalmerModel`, `BalmerComputed`, `BalmerTrick`.
 *
 * Apart from `balmer-page.tsx` from the first line (the size limits): the page holds the
 * state and the play, `balmer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./balmer-views";

/** Balmer's rule for the four lines, and the steps behind it. */
function StepEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.balmer.model.${key}`);
  const s = (key: string) => t(`experiments.balmer.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\lambda = B\,\frac{m^2}{m^2 - 4}, \qquad m = 3, 4, 5, 6, \dots`}
        reads={m("balmer")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: "B", meaning: s("B"), unit: "nm" },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("balmer_numbers")}</p>
      <p>{m("steps_intro")}</p>
      <Equation
        tex={String.raw`E_n = -\frac{h\,c\,R_\text{H}}{n^2}, \qquad \frac{h\,c}{\lambda_0} = E_m - E_n`}
        reads={m("steps")}
        symbols={[
          { tex: "E_n, E_m", meaning: s("E"), unit: "eV" },
          { tex: "n, m", meaning: s("nm") },
          { tex: "h", meaning: s("h"), unit: "eV·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`R_\text{H}`, meaning: s("RH"), unit: "1/m" },
          { tex: String.raw`\lambda_0`, meaning: s("lambda0"), unit: "m" },
        ]}
      />
      <p>{m("steps_numbers")}</p>
    </>
  );
}

/** The two small corrections: the nucleus that moves along, and the air. */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.balmer.model.${key}`);
  const s = (key: string) => t(`experiments.balmer.symbols.${key}`);
  return (
    <>
      <p>{m("air_intro")}</p>
      <Equation
        tex={String.raw`R_\text{H} = \frac{R_\infty}{1 + m_\text{e}/m_\text{p}}, \qquad \lambda = \frac{\lambda_0}{n_\text{L}}`}
        reads={m("air")}
        symbols={[
          { tex: String.raw`R_\infty`, meaning: s("Rinf"), unit: "1/m" },
          { tex: String.raw`m_\text{e}, m_\text{p}`, meaning: s("mep"), unit: "kg" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: String.raw`\lambda_0`, meaning: s("lambda0"), unit: "nm" },
          { tex: String.raw`n_\text{L}`, meaning: s("nL") },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <p>{m("others")}</p>
    </>
  );
}

export function BalmerModel() {
  return (
    <>
      <StepEquations />
      <AirEquations />
    </>
  );
}

export function BalmerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.balmer.computed.${key}`);
  const s = (key: string) => t(`experiments.balmer.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\left|\lambda_1 - \lambda_2\right| < \Delta`}
        reads={c("compare")}
        symbols={[
          { tex: String.raw`\lambda_1`, meaning: s("lambda1"), unit: "nm" },
          { tex: String.raw`\lambda_2`, meaning: s("lambda2"), unit: "nm" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "nm" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BalmerTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.balmer.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("sun")}</p>
      <p>{w("careful")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.balmer.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
