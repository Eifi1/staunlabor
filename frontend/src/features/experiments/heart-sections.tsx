/**
 * The text below the pulse's play: `HeartModel`, `HeartComputed`, `HeartTrick`.
 *
 * Apart from `heart-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `heart-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./heart-views";
import { figures, type Heart } from "./simulate/heart";

/** The Windkessel, the heart's inflow and the decay between beats. */
function BeatEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.heart.model.${key}`);
  const s = (key: string) => t(`experiments.heart.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`Q(t) = \frac{P(t)}{R} + C\,\frac{\mathrm{d}P}{\mathrm{d}t}`}
        reads={m("windkessel")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "ml/s" },
          { tex: "P", meaning: s("P"), unit: "mmHg" },
          { tex: "R", meaning: s("R"), unit: "mmHg·s/ml" },
          { tex: "C", meaning: s("C"), unit: "ml/mmHg" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("windkessel_numbers")}</p>
      <Equation
        tex={String.raw`Q(t) = Q_0 \sin\frac{\pi t}{T_s} \ \ (0 \le t \le T_s), \qquad V_s = \frac{2\,Q_0\,T_s}{\pi}`}
        reads={m("inflow")}
        symbols={[
          { tex: "Q_0", meaning: s("Q0"), unit: "ml/s" },
          { tex: "T_s", meaning: s("Ts"), unit: "s" },
          { tex: "V_s", meaning: s("Vs"), unit: "ml" },
        ]}
      />
      <p>{m("inflow_numbers")}</p>
      <Equation
        tex={String.raw`P(t) = P(t_d)\,e^{-(t - t_d)/\tau}, \qquad \tau = R\,C`}
        reads={m("decay")}
        symbols={[
          { tex: "t_d", meaning: s("td"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("decay_numbers")}</p>
    </>
  );
}

/** The mean, what the arteries hold, and the third element. */
function StoreEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.heart.model.${key}`);
  const s = (key: string) => t(`experiments.heart.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\bar{P} = \dot{V}\,R, \qquad \dot{V} = f\,V_s`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\bar{P}`, meaning: s("Pmean"), unit: "mmHg" },
          { tex: String.raw`\dot{V}`, meaning: s("CO"), unit: "ml/s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <p>{m("mean_numbers")}</p>
      <Equation
        tex={String.raw`\Delta V = C\,\bigl(P(T_s) - P(0)\bigr)`}
        reads={m("stored")}
        symbols={[{ tex: String.raw`\Delta V`, meaning: s("dV"), unit: "ml" }]}
      />
      <p>{m("stored_numbers")}</p>
      <Equation
        tex={String.raw`P = P_c + Z_c\,Q, \qquad Q = \frac{P_c}{R_p} + C\,\frac{\mathrm{d}P_c}{\mathrm{d}t}, \qquad Z_c \approx 0.06\,R_p`}
        reads={m("three")}
        symbols={[
          { tex: "P_c", meaning: s("Pc"), unit: "mmHg" },
          { tex: "Z_c", meaning: s("Zc"), unit: "mmHg·s/ml" },
          { tex: "R_p", meaning: s("Rp"), unit: "mmHg·s/ml" },
        ]}
      />
      <p>{m("three_numbers")}</p>
    </>
  );
}

export function HeartModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.heart.model.intro")}</p>
      <BeatEquations />
      <StoreEquations />
      <p>{t("experiments.heart.model.age")}</p>
    </>
  );
}

export function HeartComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.heart.computed.${key}`);
  const s = (key: string) => t(`experiments.heart.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P_c(t) = P_0\,e^{-t/\tau} + \frac{Q_0}{C}\,\frac{\frac{1}{\tau}\sin\omega t - \omega\cos\omega t + \omega\,e^{-t/\tau}}{1/\tau^2 + \omega^2}, \qquad \omega = \frac{\pi}{T_s}`}
        reads={c("closed")}
        symbols={[
          { tex: "P_0", meaning: s("P0"), unit: "mmHg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`P_{n+1} = a\,P_n + b, \qquad a = e^{-T/\tau}, \qquad P^{*} = \frac{b}{1 - a}`}
        reads={c("map")}
        symbols={[
          { tex: "P_n", meaning: s("Pn"), unit: "mmHg" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "a, b", meaning: s("ab") },
          { tex: "P^{*}", meaning: s("Pstar"), unit: "mmHg" },
        ]}
      />
      <p>{c("map_numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
      <p>{c("living")}</p>
    </>
  );
}

export function HeartTrick({ heart }: { heart: Heart | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.heart.sweet.trick")}</p>
      <p>{t("experiments.heart.sweet.numbers")}</p>
      {heart && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView heart={heart} shown={figures(heart)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.heart.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
