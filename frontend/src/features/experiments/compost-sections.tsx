/**
 * The text below the compost heap's play: `CompostModel`, `CompostComputed`, `CompostTrick`.
 *
 * Apart from `compost-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `compost-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./compost-views";
import type { Heap } from "./simulate/compost";

/** The food eaten, the microbes' temperatures and the heat they make. */
function LifeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.compost.model.${key}`);
  const s = (key: string) => t(`experiments.compost.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}B}{\mathrm{d}t} = -k\,f(T)\,B`}
        reads={m("food")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "kg" },
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "k", meaning: s("k"), unit: "1/d" },
          { tex: "f(T)", meaning: s("f") },
        ]}
      />
      <p>{m("food_numbers")}</p>
      <Equation
        tex={String.raw`f(T) = \frac{(T - T_{\max})\,(T - T_{\min})^2}{(T_{\mathrm{opt}} - T_{\min})\,\bigl[(T_{\mathrm{opt}} - T_{\min})\,(T - T_{\mathrm{opt}}) - (T_{\mathrm{opt}} - T_{\max})\,(T_{\mathrm{opt}} + T_{\min} - 2T)\bigr]}`}
        reads={m("cardinal")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: String.raw`T_{\min}, T_{\mathrm{opt}}, T_{\max}`, meaning: s("Tcard"), unit: "°C" },
        ]}
      />
      <p>{m("cardinal_numbers")}</p>
      <Equation
        tex={String.raw`P = H\,k\,f(T)\,B, \qquad H = \frac{\Delta H_c}{M}`}
        reads={m("heat")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "H", meaning: s("H"), unit: "J/kg" },
          { tex: String.raw`\Delta H_c`, meaning: s("Hc"), unit: "J/mol" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
        ]}
      />
      <p>{m("heat_numbers")}</p>
    </>
  );
}

/** The heap's loss through its dome, and the turning. */
function HeapEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.compost.model.${key}`);
  const s = (key: string) => t(`experiments.compost.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P_{\mathrm{loss}} = U\,A\,(T - T_a), \qquad A = 2\pi R^2, \qquad V = \tfrac{2}{3}\,\pi R^3`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`P_{\mathrm{loss}}`, meaning: s("L"), unit: "W" },
          { tex: "U", meaning: s("U"), unit: "W/(m²·K)" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "T_a", meaning: s("Ta"), unit: "°C" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <p>{m("loss_numbers")}</p>
      <Equation
        tex={String.raw`T' = T_a + \frac{V_c}{V}\,(T - T_a), \qquad B_c' = \frac{V_c}{V}\,(B_c + B_r)`}
        reads={m("turn")}
        symbols={[
          { tex: "T'", meaning: s("Tturn"), unit: "°C" },
          { tex: "V_c", meaning: s("Vc"), unit: "m³" },
          { tex: "B_c, B_r", meaning: s("Bcr"), unit: "kg" },
          { tex: "B_c'", meaning: s("Bturn"), unit: "kg" },
        ]}
      />
      <p>{m("turn_numbers")}</p>
    </>
  );
}

export function CompostModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.compost.model.intro")}</p>
      <LifeEquations />
      <p>{t("experiments.compost.model.heap")}</p>
      <HeapEquations />
      <p>{t("experiments.compost.model.life")}</p>
    </>
  );
}

export function CompostComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.compost.computed.${key}`);
  const s = (key: string) => t(`experiments.compost.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`C\,\frac{\mathrm{d}T}{\mathrm{d}t} = H\,k\,f(T)\,B_c - U A\,(T - T_a), \quad \frac{\mathrm{d}B_c}{\mathrm{d}t} = -k\,f(T)\,B_c, \quad \frac{\mathrm{d}B_r}{\mathrm{d}t} = -k\,f(T_a)\,B_r`}
        reads={c("equations")}
        symbols={[{ tex: "C", meaning: s("C"), unit: "J/K" }]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CompostTrick({ heap }: { heap: Heap | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.compost.sweet.trick")}</p>
      <p>{t("experiments.compost.sweet.numbers")}</p>
      {heap && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView heap={heap} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.compost.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
