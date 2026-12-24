/**
 * The text below the play of what can be left out: `MaskingModel`, `MaskingComputed`, `MaskingTrick`.
 *
 * Apart from `masking-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `masking-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./masking-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.masking.${part}.${key}`),
    s: (key: string) => t(`experiments.masking.symbols.${key}`),
  };
}

/** The threshold in quiet, the ear's own scale, and what one tone hides. */
function EarEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`T_q = 3.64\,f^{-0.8} - 6.5\,e^{-0.6\,(f - 3.3)^2} + 10^{-3} f^4`}
        reads={m("quiet")}
        symbols={[
          { tex: "T_q", meaning: s("Tq"), unit: "dB" },
          { tex: "f", meaning: s("f"), unit: "kHz" },
        ]}
      />
      <p>{m("quiet_numbers")}</p>
      <Equation
        tex={String.raw`z = 13 \arctan(0.76\,f) + 3.5 \arctan\!\left(\frac{f^2}{7.5^2}\right)`}
        reads={m("bark")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "Bark" },
          { tex: "f", meaning: s("f"), unit: "kHz" },
        ]}
      />
      <p>{m("bark_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T = P - 0.275\,z - 6.025 + S(\Delta z), \\[4pt] S = \begin{cases} 17\,\Delta z - 0.4\,P + 11 & \Delta z < -1 \\ (0.4\,P + 6)\,\Delta z & -1 \le \Delta z < 0 \\ -17\,\Delta z & 0 \le \Delta z < 1 \\ (0.15\,P - 17)\,\Delta z - 0.15\,P & \Delta z \ge 1 \end{cases} \end{gathered}`}
        reads={m("tone")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "dB" },
          { tex: "P", meaning: s("P"), unit: "dB" },
          { tex: "z", meaning: s("z"), unit: "Bark" },
          { tex: String.raw`\Delta z`, meaning: s("dz"), unit: "Bark" },
          { tex: "S", meaning: s("S"), unit: "dB" },
        ]}
      />
      <p>{m("tone_source")}</p>
      <Equation
        tex={String.raw`T_\Sigma = 10 \log_{10}\!\Big(10^{T_q/10} + \sum_i 10^{T_i/10}\Big)`}
        reads={m("sum")}
        symbols={[
          { tex: String.raw`T_\Sigma`, meaning: s("Tall"), unit: "dB" },
          { tex: "T_q", meaning: s("Tq"), unit: "dB" },
          { tex: "T_i", meaning: s("Ti"), unit: "dB" },
        ]}
      />
    </>
  );
}

/** Few bits, coarse numbers, and the noise that stays under the curve. */
function BitEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("bits_intro")}</p>
      <Equation
        tex={String.raw`b = \left\lceil \frac{P_{\max} - T_{\min}}{6.02\ \text{dB}} \right\rceil`}
        reads={m("bits")}
        symbols={[
          { tex: "b", meaning: s("b") },
          { tex: String.raw`P_{\max}`, meaning: s("Pmax"), unit: "dB" },
          { tex: String.raw`T_{\min}`, meaning: s("Tmin"), unit: "dB" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} R = \sum_j 2\,B_j\,b_j, \\[4pt] R_{\text{CD}} = 44\,100\ \tfrac{1}{\text{s}} \cdot 16 = 705.6\ \tfrac{\text{kbit}}{\text{s}} \end{gathered}`}
        reads={m("rate")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "bit/s" },
          { tex: String.raw`R_{\text{CD}}`, meaning: s("RCD"), unit: "bit/s" },
          { tex: "B_j", meaning: s("B"), unit: "Hz" },
          { tex: "b_j", meaning: s("b") },
        ]}
      />
      <p>{m("rate_numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("time")}</p>
      <p>{m("history")}</p>
      <p>
        {m("pictures")} <TextLink href={exhibitEntry("pixels").path}>{t("experiments.exhibits.pixels.title")}</TextLink>
      </p>
    </>
  );
}

export function MaskingModel() {
  return (
    <>
      <EarEquations />
      <BitEquations />
    </>
  );
}

export function MaskingComputed() {
  const { t } = useTranslation();
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("order")}</p>
      <Equation
        tex={String.raw`P_k \ge 10 \log_{10}\!\Big(10^{T_q(f_k)/10} + \sum_{i \in H_k} 10^{T_i(f_k)/10}\Big)`}
        reads={m("rule")}
        symbols={[
          { tex: "P_k", meaning: s("Pk"), unit: "dB" },
          { tex: "f_k", meaning: s("fk"), unit: "kHz" },
          { tex: "H_k", meaning: s("Hk") },
          { tex: "T_q", meaning: s("Tq"), unit: "dB" },
          { tex: "T_i", meaning: s("Ti"), unit: "dB" },
        ]}
      />
      <p>{m("own")}</p>
      <p>
        {m("left_out")} <TextLink href={exhibitEntry("beats").path}>{t("experiments.exhibits.beats.title")}</TextLink>
      </p>
    </>
  );
}

export function MaskingTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.masking.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("above")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.masking.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("coarse")}</p>
    </>
  );
}
