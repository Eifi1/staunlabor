/**
 * The text below the play of one heart in three views: `EcgModel`, `EcgComputed`, `EcgTrick`.
 *
 * Apart from `ecg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `ecg-views.tsx` the drawings.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ecg.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.ecg.${key}`), symbol };
}

const LEADS_TEX = String.raw`U_I,\, U_{II},\, U_{III}`;

export function EcgModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.arrow")}</p>
      <Equation
        tex={String.raw`\varphi = \frac{p}{\sqrt{3}}\,\cos(\alpha - \beta)`}
        reads={p("model.potential")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "mV"),
          symbol("p", "p", "mV"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\beta`, "beta", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} U_I &= \varphi_L - \varphi_R \\ U_{II} &= \varphi_F - \varphi_R \\ U_{III} &= \varphi_F - \varphi_L \end{aligned}`}
        reads={p("model.leads")}
        symbols={[symbol(LEADS_TEX, "U", "mV"), symbol(String.raw`\varphi_R,\, \varphi_L,\, \varphi_F`, "phis", "mV")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} U = p\,\cos(\alpha - \lambda), \\[0.3em] \lambda = 0^\circ,\ 60^\circ,\ 120^\circ \end{gathered}`}
        reads={p("model.shadow")}
        symbols={[
          symbol("U", "U_one", "mV"),
          symbol("p", "p", "mV"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\lambda`, "lambda", "°"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`U_I + U_{III} = U_{II}`}
        reads={p("model.sum")}
        symbols={[symbol(LEADS_TEX, "U", "mV")]}
      />
      <p>{p("model.waves")}</p>
      <p>
        {p("model.others")}{" "}
        <TextLink href={exhibitEntry("heart").path}>{t("experiments.exhibits.heart.title")}</TextLink>
        {", "}
        <TextLink href={exhibitEntry("nerve").path}>{t("experiments.exhibits.nerve.title")}</TextLink>
      </p>
    </>
  );
}

export function EcgComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.beat_intro")}</p>
      <Equation
        tex={String.raw`\vec p(t) = \sum_{k=1}^{6} \vec s_k\; e^{-\frac{(t - t_k)^2}{2 w_k^2}}`}
        reads={p("computed.beat")}
        symbols={[
          symbol(String.raw`\vec p`, "p_vec", "mV"),
          symbol("t", "t", "ms"),
          symbol(String.raw`\vec s_k`, "s", "mV"),
          symbol("t_k", "tk", "ms"),
          symbol("w_k", "w", "ms"),
        ]}
      />
      <p>{p("computed.read_intro")}</p>
      <Equation
        tex={String.raw`\tan\bar\alpha = \frac{2 A_{II} - A_I}{\sqrt{3}\;A_I}`}
        reads={p("computed.read")}
        symbols={[symbol(String.raw`\bar\alpha`, "alpha_mean", "°"), symbol(String.raw`A_I,\, A_{II}`, "A", "mV·ms")]}
      />
      <p>{p("computed.cables")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EcgTrick({ chart }: { chart: ReactNode }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {chart}
      <p>{p("sweet.across")}</p>
      <p>{p("sweet.history")}</p>
    </>
  );
}
