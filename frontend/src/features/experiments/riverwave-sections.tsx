/**
 * The text below the play of the river wave's page: `RiverwaveModel`, `RiverwaveComputed`, `RiverwaveTrick`.
 *
 * Apart from `riverwave-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `riverwave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HeightChart } from "./riverwave-views";
import type { Setup } from "./simulate/riverwave";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.riverwave.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.riverwave.${key}`), symbol };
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

export function RiverwaveModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`c = \sqrt{g\,\frac{h_2\,(h_1 + h_2)}{2\,h_1}}`}
        reads={p("model.wave")}
        symbols={[
          symbol("c", "c", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("h_1", "h1", "m"),
          symbol("h_2", "h2", "m"),
        ]}
      />
      <p>{p("model.stands")}</p>
      <p>{p("model.place")}</p>
      <p>{p("model.level")}</p>
      <Equation
        tex={String.raw`\mathit{Fr} = \frac{u}{\sqrt{g\,h_1}}`}
        reads={p("model.froude")}
        symbols={[
          symbol(String.raw`\mathit{Fr}`, "Fr"),
          symbol("u", "u", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("h_1", "h1", "m"),
        ]}
      />
      <p>{p("model.surfer")}</p>
      <Linked text={p("model.link_jump")} exhibit="jump" />
    </>
  );
}

export function RiverwaveComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sill")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h_1 + \frac{q^2}{2\,g\,h_1^2} &= \frac{3}{2}\,h_c + z \\ h_c &= \sqrt[3]{\frac{q^2}{g}} \end{aligned}`}
        reads={p("computed.ramp")}
        symbols={[
          symbol("h_1", "h1", "m"),
          symbol("q", "q", "m²/s"),
          symbol("g", "g", "m/s²"),
          symbol("h_c", "hc", "m"),
          symbol("z", "z", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{h_2}{h_1} = \frac{\sqrt{1 + 8\,\mathit{Fr}^2} - 1}{2}`}
        reads={p("computed.belanger")}
        symbols={[symbol("h_2", "h2", "m"), symbol("h_1", "h1", "m"), symbol(String.raw`\mathit{Fr}`, "Fr")]}
      />
      <Equation
        tex={String.raw`P = \rho\,g\,q\,\frac{(h_2 - h_1)^3}{4\,h_1\,h_2}`}
        reads={p("computed.power")}
        symbols={[
          symbol("P", "P", "W/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("q", "q", "m²/s"),
          symbol("h_2", "h2", "m"),
          symbol("h_1", "h1", "m"),
        ]}
      />
      <p>{p("computed.held")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.link_swell")} exhibit="swell" />
    </>
  );
}

export function RiverwaveTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <HeightChart setup={{ flow_m2_s: start.flow_m2_s, level_m: start.level_m, ramp_m: start.ramp_m }} />
          <figcaption className="text-center text-caption text-muted">{p("heights.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.edge")}</p>
      <p>{p("sweet.eisbach")}</p>
    </>
  );
}
