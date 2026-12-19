/**
 * The text below when does the spark jump?'s play: `SparkModel`, `SparkComputed`, `SparkTrick`.
 *
 * Apart from `spark-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the pump, `spark-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./spark-views";
import type { Tube } from "./simulate/spark";

/** Townsend's coefficient and the discharge that keeps itself going. */
function AvalancheEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spark.model.${key}`);
  const s = (key: string) => t(`experiments.spark.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\alpha = A\,p\,e^{-B\,p/E}, \qquad E = \frac{V}{d}`}
        reads={m("townsend")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/m" },
          { tex: "A", meaning: s("A"), unit: "1/(Pa·m)" },
          { tex: "B", meaning: s("B"), unit: "V/(Pa·m)" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "E", meaning: s("E"), unit: "V/m" },
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\alpha\,d = \ln\!\left(1 + \frac{1}{\gamma}\right)`}
        reads={m("condition")}
        symbols={[{ tex: String.raw`\gamma`, meaning: s("gamma") }]}
      />
      <p>{m("condition_numbers")}</p>
    </>
  );
}

/** Paschen's law, its minimum and its wall. */
function LawEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spark.model.${key}`);
  const s = (key: string) => t(`experiments.spark.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`V_b = \frac{B\,p\,d}{\ln(A\,p\,d) - \ln\!\left(\ln\!\left(1 + \frac{1}{\gamma}\right)\right)}`}
        reads={m("law")}
        symbols={[{ tex: "V_b", meaning: s("Vb"), unit: "V" }]}
      />
      <p>{m("law_numbers")}</p>
      <Equation
        tex={String.raw`(p\,d)_{\min} = \frac{e\,\ln(1 + 1/\gamma)}{A}, \qquad V_{\min} = B\,(p\,d)_{\min}`}
        reads={m("least")}
        symbols={[
          { tex: String.raw`(p\,d)_{\min}`, meaning: s("pd_min"), unit: "Pa·m" },
          { tex: String.raw`V_{\min}`, meaning: s("Vmin"), unit: "V" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("least_numbers")}</p>
      <Equation
        tex={String.raw`A\,(p\,d)_{w} = \ln\!\left(1 + \frac{1}{\gamma}\right)`}
        reads={m("wall")}
        symbols={[{ tex: String.raw`(p\,d)_{w}`, meaning: s("pd_wall"), unit: "Pa·m" }]}
      />
      <p>{m("wall_numbers")}</p>
    </>
  );
}

export function SparkModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spark.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <AvalancheEquations />
      <LawEquations />
      <p>{m("gases")}</p>
      <p>{m("paschen")}</p>
    </>
  );
}

export function SparkComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.spark.computed.${key}`);
  const s = (key: string) => t(`experiments.spark.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}p}{\mathrm{d}t} = -\frac{S}{V_r}\,p \ \Rightarrow\ p = p_0\,e^{-t\,S/V_r}`}
        reads={c("pump")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "m³/s" },
          { tex: "V_r", meaning: s("Vr"), unit: "m³" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("pump_numbers")}</p>
      <p>{c("window")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SparkTrick({ tube }: { tube: Tube | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.spark.sweet.trick")}</p>
      <p>{t("experiments.spark.sweet.numbers")}</p>
      {tube && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView tube={tube} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.spark.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
