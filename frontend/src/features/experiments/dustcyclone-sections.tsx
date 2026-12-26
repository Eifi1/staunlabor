/**
 * The text below the play of the vacuum cleaner without a bag: `DustcycloneModel`, `DustcycloneComputed`, `DustcycloneTrick`.
 *
 * Apart from `dustcyclone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dustcyclone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CatchChart, CatchKey } from "./dustcyclone-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/dustcyclone";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.dustcyclone.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.dustcyclone.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function DustcycloneTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.small")}</p>
      <p>{p("sweet.why")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CatchChart
            rows={[start, { ...start, cyclones: 4, wide_cm: 5 }, { ...start, cyclones: 12, wide_cm: 3 }]}
            label={p("view_rows")}
          />
          <CatchKey names={[p("chart.one"), p("chart.four"), p("chart.twelve")]} />
          <figcaption className="text-center text-caption text-muted">{p("chart.rows_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.measured")}</p>
      <p>{p("sweet.sawmill")}</p>
    </>
  );
}

export function DustcycloneModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Linked text={p("model.to_spindryer")} to="spindryer" />
      <Equation
        tex={String.raw`w = \frac{(\varrho_\mathrm{s} - \varrho)\,d^2}{18\,\eta}\,\frac{v^2}{r}`}
        reads={p("model.drift")}
        symbols={[
          symbol("w", "w", "m/s"),
          symbol(String.raw`\varrho_\mathrm{s}`, "rhos", "kg/m³"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("d", "d", "m"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("v", "v", "m/s"),
          symbol("r", "r", "m"),
        ]}
      />
      <Linked text={p("model.to_centrifuge")} to="centrifuge" />
      <Equation
        tex={String.raw`d_{50} = \sqrt{\frac{9\,\eta\,b}{2\pi\,N\,v\,(\varrho_\mathrm{s} - \varrho)}}`}
        reads={p("model.cut")}
        symbols={[
          symbol("d_{50}", "d50", "m"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("b", "b", "m"),
          symbol("N", "N"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\varrho_\mathrm{s}`, "rhos", "kg/m³"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
        ]}
      />
      <Equation
        tex={String.raw`A = \frac{1}{1 + (d_{50}/d)^2}`}
        reads={p("model.share")}
        symbols={[symbol("A", "A"), symbol("d_{50}", "d50", "m"), symbol("d", "d", "m")]}
      />
      <p>{p("model.filter")}</p>
      <Linked text={p("model.to_smokefilter")} to="smokefilter" />
    </>
  );
}

export function DustcycloneComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`v = \frac{Q}{n\,b\,h}, \quad b = \frac{D}{4}, \quad h = \frac{D}{2}`}
        reads={p("computed.speed")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("Q", "Q", "m³/s"),
          symbol("n", "n"),
          symbol("b", "b", "m"),
          symbol("h", "h", "m"),
          symbol("D", "D", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} x = w\,\frac{2\pi r N}{v} \\ = \frac{\pi N (\varrho_\mathrm{s} - \varrho)\,d^2 v}{9\,\eta} \end{gathered}`}
        reads={p("computed.way")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("w", "w", "m/s"),
          symbol("r", "r", "m"),
          symbol("N", "N"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\varrho_\mathrm{s}`, "rhos", "kg/m³"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("d", "d", "m"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
        ]}
      />
      <Equation
        tex={String.raw`\Delta p = 6.8 \cdot \frac{\varrho\,v^2}{2}, \quad P = \Delta p\,Q`}
        reads={p("computed.pressure")}
        symbols={[
          symbol(String.raw`\Delta p`, "dp", "Pa"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("v", "v", "m/s"),
          symbol("P", "P", "W"),
          symbol("Q", "Q", "m³/s"),
        ]}
      />
      <p>{p("computed.newer")}</p>
      <p>{p("computed.limits")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
