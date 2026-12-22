/**
 * The text below the sleeper's play: `SleepModel`, `SleepComputed`, `SleepTrick`.
 *
 * Apart from `sleep-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sleep-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Sleeper } from "./simulate/sleep";
import { LengthView } from "./sleep-views";

/** The pressure: up while awake, down in sleep. */
function PressureEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sleep.model.${key}`);
  const s = (key: string) => t(`experiments.sleep.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S(t) = 1 - (1 - S_0)\,e^{-t/\tau_w}`}
        reads={m("awake")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "S_0", meaning: s("S0") },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: String.raw`\tau_w`, meaning: s("tauw"), unit: "h" },
        ]}
      />
      <Equation
        tex={String.raw`S(t) = S_0\,e^{-t/\tau_s}`}
        reads={m("asleep")}
        symbols={[{ tex: String.raw`\tau_s`, meaning: s("taus"), unit: "h" }]}
      />
      <p>{m("pressure_numbers")}</p>
    </>
  );
}

/** The inner clock, the thresholds it moves, and the distance to the upper one. */
function ClockEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sleep.model.${key}`);
  const s = (key: string) => t(`experiments.sleep.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C(t) = \sum_{k=1}^{5} a_k \sin\frac{2\pi k\,(t - t_0)}{24\,\text{h}}, \qquad a = (0.97,\ 0.22,\ 0.07,\ 0.03,\ 0.001)`}
        reads={m("clock")}
        symbols={[
          { tex: "C", meaning: s("C") },
          { tex: "a_k", meaning: s("a") },
          { tex: "t", meaning: s("hour"), unit: "h" },
          { tex: "t_0", meaning: s("t0"), unit: "h" },
        ]}
      />
      <p>{m("clock_numbers")}</p>
      <Equation
        tex={String.raw`H(t) = H_0 + A\,C(t), \qquad L(t) = L_0 + A\,C(t)`}
        reads={m("thresholds")}
        symbols={[
          { tex: "H, L", meaning: s("HL") },
          { tex: "H_0, L_0", meaning: s("H0L0") },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{m("threshold_numbers")}</p>
      <Equation tex={String.raw`M(t) = S(t) - H(t)`} reads={m("sleepy")} symbols={[{ tex: "M", meaning: s("M") }]} />
      <p>{m("sleepy_numbers")}</p>
    </>
  );
}

export function SleepModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.sleep.model.intro")}</p>
      <PressureEquations />
      <ClockEquations />
      <p>{t("experiments.sleep.model.disturbed")}</p>
      <p>{t("experiments.sleep.model.wrong")}</p>
    </>
  );
}

export function SleepComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sleep.computed.${key}`);
  const s = (key: string) => t(`experiments.sleep.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}S}{\mathrm{d}t} = (1 - z)\,\frac{1 - S}{\tau_w} - z\,\frac{S}{\tau_s}, \qquad z: 0 \to 1 \ (S = H), \quad 1 \to 0 \ (S = L)`}
        reads={c("equation")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "z", meaning: s("z") },
          { tex: String.raw`\tau_w, \tau_s`, meaning: s("taus_both"), unit: "h" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`T = \tau_w\,\ln\frac{1 - L_0}{1 - H_0} + \tau_s\,\ln\frac{H_0}{L_0}`}
        reads={c("clockless")}
        symbols={[{ tex: "T", meaning: s("T"), unit: "h" }]}
      />
      <Equation
        tex={String.raw`\Delta = \sqrt{\frac{1}{7}\sum_{i=1}^{7}\bigl(D(w_i) - D_i\bigr)^2}`}
        reads={c("misses")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "h" },
          { tex: "D(w_i)", meaning: s("D"), unit: "h" },
          { tex: "D_i", meaning: s("Di"), unit: "h" },
          { tex: "w_i", meaning: s("w"), unit: "h" },
        ]}
      />
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SleepTrick({ z }: { z: Sleeper | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.sleep.sweet.trick")}</p>
      <p>{t("experiments.sleep.sweet.numbers")}</p>
      <p>{t("experiments.sleep.sweet.length")}</p>
      {z && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LengthView z={z} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.sleep.length.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
