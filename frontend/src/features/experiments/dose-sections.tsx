/**
 * The text below the coffee's play: `DoseModel`, `DoseComputed`, `DoseTrick`.
 *
 * Apart from `dose-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `dose-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./dose-views";
import type { Day } from "./simulate/dose";

/** The two equations of the model and the curve they give. */
function PathEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dose.model.${key}`);
  const s = (key: string) => t(`experiments.dose.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}A}{\mathrm{d}t} = -k_a\,A, \qquad \frac{\mathrm{d}c}{\mathrm{d}t} = \frac{k_a\,A}{V} - k_e\,c`}
        reads={m("system")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "mg" },
          { tex: "c", meaning: s("c"), unit: "mg/L" },
          { tex: "k_a", meaning: s("ka"), unit: "1/h" },
          { tex: "k_e", meaning: s("ke"), unit: "1/h" },
          { tex: "V", meaning: s("V"), unit: "L" },
          { tex: "t", meaning: s("t"), unit: "h" },
        ]}
      />
      <p>{m("rates")}</p>
      <Equation
        tex={String.raw`k_e = \frac{\ln 2}{t_{1/2}}, \qquad V = m \cdot 0.671\ \frac{\text{L}}{\text{kg}}`}
        reads={m("numbers")}
        symbols={[
          { tex: "t_{1/2}", meaning: s("thalf"), unit: "h" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("numbers_said")}</p>
      <Equation
        tex={String.raw`c(t) = \frac{F\,D}{V}\,\frac{k_a}{k_a - k_e}\left(e^{-k_e\,t} - e^{-k_a\,t}\right)`}
        reads={m("curve")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "D", meaning: s("D"), unit: "mg" },
        ]}
      />
      <p>{m("curve_numbers")}</p>
    </>
  );
}

/** The peak, and what several cups add up to. */
function PeakEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dose.model.${key}`);
  const s = (key: string) => t(`experiments.dose.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t_{\max} = \frac{\ln(k_a/k_e)}{k_a - k_e}, \qquad c_{\max} = \frac{F\,D}{V}\,e^{-k_e\,t_{\max}}`}
        reads={m("peak")}
        symbols={[
          { tex: String.raw`t_{\max}`, meaning: s("tmax"), unit: "h" },
          { tex: String.raw`c_{\max}`, meaning: s("cmax"), unit: "mg/L" },
        ]}
      />
      <p>{m("peak_numbers")}</p>
      <Equation
        tex={String.raw`c(t) = \sum_i c_1(t - t_i), \qquad c_\infty(t) = \sum_{k \ge 0} c(t + 24\,\text{h}\cdot k)`}
        reads={m("sum")}
        symbols={[
          { tex: "c_1", meaning: s("c1"), unit: "mg/L" },
          { tex: "t_i", meaning: s("ti"), unit: "h" },
          { tex: String.raw`c_\infty`, meaning: s("cinf"), unit: "mg/L" },
        ]}
      />
      <p>{m("sum_numbers")}</p>
    </>
  );
}

export function DoseModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.dose.model.intro")}</p>
      <PathEquations />
      <PeakEquations />
      <p>{t("experiments.dose.model.sleep")}</p>
    </>
  );
}

export function DoseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dose.computed.${key}`);
  const s = (key: string) => t(`experiments.dose.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m(t) = F\,D\left(\frac{k_a}{k_a - k_e}e^{-k_e\,t} - \frac{k_e}{k_a - k_e}e^{-k_a\,t}\right), \qquad \sum_{k \ge 0} q^k = \frac{1}{1 - q}`}
        reads={c("body")}
        symbols={[
          { tex: "m(t)", meaning: s("mt"), unit: "mg" },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DoseTrick({ d }: { d: Day | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.dose.sweet.trick")}</p>
      <p>{t("experiments.dose.sweet.numbers")}</p>
      {d && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView d={d} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.dose.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
