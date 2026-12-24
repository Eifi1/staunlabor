/**
 * The text below the heat pump's play: `HeatpumpModel`, `HeatpumpComputed`, `HeatpumpTrick`.
 *
 * The page (`heatpump-page.tsx`) holds the state and the play,
 * `heatpump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./heatpump-views";
import type { Machine } from "./simulate/heatpump";

/** The words of a group of keys, and of the symbols. */
function useWords(group: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.heatpump.${group}.${key}`),
    s: (key: string) => t(`experiments.heatpump.symbols.${key}`),
  };
}

/** The balance, Carnot's limit and the share of it a machine reaches. */
function ReachEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`Q_w = Q_c + W, \qquad \varepsilon = \frac{Q_w}{W}`}
        reads={m("balance")}
        symbols={[
          { tex: "Q_w", meaning: s("Qw"), unit: "kWh" },
          { tex: "Q_c", meaning: s("Qc"), unit: "kWh" },
          { tex: "W", meaning: s("W"), unit: "kWh" },
          { tex: String.raw`\varepsilon`, meaning: s("cop") },
        ]}
      />
      <p>{m("limit_intro")}</p>
      <Equation
        tex={String.raw`\frac{Q_w}{T_w} \ge \frac{Q_c}{T_c} \ \Rightarrow\ \varepsilon \le \varepsilon_{\max} = \frac{T_w}{T_w - T_c}`}
        reads={m("limit")}
        symbols={[
          { tex: "T_w", meaning: s("Tw"), unit: "K" },
          { tex: "T_c", meaning: s("Tc"), unit: "K" },
          { tex: String.raw`\varepsilon_{\max}`, meaning: s("max") },
        ]}
      />
      <p>{m("limit_numbers")}</p>
      <Equation
        tex={String.raw`\varepsilon = g\,\frac{T_w}{T_w - T_c}, \qquad g = 0.38`}
        reads={m("share")}
        symbols={[{ tex: "g", meaning: s("g") }]}
      />
      <p>{m("share_numbers")}</p>
    </>
  );
}

export function HeatpumpModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ReachEquations />
      <p>{m("refrigerant")}</p>
      <p>{m("refrigerant_numbers")}</p>
      <p>{m("fridge_intro")}</p>
      <Equation
        tex={String.raw`Q_w - Q_c = W`}
        reads={m("fridge")}
        symbols={[
          { tex: "Q_w", meaning: s("Qw_fridge"), unit: "kWh" },
          { tex: "Q_c", meaning: s("Qc_fridge"), unit: "kWh" },
          { tex: "W", meaning: s("W"), unit: "kWh" },
        ]}
      />
    </>
  );
}

export function HeatpumpComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`W = \frac{Q_w}{\varepsilon} = \frac{Q_w\,(T_w - T_c)}{g\,T_w}`}
        reads={m("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "kWh" },
          { tex: "Q_w", meaning: s("Qw"), unit: "kWh" },
          { tex: String.raw`\varepsilon`, meaning: s("cop") },
          { tex: "T_w", meaning: s("Tw"), unit: "K" },
          { tex: "T_c", meaning: s("Tc"), unit: "K" },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`p_s(T) = p_1\left(\frac{p_2}{p_1}\right)^{\frac{1/T_1 - 1/T}{1/T_1 - 1/T_2}}`}
        reads={m("pressure")}
        symbols={[
          { tex: "p_s", meaning: s("ps"), unit: "bar" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_1, T_2", meaning: s("T12"), unit: "K" },
          { tex: "p_1, p_2", meaning: s("p12"), unit: "bar" },
        ]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function HeatpumpTrick({ machine }: { machine: Machine | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.heatpump.sweet.trick")}</p>
      <p>{t("experiments.heatpump.sweet.numbers")}</p>
      {machine && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView machine={machine} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.heatpump.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.heatpump.sweet.kitchen")}</p>
    </>
  );
}
