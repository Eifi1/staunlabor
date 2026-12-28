/**
 * The text below the play of the cut diamond's page: `CutdiamondModel`, `CutdiamondComputed`, `CutdiamondTrick`.
 *
 * Apart from `cutdiamond-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cutdiamond-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cutdiamond.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.cutdiamond.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function CutdiamondModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Linked text={p("model.limit")} exhibit="jet" />
      <Equation
        tex={String.raw`\sin\theta_c = \frac{1}{n}`}
        reads={p("model.critical")}
        symbols={[symbol(String.raw`\theta_c`, "critical", "°"), symbol("n", "n")]}
      />
      <p>{p("model.twice")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \theta_1 &= \alpha \\ \theta_2 &= 180^\circ - 3\,\alpha \end{aligned}`}
        reads={p("model.angles")}
        symbols={[
          symbol(String.raw`\theta_1`, "first", "°"),
          symbol(String.raw`\theta_2`, "second", "°"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("model.back")}</p>
      <Equation
        tex={String.raw`\sin\theta_a = n\,\sin(180^\circ - 4\,\alpha)`}
        reads={p("model.leaves")}
        symbols={[symbol(String.raw`\theta_a`, "out", "°"), symbol("n", "n"), symbol(String.raw`\alpha`, "alpha", "°")]}
      />
      <Linked text={p("model.fire")} exhibit="newtonprism" />
    </>
  );
}

export function CutdiamondComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.section")}</p>
      <p>{p("computed.follow")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R_s &= \left(\frac{n\cos\theta - \cos\theta_a}{n\cos\theta + \cos\theta_a}\right)^{2} \\ R_p &= \left(\frac{\cos\theta - n\cos\theta_a}{\cos\theta + n\cos\theta_a}\right)^{2} \end{aligned}`}
        reads={p("computed.fresnel")}
        symbols={[
          symbol("R_s", "Rs"),
          symbol("R_p", "Rp"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\theta_a`, "out", "°"),
          symbol("n", "n"),
        ]}
      />
      <p>{p("computed.colours")}</p>
      <Equation
        tex={String.raw`n(\lambda) = n_D + B\left(\frac{1}{\lambda^2} - \frac{1}{\lambda_D^2}\right)`}
        reads={p("computed.cauchy")}
        symbols={[
          symbol(String.raw`n(\lambda)`, "nl"),
          symbol("n_D", "nD"),
          symbol("B", "B", "nm²"),
          symbol(String.raw`\lambda`, "lambda", "nm"),
          symbol(String.raw`\lambda_D`, "lambdaD", "nm"),
        ]}
      />
      <p>{p("computed.curve")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CutdiamondTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.window")}</p>
      <p>{p("sweet.glass")}</p>
      <p>{p("sweet.real")}</p>
      <Linked text={p("sweet.link_hard")} exhibit="diamond" />
    </>
  );
}
