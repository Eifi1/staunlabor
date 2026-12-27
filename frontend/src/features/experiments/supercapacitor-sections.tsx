/**
 * The text below the play of the capacitor that is full in seconds: `SupercapacitorModel`, `SupercapacitorComputed`,
 * `SupercapacitorTrick`.
 *
 * Apart from `supercapacitor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `supercapacitor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LayerView } from "./supercapacitor-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.supercapacitor.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.supercapacitor.${key}`), symbol };
}

export function SupercapacitorModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.energy_intro")}</p>
      <Equation
        tex={String.raw`E = \frac{1}{2}\,C\,U^2`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E", "J"), symbol("C", "C", "F"), symbol("U", "U", "V")]}
      />
      <p>{p("model.energy_numbers")}</p>
      <p>{p("model.power_intro")}</p>
      <Equation
        tex={String.raw`t = \frac{E}{P}`}
        reads={p("model.power")}
        symbols={[symbol("t", "t", "s"), symbol("E", "Eout", "J"), symbol("P", "P", "W")]}
      />
      <p>{p("model.power_numbers")}</p>
      <p>
        {p("model.why_slow")}{" "}
        <TextLink href={exhibitEntry("lithium").path}>{t("experiments.exhibits.lithium.title")}</TextLink>
      </p>
    </>
  );
}

export function SupercapacitorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steady")}</p>
      <Equation
        tex={String.raw`P = U\,I - R\,I^2`}
        reads={p("computed.balance")}
        symbols={[symbol("P", "P", "W"), symbol("U", "U", "V"), symbol("I", "I", "A"), symbol("R", "R", "Ω")]}
      />
      <p>{p("computed.sum_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t = \int_{U_1}^{U_0} \frac{C}{I}\,dU, \\[0.4em] I = \frac{U - \sqrt{U^2 - 4RP}}{2R} \end{gathered}`}
        reads={p("computed.sum")}
        symbols={[
          symbol("t", "t", "s"),
          symbol("C", "C", "F"),
          symbol("U", "U", "V"),
          symbol("U_0", "U0", "V"),
          symbol("U_1", "U1", "V"),
          symbol("I", "I", "A"),
          symbol("P", "P", "W"),
          symbol("R", "R", "Ω"),
        ]}
      />
      <p>{p("computed.full")}</p>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SupercapacitorTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`C = \varepsilon\,\frac{A}{d}`}
        reads={p("sweet.layer")}
        symbols={[
          symbol("C", "C", "F"),
          symbol(String.raw`\varepsilon`, "eps", "F/m"),
          symbol("A", "A", "m²"),
          symbol("d", "d", "m"),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LayerView />
        <figcaption className="text-center text-caption text-muted">{p("layer.caption")}</figcaption>
      </figure>
      <p>{p("sweet.area")}</p>
      <p>{p("sweet.stop")}</p>
    </>
  );
}
