/**
 * The text below the play of the Earth as a snowball: `SnowballModel`, `SnowballComputed`, `SnowballTrick`.
 *
 * Apart from `snowball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `snowball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EdgeChart } from "./snowball-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.snowball.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.snowball.${key}`), symbol };
}

const PER_C = "W/(m²·°C)";

export function SnowballModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.balance_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} Q\,s\,(1 - \alpha) &= A + B\,T \\ &\quad + C\,(T - \bar T) \end{aligned}`}
        reads={p("model.balance")}
        symbols={[
          symbol("Q", "Q", "W/m²"),
          symbol("s", "s"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol("A", "A", "W/m²"),
          symbol("B", "B", PER_C),
          symbol("C", "C", PER_C),
          symbol("T", "T", "°C"),
          symbol(String.raw`\bar T`, "Tm", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} s &= 1.241 - 0.723\,y^2 \\ y &= \sin\varphi \end{aligned}`}
        reads={p("model.spread")}
        symbols={[symbol("s", "s"), symbol("y", "y"), symbol(String.raw`\varphi`, "phi", "°")]}
      />
      <p>{p("model.mean_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \bar T &= \frac{Q\,(1 - \bar\alpha) - A}{B} \\ \bar\alpha &= \alpha_E - (\alpha_E - \alpha_O)\,S \\ S &= 1.241\,\eta - 0.241\,\eta^3 \end{aligned}`}
        reads={p("model.mean")}
        symbols={[
          symbol(String.raw`\bar T`, "Tm", "°C"),
          symbol(String.raw`\bar\alpha`, "alpham"),
          symbol(String.raw`\alpha_E`, "aE"),
          symbol(String.raw`\alpha_O`, "aO"),
          symbol("S", "S"),
          symbol(String.raw`\eta`, "eta"),
          symbol("Q", "Q", "W/m²"),
          symbol("A", "A", "W/m²"),
          symbol("B", "B", PER_C),
        ]}
      />
      <p>{p("model.gas")}</p>
      <p>
        {p("model.to_greenhouse")}{" "}
        <TextLink href={exhibitEntry("greenhouse").path}>{t("experiments.exhibits.greenhouse.title")}</TextLink>
      </p>
      <p>{p("model.history")}</p>
      <p>{p("model.debate")}</p>
      <p>
        {p("model.to_iceage")}{" "}
        <TextLink href={exhibitEntry("iceage").path}>{t("experiments.exhibits.iceage.title")}</TextLink>
      </p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function SnowballComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\eta}{\mathrm{d}t} = \varepsilon\,\big(T(\eta) - T_c\big)`}
        reads={p("computed.moves")}
        symbols={[
          symbol(String.raw`\eta`, "eta"),
          symbol("t", "t", "a"),
          symbol(String.raw`\varepsilon`, "eps", "1/(a·°C)"),
          symbol(String.raw`T(\eta)`, "Teta", "°C"),
          symbol("T_c", "Tc", "°C"),
        ]}
      />
      <p>{p("computed.ends")}</p>
      <p>{p("computed.tip_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} s'(\eta)\,(1 - \alpha_0) \\ {} + \tfrac{C}{B}\,(\alpha_E - \alpha_O)\,s(\eta) = 0 \\ \eta = 0.609, \quad \varphi = 37.5° \end{gathered}`}
        reads={p("computed.tip")}
        symbols={[
          symbol("s'", "ds"),
          symbol(String.raw`\alpha_0`, "a0"),
          symbol(String.raw`\alpha_E`, "aE"),
          symbol(String.raw`\alpha_O`, "aO"),
          symbol("B", "B", PER_C),
          symbol("C", "C", PER_C),
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <p>{p("computed.solved")}</p>
    </>
  );
}

export function SnowballTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.race")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EdgeChart />
        <figcaption className="text-center text-caption text-muted">{p("edge.caption")}</figcaption>
      </figure>
      <p>{p("sweet.tip")}</p>
      <p>{p("sweet.back")}</p>
      <p>{p("sweet.others")}</p>
    </>
  );
}
