/**
 * The text below feeling a current's play: `FeelModel`, `FeelComputed`, `FeelTrick`.
 *
 * Apart from `feel-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `feel-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./feel-views";

/** The words of the symbols the equations share. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.feel.symbols.${key}`);
}

/** Ohm's law over two fingertips, and the band it gives. */
function OhmEquation() {
  const { t } = useTranslation();
  const s = useSymbols();
  return (
    <Equation
      tex={String.raw`R = R_i + 2\,R_H, \qquad I = \frac{U}{R}, \qquad \frac{U}{R_i + 2R_{H,\max}} \le I \le \frac{U}{R_i + 2R_{H,\min}}`}
      reads={t("experiments.feel.model.ohm")}
      symbols={[
        { tex: "R", meaning: s("R"), unit: "Ω" },
        { tex: "R_i", meaning: s("Ri"), unit: "Ω" },
        { tex: "R_H", meaning: s("RH"), unit: "Ω" },
        { tex: String.raw`R_{H,\min}, R_{H,\max}`, meaning: s("RHrange"), unit: "Ω" },
        { tex: "I", meaning: s("I"), unit: "A" },
        { tex: "U", meaning: s("U"), unit: "V" },
      ]}
    />
  );
}

/** The thresholds: the groups pooled, and where a group's first and last feel it. */
function ThresholdEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.feel.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("thresholds")}</p>
      <Equation
        tex={String.raw`\bar I = \frac{n_F\,\bar I_F + n_M\,\bar I_M}{n_F + n_M} = \frac{28 \cdot 0.27 + 42 \cdot 0.40}{70}\ \text{mA} = 0.348\ \text{mA}`}
        reads={m("pooled")}
        symbols={[
          { tex: String.raw`\bar I`, meaning: s("Ibar"), unit: "mA" },
          { tex: String.raw`n_F, n_M`, meaning: s("n") },
          { tex: String.raw`\bar I_F, \bar I_M`, meaning: s("Igroups"), unit: "mA" },
        ]}
      />
      <p>{m("dc")}</p>
      <Equation
        tex={String.raw`U_{\min} = I_{s,\min}\,(R_i + 2R_{H,\min}), \qquad U_{\max} = I_{s,\max}\,(R_i + 2R_{H,\max})`}
        reads={m("volts")}
        symbols={[
          { tex: String.raw`U_{\min}`, meaning: s("Umin"), unit: "V" },
          { tex: String.raw`U_{\max}`, meaning: s("Umax"), unit: "V" },
          { tex: String.raw`I_{s,\min}, I_{s,\max}`, meaning: s("Is"), unit: "A" },
        ]}
      />
      <p>{m("volts_numbers")}</p>
    </>
  );
}

export function FeelModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.feel.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <OhmEquation />
      <p>{m("numbers")}</p>
      <ThresholdEquations />
      <p>{m("skin")}</p>
      <p>{m("contact")}</p>
      <p>{m("women")}</p>
      <p>{m("iec")}</p>
    </>
  );
}

export function FeelComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.feel.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{U}{R_i + 2R_{H,\min}} \ge I_{s,\min} \iff U \ge U_{\min}, \qquad \frac{U}{R_i + 2R_{H,\max}} \ge I_{s,\max} \iff U \ge U_{\max}`}
        reads={c("state")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`U_{\min}, U_{\max}`, meaning: s("Urange"), unit: "V" },
          { tex: String.raw`I_{s,\min}, I_{s,\max}`, meaning: s("Is"), unit: "A" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FeelTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.feel.sweet.trick")}</p>
      <p>{t("experiments.feel.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.feel.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
