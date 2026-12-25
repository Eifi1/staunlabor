/**
 * The text below the play of the crane that leans back when empty: `CraneModel`, `CraneComputed`, `CraneTrick`.
 *
 * Apart from `crane-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `crane-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./crane-views";
import type { Crane } from "./simulate/crane";

export function CraneModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.crane.model.${key}`);
  const s = (key: string) => t(`experiments.crane.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`M = M_0 + (m + m_T)\,r - G\,a`}
        reads={m("moment")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "t·m" },
          { tex: "M_0", meaning: s("M0"), unit: "t·m" },
          { tex: "m", meaning: s("m"), unit: "t" },
          { tex: "m_T", meaning: s("mT"), unit: "t" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "t" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("curve_intro")}</p>
      <Equation
        tex={String.raw`(m + m_T)\,r \le C, \qquad m \le 5\ \text{t}`}
        reads={m("curve")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "t" },
          { tex: "m_T", meaning: s("mT"), unit: "t" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "C", meaning: s("C"), unit: "t·m" },
        ]}
      />
      <p>{m("curve_numbers")}</p>
      <p>{m("edge_intro")}</p>
      <Equation
        tex={String.raw`x = \frac{M}{W}, \qquad -\frac{b}{2} \le x \le \frac{b}{2}`}
        reads={m("edge")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "t·m" },
          { tex: "W", meaning: s("W"), unit: "t" },
          { tex: "b", meaning: s("b"), unit: "m" },
        ]}
      />
      <p>{m("edge_numbers")}</p>
      <p>{m("out")}</p>
    </>
  );
}

export function CraneComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.crane.computed.${key}`);
  const s = (key: string) => t(`experiments.crane.symbols.${key}`);
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`M_0 = G_0\,a - \tfrac12\,C`}
        reads={c("half")}
        symbols={[
          { tex: "M_0", meaning: s("M0"), unit: "t·m" },
          { tex: "G_0", meaning: s("G0"), unit: "t" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "C", meaning: s("C"), unit: "t·m" },
        ]}
      />
      <p>{c("tips_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}
          &(m + m_T)\Big(r - \frac{b}{2}\Big) + M_0 \\
          &\quad = (m_K + B)\,\frac{b}{2} + G\Big(a + \frac{b}{2}\Big)
        \end{aligned}`}
        reads={c("tips")}
        symbols={[
          { tex: "m", meaning: s("m_tips"), unit: "t" },
          { tex: "m_T", meaning: s("mT"), unit: "t" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "M_0", meaning: s("M0"), unit: "t·m" },
          { tex: "m_K", meaning: s("mK"), unit: "t" },
          { tex: "B", meaning: s("B"), unit: "t" },
          { tex: "G", meaning: s("G"), unit: "t" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{c("assumed")}</p>
    </>
  );
}

export function CraneTrick({ start }: { start: Crane | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.crane.sweet.trick")}</p>
      <p>{t("experiments.crane.sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.crane.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.crane.sweet.real")}</p>
    </>
  );
}
