/**
 * The text below the flour's play: `SurfaceModel`, `SurfaceComputed`, `SurfaceTrick`.
 *
 * Apart from `surface-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `surface-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/surface";
import { TimeChart } from "./surface-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.surface.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.surface.${key}`), symbol };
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

export function SurfaceModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`A = \frac{6\,m}{\rho\,d}`}
        reads={p("model.area")}
        symbols={[
          symbol("A", "A", "m²"),
          symbol("m", "m", "kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("d", "d", "m"),
        ]}
      />
      <p>{p("model.area_numbers")}</p>
      <p>{p("model.supply")}</p>
      <Equation
        tex={String.raw`t_\text{b} = k\,d^2`}
        reads={p("model.time")}
        symbols={[symbol(String.raw`t_\text{b}`, "tb", "s"), symbol("k", "k", "s/mm²"), symbol("d", "d", "mm")]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.iron")}</p>
      <Linked text={p("model.scaling")} exhibit="scaling" />
    </>
  );
}

export function SurfaceComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{m(t)}{m} = \left(1 - \frac{t}{t_\text{b}}\right)^{3/2}`}
        reads={p("computed.left")}
        symbols={[
          symbol("m(t)", "mt", "kg"),
          symbol("m", "m0", "kg"),
          symbol("t", "t", "s"),
          symbol(String.raw`t_\text{b}`, "tb", "s"),
        ]}
      />
      <p>{p("computed.coal_intro")}</p>
      <Equation
        tex={String.raw`t_\text{b} = \frac{\rho\,d^2}{8\,\rho_\text{g}\,D\,\ln\!\left(1 + \tfrac{3}{4}Y\right)}`}
        reads={p("computed.coal")}
        symbols={[
          symbol(String.raw`t_\text{b}`, "tb", "s"),
          symbol(String.raw`\rho`, "rho_coal", "kg/m³"),
          symbol("d", "d", "m"),
          symbol(String.raw`\rho_\text{g}`, "rho_gas", "kg/m³"),
          symbol("D", "D", "m²/s"),
          symbol("Y", "Y"),
        ]}
      />
      <p>{p("computed.coal_numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SurfaceTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.twice")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TimeChart setup={setup} shown={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.sack")}</p>
      <p>{p("sweet.mills")}</p>
      <Linked text={p("sweet.flame")} exhibit="fireflame" />
    </>
  );
}
