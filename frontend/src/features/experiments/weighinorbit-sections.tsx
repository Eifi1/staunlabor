/**
 * The text below the play of weighing by swinging: `WeighinorbitModel`, `WeighinorbitComputed`, `WeighinorbitTrick`.
 *
 * Apart from `weighinorbit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `weighinorbit-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.weighinorbit.${part}.${key}`);
}

export function WeighinorbitModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{M_0 + m}{K}}`}
        reads={m("swing")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "M_0", meaning: s("M0"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "K", meaning: s("K"), unit: "N/m" },
        ]}
      />
      <Equation
        tex={String.raw`m = \frac{K\,T^2}{4\pi^2} - M_0`}
        reads={m("weigh")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "K", meaning: s("K"), unit: "N/m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "M_0", meaning: s("M0"), unit: "kg" },
        ]}
      />
      <p>{m("loose")}</p>
      <Equation
        tex={String.raw`m_\text{A} = m + m_\text{L}\,\frac{f^2}{f_\text{L}^2 - f^2}`}
        reads={m("too_much")}
        symbols={[
          { tex: String.raw`m_\text{A}`, meaning: s("mA"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`m_\text{L}`, meaning: s("mL"), unit: "kg" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`f_\text{L}`, meaning: s("fL"), unit: "Hz" },
        ]}
      />
      <p>{m("water")}</p>
      <p>{m("hang")}</p>
      <Equation
        tex={String.raw`s = \frac{(M_0 + m)\,g}{K}`}
        reads={m("sag")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "M_0", meaning: s("M0"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "K", meaning: s("K"), unit: "N/m" },
        ]}
      />
      <p>
        {m("float_link")}{" "}
        <TextLink href={exhibitEntry("weightless").path}>{t("experiments.exhibits.weightless.title")}</TextLink>
      </p>
    </>
  );
}

export function WeighinorbitComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("prototype")}</p>
      <Equation
        tex={String.raw`K = \frac{4\pi^2\,m_1}{T_1^2 - T_0^2}`}
        reads={c("set")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "N/m" },
          { tex: "m_1", meaning: s("m1"), unit: "kg" },
          { tex: "T_1", meaning: s("T1"), unit: "s" },
          { tex: "T_0", meaning: s("T0"), unit: "s" },
        ]}
      />
      <p>{c("curve")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M_1\,\omega^4 - b\,\omega^2 + K\,\omega_\text{L}^2 = 0 \\ b = K + (M_1 + m_\text{L})\,\omega_\text{L}^2 \end{gathered}`}
        reads={c("two")}
        symbols={[
          { tex: "M_1", meaning: s("M1"), unit: "kg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "b", meaning: s("b"), unit: "N/m" },
          { tex: "K", meaning: s("K"), unit: "N/m" },
          { tex: String.raw`m_\text{L}`, meaning: s("mL"), unit: "kg" },
          { tex: String.raw`\omega_\text{L}`, meaning: s("omegaL"), unit: "rad/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta m \approx 2\,(M_0 + m)\,\frac{\Delta t}{n\,T}`}
        reads={c("late")}
        symbols={[
          { tex: String.raw`\Delta m`, meaning: s("dm"), unit: "kg" },
          { tex: "M_0", meaning: s("M0"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "n", meaning: s("n"), unit: "1" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{c("skylab")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WeighinorbitTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("swing")}</p>
      <p>{w("why")}</p>
    </>
  );
}
