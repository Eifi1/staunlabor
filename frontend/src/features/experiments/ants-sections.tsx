/**
 * The text below the ants' play: `AntsModel`, `AntsComputed`, `AntsTrick`.
 *
 * Apart from `ants-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ants-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./ants-views";

/** The choice at a fork, the marks behind it and how much sooner the short branch's are laid. */
function ChoiceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ants.model.${key}`);
  const s = (key: string) => t(`experiments.ants.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P = \frac{(k + A)^n}{(k + A)^n + (k + B)^n}`}
        reads={m("choice")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "A, B", meaning: s("AB") },
          { tex: "k", meaning: s("k") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("choice_numbers")}</p>
      <Equation
        tex={String.raw`A_j(t) = N_j^{\rightarrow}(t) + N_j^{\leftarrow}(t)`}
        reads={m("marks")}
        symbols={[
          { tex: String.raw`A_j(t)`, meaning: s("Aj") },
          { tex: String.raw`N_j^{\rightarrow}(t)`, meaning: s("Nout") },
          { tex: String.raw`N_j^{\leftarrow}(t)`, meaning: s("Nin") },
          { tex: "j", meaning: s("j") },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("marks_numbers")}</p>
      <Equation
        tex={String.raw`T_a = \frac{L_a}{v}, \qquad \Delta t = \frac{L_\ell - L_s}{v}`}
        reads={m("lead")}
        symbols={[
          { tex: "T_a", meaning: s("Ta"), unit: "s" },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`L_s, L_\ell`, meaning: s("L"), unit: "cm" },
          { tex: "v", meaning: s("v"), unit: "cm/s" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{m("lead_numbers")}</p>
    </>
  );
}

/** Many marks: when a lead grows; and the short branch put in late. */
function LeadEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ants.model.${key}`);
  const s = (key: string) => t(`experiments.ants.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P \approx \frac{x^n}{x^n + (1 - x)^n}, \qquad x = \frac{A}{A + B}, \quad A + B \gg k`}
        reads={m("many")}
        symbols={[{ tex: "x", meaning: s("x") }]}
      />
      <p>{m("many_numbers")}</p>
      <Equation
        tex={String.raw`P_{30} = \frac{k^n}{k^n + (k + M)^n}`}
        reads={m("late")}
        symbols={[
          { tex: "P_{30}", meaning: s("P30") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <p>{m("late_numbers")}</p>
    </>
  );
}

export function AntsModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ants.model.intro")}</p>
      <ChoiceEquations />
      <LeadEquations />
      <p>{t("experiments.ants.model.goss")}</p>
    </>
  );
}

export function AntsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ants.computed.${key}`);
  const s = (key: string) => t(`experiments.ants.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`t_i = \Bigl\lfloor \frac{i \cdot 240}{f} \Bigr\rfloor, \qquad z_a = \frac{L_a}{v\,\tau}, \quad \tau = 0.25\ \mathrm{s}`}
        reads={c("ticks")}
        symbols={[
          { tex: "t_i", meaning: s("ti") },
          { tex: "i", meaning: s("i") },
          { tex: "f", meaning: s("f"), unit: "1/min" },
          { tex: "z_a", meaning: s("za") },
          { tex: String.raw`L_a`, meaning: s("La"), unit: "cm" },
          { tex: "v", meaning: s("v"), unit: "cm/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`S = \frac{\sum_{m=21}^{30} K_m}{\sum_{m=21}^{30} N_m}, \qquad b = \lfloor 5S \rfloor`}
        reads={c("share")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "K_m, N_m", meaning: s("KN") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{c("runs")}</p>
      <p>{c("left_out")}</p>
      <p>{c("living")}</p>
    </>
  );
}

export function AntsTrick({ exponent }: { exponent: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ants.sweet.trick")}</p>
      <p>{t("experiments.ants.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView exponent={exponent} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.ants.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
