/**
 * The text below the tyre patch's play: `TyrepressureModel`, `TyrepressureComputed`, `TyrepressureTrick`.
 *
 * Apart from `tyrepressure-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tyrepressure-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Rig } from "./simulate/tyrepressure";
import { CompareChart, SquaresView } from "./tyrepressure-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tyrepressure.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.tyrepressure.${key}`), symbol };
}

export function TyrepressureModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`A = \frac{m\,g}{n\,p}`}
        reads={p("model.patch")}
        symbols={[
          symbol("A", "A", "m²"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("n", "n"),
          symbol("p", "p", "Pa"),
        ]}
      />
      <p>{p("model.over")}</p>
      <p>{p("model.ground_intro")}</p>
      <Equation
        tex={String.raw`p_\text{B} = \frac{F}{A} = p`}
        reads={p("model.ground")}
        symbols={[
          symbol(String.raw`p_\text{B}`, "pB", "Pa"),
          symbol("F", "F", "N"),
          symbol("A", "A", "m²"),
          symbol("p", "p", "Pa"),
        ]}
      />
      <p>{p("model.sand")}</p>
    </>
  );
}

export function TyrepressureComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`l = \frac{A}{b}`}
        reads={p("computed.car")}
        symbols={[symbol("l", "l", "m"), symbol("A", "A", "m²"), symbol("b", "b", "m")]}
      />
      <Equation
        tex={String.raw`A = \frac{\pi}{4}\,l\,b, \quad l = 6.7\,b`}
        reads={p("computed.bike")}
        symbols={[symbol("A", "A", "m²"), symbol("l", "l", "m"), symbol("b", "b", "m")]}
      />
      <p>{p("computed.real")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CompareChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("computed.focus")}</p>
      <p>{p("computed.near")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TyrepressureTrick({ rig }: { rig: Rig | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.load")}</p>
      {rig && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SquaresView rig={rig} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.bike")}</p>
      <p>{p("sweet.scale")}</p>
      <p>
        {p("sweet.press")}{" "}
        <TextLink href={exhibitEntry("press").path}>{t("experiments.exhibits.press.title")}</TextLink>
      </p>
    </>
  );
}
