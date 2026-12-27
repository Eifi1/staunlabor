/**
 * The text below the play of two books that will not part: `PhonebooksModel`, `PhonebooksComputed`, `PhonebooksTrick`.
 *
 * Apart from `phonebooks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `phonebooks-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SheetsChart } from "./phonebooks-views";
import { figures, type Setup } from "./simulate/phonebooks";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.phonebooks.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.phonebooks.${key}`),
    alpha: symbol(String.raw`\alpha`, "alpha"),
    friction: symbol(String.raw`\mu`, "mu"),
    thickness: symbol(String.raw`\varepsilon`, "eps", "mm"),
    half: symbol("M", "M"),
    gap: symbol("d", "d", "mm"),
    outer: symbol("T^*", "Tstar", "N"),
    symbol,
  };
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

export function PhonebooksModel() {
  const { p, symbol, alpha, friction, thickness, half, gap, outer } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T_n - T_{n+1} = 4\,\mu\,\frac{n\,\varepsilon}{d}\,T_n`}
        reads={p("model.step")}
        symbols={[symbol("T_n", "Tn", "N"), friction, symbol("n", "n"), thickness, gap]}
      />
      <p>{p("model.smooth")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= 2\,M\,T^*\sqrt{\frac{\pi}{4\,\alpha}}\;e^{\alpha}\,\operatorname{erf}\sqrt{\alpha} \\ \alpha &= \frac{2\,\mu\,\varepsilon\,M^2}{d} \end{aligned}`}
        reads={p("model.whole")}
        symbols={[
          symbol("F", "F", "N"),
          half,
          outer,
          alpha,
          symbol(String.raw`\operatorname{erf}`, "erf"),
          friction,
          thickness,
          gap,
        ]}
      />
      <p>{p("model.measured")}</p>
      <Linked text={p("model.link_capstan")} exhibit="capstan" />
      <Linked text={p("model.link_knots")} exhibit="knots" />
    </>
  );
}

export function PhonebooksComputed() {
  const { p, symbol, friction, thickness, gap, outer } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`N_R = 2\,\sqrt{\frac{d\,\ln(S/T^*)}{2\,\mu\,\varepsilon}}`}
        reads={p("computed.tears")}
        symbols={[symbol("N_R", "NR"), gap, symbol("S", "S", "N"), outer, friction, thickness]}
      />
      <p>{p("computed.paper")}</p>
      <p>{p("computed.smooth")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PhonebooksTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol, alpha, outer } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.thinned")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SheetsChart setup={setup} f={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.sheets")}</p>
      <Equation
        tex={String.raw`T_1 \approx T^*\,e^{\alpha}`}
        reads={p("sweet.middle")}
        symbols={[symbol("T_1", "T1", "N"), outer, alpha]}
      />
      <p>{p("sweet.apart")}</p>
      <p>{p("sweet.tanks")}</p>
    </>
  );
}
