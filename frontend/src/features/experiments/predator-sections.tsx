/**
 * The text below the lynx and the hare's play: `PredatorModel`,
 * `PredatorComputed`, `PredatorTrick`.
 *
 * Apart from `predator-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `predator-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./predator-views";
import type { Woods } from "./simulate/predator";

/** The units the legends share, in the reader's words. */
function useUnits() {
  const { t } = useTranslation();
  const u = (key: string) => t(`experiments.predator.units.${key}`);
  return { k: u("k"), rate: u("per_year"), perK: u("per_k"), year: u("years"), kYear: u("k_year") };
}

/** The model, its balance and what stays on a path. */
function CycleEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.predator.model.${key}`);
  const s = (key: string) => t(`experiments.predator.symbols.${key}`);
  const u = useUnits();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}x}{\mathrm{d}t} = \alpha x - \beta x y, \qquad \frac{\mathrm{d}y}{\mathrm{d}t} = \delta x y - \gamma y`}
        reads={m("system")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: u.k },
          { tex: "y", meaning: s("y"), unit: u.k },
          { tex: "t", meaning: s("t"), unit: u.year },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: u.rate },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: u.perK },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: u.rate },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: u.perK },
        ]}
      />
      <p>{m("system_numbers")}</p>
      <Equation
        tex={String.raw`x^* = \frac{\gamma}{\delta}, \qquad y^* = \frac{\alpha}{\beta}`}
        reads={m("balance")}
        symbols={[
          { tex: "x^*", meaning: s("xstar"), unit: u.k },
          { tex: "y^*", meaning: s("ystar"), unit: u.k },
        ]}
      />
      <p>{m("balance_numbers")}</p>
      <Equation
        tex={String.raw`V(x, y) = \delta x - \gamma \ln x + \beta y - \alpha \ln y = V(x_0, y_0)`}
        reads={m("conserved")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "x_0, y_0", meaning: s("x0y0"), unit: u.k },
        ]}
      />
      <p>{m("conserved_numbers")}</p>
    </>
  );
}

/** Near the balance: the eigenvalues, the period, the quarter; the means over a cycle. */
function NearEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.predator.model.${key}`);
  const s = (key: string) => t(`experiments.predator.symbols.${key}`);
  const u = useUnits();
  return (
    <>
      <Equation
        tex={String.raw`J(x^*, y^*) = \begin{pmatrix} 0 & -\beta x^* \\ \delta y^* & 0 \end{pmatrix}, \quad \lambda_{1,2} = \pm\,i\sqrt{\alpha\gamma}, \quad T_0 = \frac{2\pi}{\sqrt{\alpha\gamma}}`}
        reads={m("linear")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: u.rate },
          { tex: String.raw`\lambda_{1,2}`, meaning: s("lambda"), unit: u.rate },
          { tex: "T_0", meaning: s("T0"), unit: u.year },
        ]}
      />
      <p>{m("linear_numbers")}</p>
      <Equation
        tex={String.raw`x - x^* \approx A\cos\omega t, \qquad y - y^* \approx A\,\frac{\delta}{\beta}\sqrt{\frac{\alpha}{\gamma}}\,\sin\omega t, \qquad \omega = \sqrt{\alpha\gamma}`}
        reads={m("quarter")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: u.k },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: u.rate },
        ]}
      />
      <p>{m("quarter_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1}{T}\int_0^T x\,\mathrm{d}t = \frac{\gamma}{\delta}, \qquad \frac{1}{T}\int_0^T y\,\mathrm{d}t = \frac{\alpha}{\beta}`}
        reads={m("means")}
        symbols={[{ tex: "T", meaning: s("T"), unit: u.year }]}
      />
      <p>{m("means_numbers")}</p>
    </>
  );
}

/** Food for the hares, and the pelts. */
function WorldEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.predator.model.${key}`);
  const s = (key: string) => t(`experiments.predator.symbols.${key}`);
  const u = useUnits();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}x}{\mathrm{d}t} = \alpha x \Bigl(1 - \frac{x}{K}\Bigr) - \beta x y, \qquad y^* = \frac{\alpha}{\beta}\Bigl(1 - \frac{\gamma}{\delta K}\Bigr)`}
        reads={m("food")}
        symbols={[{ tex: "K", meaning: s("K"), unit: u.k }]}
      />
      <p>{m("food_numbers")}</p>
      <Equation
        tex={String.raw`E = \sum_{j=1}^{21} \bigl(x(t_j) - H_j\bigr)^2 + \bigl(y(t_j) - L_j\bigr)^2`}
        reads={m("pelts")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: "H_j, L_j", meaning: s("HL"), unit: u.k },
          { tex: "t_j", meaning: s("tj"), unit: u.year },
        ]}
      />
      <p>{m("pelts_numbers")}</p>
    </>
  );
}

export function PredatorModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.predator.model.intro")}</p>
      <CycleEquations />
      <NearEquations />
      <WorldEquations />
    </>
  );
}

export function PredatorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.predator.computed.${key}`);
  const s = (key: string) => t(`experiments.predator.symbols.${key}`);
  const u = useUnits();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`z_{n+1} = z_n + \frac{h}{6}\,(k_1 + 2k_2 + 2k_3 + k_4), \qquad z = (x, y), \quad h = \frac{1}{200}`}
        reads={c("step")}
        symbols={[
          { tex: "z_n", meaning: s("z"), unit: u.k },
          { tex: "h", meaning: s("h"), unit: u.year },
          { tex: String.raw`k_1 \ldots k_4`, meaning: s("k"), unit: u.kYear },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PredatorTrick({ woods }: { woods: Woods | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.predator.sweet.trick")}</p>
      <p>{t("experiments.predator.sweet.numbers")}</p>
      {woods && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView woods={woods} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.predator.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
