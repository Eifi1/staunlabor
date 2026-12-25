/**
 * The text below the play of the ruler on the table's edge: `RulerbuzzModel`, `RulerbuzzComputed`, `RulerbuzzTrick`.
 *
 * Apart from `rulerbuzz-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rulerbuzz-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ToneChart } from "./rulerbuzz-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rulerbuzz.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.rulerbuzz.${key}`), symbol };
}

export function RulerbuzzModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.tone_intro")}</p>
      <Equation
        tex={String.raw`f = \frac{3.516}{2\pi}\,\frac{d}{L^2}\sqrt{\frac{E}{12\,\rho}}`}
        reads={p("model.tone")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("d", "d", "m"),
          symbol("L", "L", "m"),
          symbol("E", "E", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
        ]}
      />
      <p>{p("model.tone_numbers")}</p>
      <p>{p("model.round_intro")}</p>
      <Equation
        tex={String.raw`\frac{1}{f} = \frac{1}{2}\left(\frac{1}{f_{\uparrow}} + \frac{1}{f_{\downarrow}}\right)`}
        reads={p("model.round")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol(String.raw`f_{\uparrow}`, "fo", "Hz"),
          symbol(String.raw`f_{\downarrow}`, "fu", "Hz"),
        ]}
      />
      <p>{p("model.round_numbers")}</p>
      <p>{p("model.slap")}</p>
    </>
  );
}

export function RulerbuzzComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.edge_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\cosh p\,\sin p - \sinh p\,\cos p}{1 - \cosh p\,\cos p} \\[0.4em] {} = \frac{\cosh x\,\sin x - \sinh x\,\cos x}{1 + \cosh x\,\cos x}, \\[0.4em] p = \frac{a}{L}\,x \end{gathered}`}
        reads={p("computed.edge")}
        symbols={[symbol("x", "x"), symbol("p", "p"), symbol("a", "a", "m"), symbol("L", "L", "m")]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.sound")}</p>
    </>
  );
}

export function RulerbuzzTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.string")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ToneChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.tones_caption")}</figcaption>
      </figure>
      <p>{p("sweet.material")}</p>
      <p>{p("sweet.table")}</p>
      <p>
        {p("sweet.fork")}{" "}
        <TextLink href={exhibitEntry("tuningfork").path}>{t("experiments.exhibits.tuningfork.title")}</TextLink>
      </p>
      <p>
        {p("sweet.bars")}{" "}
        <TextLink href={exhibitEntry("xylophone").path}>{t("experiments.exhibits.xylophone.title")}</TextLink>
      </p>
    </>
  );
}
