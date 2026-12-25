/**
 * The text below the play of the seam of liquid steel: `WeldingModel`, `WeldingComputed`, `WeldingTrick`.
 *
 * Apart from `welding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `welding-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/welding";
import { PaceChart } from "./welding-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.welding.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.welding.${key}`), symbol };
}

export function WeldingModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.heat_intro")}</p>
      <Equation
        tex={String.raw`Q = \frac{q}{v} = \frac{\eta\,U\,I}{v}`}
        reads={p("model.heat")}
        symbols={[
          symbol("Q", "Q", "J/mm"),
          symbol("q", "q", "W"),
          symbol("v", "v", "mm/s"),
          symbol(String.raw`\eta`, "eta"),
          symbol("U", "U", "V"),
          symbol("I", "I", "A"),
        ]}
      />
      <p>{p("model.heat_numbers")}</p>
      <p>{p("model.skin_intro")}</p>
      <Equation
        tex={String.raw`w = \frac{2\,\gamma}{\varrho\,g\,d}`}
        reads={p("model.skin")}
        symbols={[
          symbol("w", "w", "m"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("d", "d", "m"),
        ]}
      />
      <p>{p("model.skin_numbers")}</p>
      <p>{p("model.altered")}</p>
      <p>
        {p("model.link_steel")}{" "}
        <TextLink href={exhibitEntry("steel").path}>{t("experiments.exhibits.steel.title")}</TextLink>
      </p>
      <p>
        {p("model.link_solder")}{" "}
        <TextLink href={exhibitEntry("solder").path}>{t("experiments.exhibits.solder.title")}</TextLink>
      </p>
    </>
  );
}

export function WeldingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T = T_0 + \frac{q}{2\pi k R}\,e^{-\frac{v\,(\xi + R)}{2a}} \end{gathered}`}
        reads={p("computed.rosenthal")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol("q", "q", "W"),
          symbol("k", "k", "W/(m·K)"),
          symbol("R", "R", "m"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\xi`, "xi", "m"),
          symbol("a", "a", "m²/s"),
        ]}
      />
      <p>{p("computed.mirror")}</p>
      <p>{p("computed.steel")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WeldingTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PaceChart setup={start} along="plate_mm" label={p("view_plate")} />
          <figcaption className="text-center text-caption text-muted">{p("chart.plate_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.passes")}</p>
    </>
  );
}
