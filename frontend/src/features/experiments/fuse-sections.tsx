/**
 * The text below the play of the wire that gives itself up: `FuseModel`, `FuseComputed`, `FuseTrick`.
 *
 * Apart from `fuse-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fuse-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TimesChart } from "./fuse-views";
import type { Setup } from "./simulate/fuse";

/** The trick's two wires, mm: the page's, and one too thick. */
const TWO_WIRES = [0.5, 0.8] as const;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fuse.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.fuse.${key}`), symbol };
}

export function FuseModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.balance_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} C\,\dot\vartheta = I^2 R\,(1 + \alpha\,\vartheta) \\ {} - G\,\vartheta \end{gathered}`}
        reads={p("model.balance")}
        symbols={[
          symbol("C", "C", "J/(K·m)"),
          symbol(String.raw`\vartheta`, "theta", "K"),
          symbol("I", "I", "A"),
          symbol("R", "R", "Ω/m"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
          symbol("G", "G", "W/(K·m)"),
        ]}
      />
      <p>{p("model.preece_intro")}</p>
      <Equation
        tex={String.raw`I_0 = 80\ \tfrac{\text{A}}{\text{mm}^{3/2}} \cdot d^{\,3/2}`}
        reads={p("model.preece")}
        symbols={[symbol("I_0", "I0", "A"), symbol("d", "d", "mm")]}
      />
      <p>{p("model.preece_numbers")}</p>
      <p>{p("model.integral_intro")}</p>
      <Equation
        tex={String.raw`I^2\,t = K\,A^2`}
        reads={p("model.integral")}
        symbols={[symbol("I", "I", "A"), symbol("t", "t", "s"), symbol("A", "A", "mm²"), symbol("K", "K", "A²·s/mm⁴")]}
      />
      <p>{p("model.integral_numbers")}</p>
      <p>
        {p("model.person")} <TextLink href={exhibitEntry("rcd").path}>{t("experiments.exhibits.rcd.title")}</TextLink>
      </p>
      <p>
        {p("model.inrush")}{" "}
        <TextLink href={exhibitEntry("inrush").path}>{t("experiments.exhibits.inrush.title")}</TextLink>
      </p>
    </>
  );
}

export function FuseComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t = -\frac{1}{b}\,\ln\!\left(1 - \frac{b\,\vartheta}{a}\right), \\[0.4em] a = \frac{I^2 R}{C}, \quad b = \frac{G - \alpha I^2 R}{C} \end{gathered}`}
        reads={p("computed.time")}
        symbols={[
          symbol("t", "t", "s"),
          symbol(String.raw`\vartheta`, "theta", "K"),
          symbol("a", "a", "K/s"),
          symbol("b", "b", "1/s"),
          symbol("I", "I", "A"),
          symbol("R", "R", "Ω/m"),
          symbol("C", "C", "J/(K·m)"),
          symbol("G", "G", "W/(K·m)"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.real")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FuseTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.middle")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TimesChart setup={start} wires={TWO_WIRES} label={p("view_trick")} />
          <figcaption className="text-center text-caption text-muted">{p("chart.trick_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
    </>
  );
}
